const { registerCall } = require("./tokenTracker");
const { saveTrace } = require("./traceStore");

let aiClient;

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

async function generateAIResponse(prompt, area = "general") {
  const ai = await getAIClient();
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  registerCall();
  const startedAt = Date.now();

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { temperature: 0.2 },
    });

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

    await saveTrace({
      model,
      area,
      input: prompt,
      output: result.text,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      totalTokens: result.usage.totalTokens,
      durationMs: result.durationMs,
      status: "completed",
    });
    return result;
  } catch (error) {
    if (error.code !== "GEMINI_RATE_LIMIT") {
      await saveTrace({
        model,
        area,
        input: prompt,
        output: null,
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        durationMs: Date.now() - startedAt,
        status: "failed",
        error: error.message,
      });
    }
    throw error;
  }
}

module.exports = { generateAIResponse };
