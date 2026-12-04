function asyncHandler(handler) {
  return function wrappedHandler(request, response, next) {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

function sendSuccess(response, data, message = "Operation completed successfully", status = 200) {
  const topLevelData =
    data && typeof data === "object" && !Array.isArray(data) ? data : {};
  return response
    .status(status)
    .json({ ...topLevelData, success: true, message, data });
}

module.exports = { asyncHandler, sendSuccess };
