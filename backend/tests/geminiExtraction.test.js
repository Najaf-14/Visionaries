const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { normalizeFact, parseJSONResponse } = require("../agents/messageReader");
const {
  formatProviderError,
  isRetryableError,
  retryDelayMs,
} = require("../utils/gemini");
const {
  getRateLimitStatus,
  registerCall,
} = require("../utils/tokenTracker");
const { saveTrace, updateTrace } = require("../utils/traceStore");

test("parses plain and Markdown-fenced JSON responses", () => {
  const expected = { facts: [{ value: 60 }] };

  assert.deepEqual(parseJSONResponse(JSON.stringify(expected)), expected);
  assert.deepEqual(
    parseJSONResponse(`\uFEFF\`\`\`JSON\n${JSON.stringify(expected)}\n\`\`\``),
    expected,
  );
  assert.deepEqual(
    parseJSONResponse(`\`\`\`\n${JSON.stringify(expected)}\n\`\`\``),
    expected,
  );
});

test("rejects malformed or non-JSON fenced output with a useful error", () => {
  assert.throws(
    () => parseJSONResponse("```json\n{\"facts\": [}\n```"),
    /Gemini returned malformed JSON.*Response begins:/,
  );
  assert.throws(
    () => parseJSONResponse("```json\nnot JSON\n```"),
    /Gemini returned malformed JSON/,
  );
});

test("fact source preserves an explicitly evidenced source over channel metadata", () => {
  const message = {
    id: "message-source",
    source: "Manual entry",
    content: "Source: Local Volunteer Team\n60 families need immediate shelter.",
  };
  const fact = normalizeFact(
    {
      messageId: message.id,
      category: "shelter",
      resourceType: "shelter",
      recordType: "requirement",
      resourceName: "immediate shelter",
      value: 60,
      unit: "families",
      source: "Local Volunteer Team",
      evidence: "60 families need immediate shelter.",
    },
    new Map([[message.id, message]]),
  );

  assert.equal(fact.source, "Local Volunteer Team");
});

test("retries only temporary Gemini errors and reports provider details", () => {
  const temporary = {
    status: 503,
    message: JSON.stringify({
      error: {
        code: 503,
        status: "UNAVAILABLE",
        message: "The service is temporarily unavailable.",
        details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "2s" }],
      },
    }),
  };
  const permanent = { status: 400, message: "Invalid request." };

  assert.equal(isRetryableError(temporary), true);
  assert.equal(isRetryableError(permanent), false);
  assert.equal(retryDelayMs(temporary, 0), 2_000);
  assert.match(formatProviderError(temporary), /503 UNAVAILABLE: The service is temporarily unavailable/);
});

test("Gemini call limiter blocks a sixth call inside one minute", () => {
  const start = Date.now();
  for (let index = 0; index < 5; index += 1) {
    registerCall(start + index);
  }

  assert.throws(
    () => registerCall(start + 5),
    (error) => error.code === "GEMINI_RATE_LIMIT",
  );
  assert.equal(getRateLimitStatus(start + 5).callsInWindow, 5);
});

test("trace failures can be updated while preserving model response details", async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "visionaries-traces-"));
  const filePath = path.join(directory, "executionTraces.json");
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const trace = await saveTrace(
    {
      model: "test-model",
      area: "message-fact-extraction",
      output: "```json\ninvalid\n```",
      status: "completed",
    },
    filePath,
  );
  await updateTrace(
    trace.id,
    { status: "failed", error: "Malformed JSON response." },
    filePath,
  );
  const saved = JSON.parse(await fs.readFile(filePath, "utf8"))[0];

  assert.equal(saved.status, "failed");
  assert.equal(saved.error, "Malformed JSON response.");
  assert.equal(saved.output, "```json\ninvalid\n```");
  assert.equal(saved.id, trace.id);
});
