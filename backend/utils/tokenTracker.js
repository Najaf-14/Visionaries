const WINDOW_MS = 60_000;
const MAX_CALLS_PER_WINDOW = 5;
const callTimes = [];

function pruneCalls(now) {
  while (callTimes.length && now - callTimes[0] >= WINDOW_MS) {
    callTimes.shift();
  }
}

function registerCall(now = Date.now()) {
  pruneCalls(now);

  if (callTimes.length >= MAX_CALLS_PER_WINDOW) {
    const error = new Error(
      `Gemini rate limit reached. Maximum ${MAX_CALLS_PER_WINDOW} calls per minute.`,
    );
    error.status = 429;
    error.code = "GEMINI_RATE_LIMIT";
    throw error;
  }

  callTimes.push(now);
  return callTimes.length;
}

function getRateLimitStatus(now = Date.now()) {
  pruneCalls(now);
  return {
    callsInWindow: callTimes.length,
    maxCallsPerMinute: MAX_CALLS_PER_WINDOW,
    remaining: Math.max(MAX_CALLS_PER_WINDOW - callTimes.length, 0),
    resetInMs: callTimes.length
      ? Math.max(WINDOW_MS - (now - callTimes[0]), 0)
      : 0,
  };
}

function getCallCount(now = Date.now()) {
  return getRateLimitStatus(now).callsInWindow;
}

module.exports = { registerCall, getCallCount, getRateLimitStatus };
