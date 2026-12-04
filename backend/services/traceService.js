const { getTraces } = require("../utils/traceStore");
const { getRateLimitStatus } = require("../utils/tokenTracker");
const { getConflicts } = require("./conflictResolver");
const { getProcessingStatus } = require("./messageService");

function sumTokenField(traces, field) {
  if (traces.length === 0) return null;
  const values = traces.map((trace) => trace[field]);
  if (!values.every((value) => Number.isSafeInteger(value) && value >= 0)) {
    return null;
  }
  return values.reduce((total, value) => total + value, 0);
}

async function getExecutionTraces() {
  return getTraces();
}

async function getTraceSummary() {
  const traces = await getTraces();
  const models = [...new Set(traces.map((trace) => trace.model).filter(Boolean))];

  return {
    totalCalls: traces.length,
    inputTokens: sumTokenField(traces, "inputTokens"),
    outputTokens: sumTokenField(traces, "outputTokens"),
    totalTokens: sumTokenField(traces, "totalTokens"),
    model: models.length === 1 ? models[0] : models.length > 1 ? "Multiple models" : null,
    tokenCountsComplete: traces.every(
      (trace) =>
        Number.isSafeInteger(trace.inputTokens) &&
        Number.isSafeInteger(trace.outputTokens) &&
        Number.isSafeInteger(trace.totalTokens),
    ),
    rateLimit: getRateLimitStatus(),
  };
}

async function getConflictRecords() {
  return getConflicts();
}

function getStatus() {
  return {
    ...getProcessingStatus(),
    rateLimit: getRateLimitStatus(),
  };
}

module.exports = {
  getConflictRecords,
  getExecutionTraces,
  getStatus,
  getTraceSummary,
};
