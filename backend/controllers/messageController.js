const messageService = require("../services/messageService");
const { asyncHandler, sendSuccess } = require("../utils/http");

const getMessages = asyncHandler(async (_request, response) => {
  const messages = await messageService.getMessages();
  return sendSuccess(response, { messages }, "Messages retrieved successfully");
});

const submitMessage = asyncHandler(async (request, response) => {
  const message = await messageService.submitMessage(request.body);
  return sendSuccess(
    response,
    { message },
    "Message stored and awaiting processing",
    201,
  );
});

const uploadFile = asyncHandler(async (request, response) => {
  const result = await messageService.uploadMessageFile(request.file);
  return sendSuccess(response, result, "File text stored for processing", 201);
});

const processMessages = asyncHandler(async (_request, response) => {
  const result = await messageService.processMessageBatch();
  return sendSuccess(response, result, "Message batch processing completed");
});

module.exports = { getMessages, processMessages, submitMessage, uploadFile };
