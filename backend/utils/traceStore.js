const path = require("path");
const { readJSON, updateJSON } = require("./fileWriter");

const TRACE_FILE = path.join(__dirname, "../data/executionTraces.json");

async function saveTrace(trace, filePath = TRACE_FILE) {
  let savedTrace;
  await updateJSON(filePath, [], (traces) => {
    if (!Array.isArray(traces)) {
      throw new Error("Execution trace storage must contain a JSON array.");
    }

    savedTrace = {
      id: `trace-${Date.now()}-${traces.length + 1}`,
      callNumber: (traces.at(-1)?.callNumber || 0) + 1,
      timestamp: new Date().toISOString(),
      ...trace,
    };
    traces.push(savedTrace);
    return traces;
  });
  return savedTrace;
}

async function getTraces(filePath = TRACE_FILE) {
  const traces = await readJSON(filePath, []);
  if (!Array.isArray(traces)) {
    throw new Error("Execution trace storage must contain a JSON array.");
  }
  return traces;
}

module.exports = { saveTrace, getTraces };
