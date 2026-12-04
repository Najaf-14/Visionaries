const traceService = require("../services/traceService");
const { asyncHandler, sendSuccess } = require("../utils/http");

const getTraces = asyncHandler(async (_request, response) => {
  const traces = await traceService.getExecutionTraces();
  return sendSuccess(response, { traces }, "Execution traces retrieved");
});

const getSummary = asyncHandler(async (_request, response) => {
  const summary = await traceService.getTraceSummary();
  return sendSuccess(response, summary, "Execution trace summary retrieved");
});

const getConflicts = asyncHandler(async (_request, response) => {
  const conflicts = await traceService.getConflictRecords();
  return sendSuccess(response, { conflicts }, "Conflict records retrieved");
});

const getStatus = asyncHandler(async (_request, response) => {
  const status = traceService.getStatus();
  return sendSuccess(response, status, "Processing status retrieved");
});

module.exports = { getConflicts, getStatus, getSummary, getTraces };
