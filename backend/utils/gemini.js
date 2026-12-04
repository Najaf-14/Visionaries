const { registerCall, getRateLimitStatus } = require("./tokenTracker");
const { saveTrace } = require("./traceStore");

let aiClient;
const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [1_000, 2_000];

async function getAIClient() {
  if (!process.env.GEMINI_API_KEY) {
    const error = new Error(
      "GEMINI_API_KEY is missing from backend environment.",
    );
    error.status = 503;
    error.code = "GEMINI_NOT_CONFIGURED";
    throw error;
  }

  if (!aiClient) {
    const { GoogleGenAI } = await import("@google/genai");
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }

  return aiClient;
}

function getProviderErrorDetails(error) {
  let payload =
    error?.error && typeof error.error === "object" ? error.error : null;
  const rawMessage = typeof error?.message === "string" ? error.message : "";

  if (!payload && rawMessage) {
    try {
      const parsed = JSON.parse(rawMessage);
      payload =
        parsed?.error && typeof parsed.error === "object"
          ? parsed.error
          : parsed;
    } catch {
      payload = null;
    }
  }

  const candidates = [
    error?.status,
    error?.statusCode,
    payload?.code,
    payload?.statusCode,
  ];
  const status =
    candidates
      .map((value) => Number(value))
      .find(
        (value) => Number.isInteger(value) && value >= 100 && value <= 599,
      ) ?? null;
  const codeValue = payload?.status || error?.code || null;
  const code =
    codeValue && !/^\d+$/.test(String(codeValue)) ? String(codeValue) : null;
  const message =
    (typeof payload?.message === "string" && payload.message) ||
    rawMessage ||
    "Gemini request failed without an error message.";

  return { status, code, message, payload };
}

function isRetryableError(error) {
  if (error?.code === "GEMINI_RATE_LIMIT") return false;
  const { status, code } = getProviderErrorDetails(error);
  return (
    [408, 429, 500, 502, 503, 504].includes(status) ||
    [
      "DEADLINE_EXCEEDED",
      "INTERNAL",
      "RESOURCE_EXHAUSTED",
      "UNAVAILABLE",
    ].includes(code) ||
    ["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN"].includes(error?.code)
  );
}

function formatProviderError(error) {
  const { status, code, message } = getProviderErrorDetails(error);
  const prefix = [status, code].filter(Boolean).join(" ");
  return `${prefix ? `${prefix}: ` : ""}${message}`;
}

function retryDelayMs(error, retryIndex) {
  const { payload } = getProviderErrorDetails(error);
  const retryInfo = Array.isArray(payload?.details)
    ? payload.details.find((detail) =>
        String(detail?.["@type"] || "").includes("RetryInfo"),
      )
    : null;
  const providerDelay = retryInfo?.retryDelay;
  const delayMatch =
    typeof providerDelay === "string" &&
    providerDelay.match(/^(\d+(?:\.\d+)?)s$/);

  if (delayMatch) {
    const delay = Math.ceil(Number(delayMatch[1]) * 1000);
    if (Number.isFinite(delay) && delay > 0 && delay <= 60_000) return delay;
  }

  return RETRY_DELAYS_MS[retryIndex] || RETRY_DELAYS_MS.at(-1);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateAIResponse(prompt, area = "general") {
  const ai = await getAIClient();
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const startedAt = Date.now();
  let response;
  let attempts = 0;
  const retryErrors = [];

  while (attempts < MAX_ATTEMPTS) {
    try {
      registerCall();
    } catch (error) {
      const trace = await saveTrace({
        model,
        area,
        input: prompt,
        output: null,
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        durationMs: Date.now() - startedAt,
        attempts,
        status: "failed",
        error: `Gemini request was not sent: ${error.message}`,
      });
      error.traceId = trace.id;
      throw error;
    }

    attempts += 1;
    try {
      response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { temperature: 0.2 },
      });
      break;
    } catch (error) {
      const retryable = isRetryableError(error);
      const rateLimit = getRateLimitStatus();
      const canRetry =
        retryable && attempts < MAX_ATTEMPTS && rateLimit.remaining > 0;

      if (canRetry) {
        retryErrors.push(formatProviderError(error));
        await wait(retryDelayMs(error, attempts - 1));
        continue;
      }

      const details = getProviderErrorDetails(error);
      const finalError = new Error(formatProviderError(error));
      finalError.status = details.status || error.status || 502;
      finalError.code = details.code || error.code || "GEMINI_API_ERROR";
      finalError.attempts = attempts;
      const stoppedReason =
        retryable && rateLimit.remaining === 0
          ? " Retry stopped because the five-calls-per-minute budget is exhausted."
          : "";
      const trace = await saveTrace({
        model,
        area,
        input: prompt,
        output: null,
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        durationMs: Date.now() - startedAt,
        attempts,
        retryErrors,
        status: "failed",
        error: `${finalError.message}${stoppedReason}`,
      });
      finalError.traceId = trace.id;
      throw finalError;
    }
  }

  const usage = response.usageMetadata || {};
  const result = {
    text: response.text || "",
    model,
    area,
    durationMs: Date.now() - startedAt,
    usage: {
      inputTokens: Number.isFinite(usage.promptTokenCount)
        ? usage.promptTokenCount
        : null,
      outputTokens: Number.isFinite(usage.candidatesTokenCount)
        ? usage.candidatesTokenCount
        : null,
      totalTokens: Number.isFinite(usage.totalTokenCount)
        ? usage.totalTokenCount
        : null,
    },
  };

  const trace = await saveTrace({
    model,
    area,
    input: prompt,
    output: result.text,
    inputTokens: result.usage.inputTokens,
    outputTokens: result.usage.outputTokens,
    totalTokens: result.usage.totalTokens,
    durationMs: result.durationMs,
    attempts,
    retryErrors,
    status: "completed",
  });
  return { ...result, traceId: trace.id };
}

module.exports = {
  formatProviderError,
  generateAIResponse,
  isRetryableError,
  retryDelayMs,
};
