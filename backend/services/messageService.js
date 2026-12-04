const crypto = require("crypto");
const path = require("path");
const { readJSON, updateJSON } = require("../utils/fileWriter");
const { readMessageBuffer, readMessageFile } = require("../utils/fileReader");
const { extractFacts } = require("../agents/messageReader");
const factManager = require("./factManager");
const { detectAndResolveConflicts } = require("./conflictResolver");
const { generateReliefPlan } = require("./planningEngine");

const MESSAGES_FILE = path.join(__dirname, "../data/messages.json");
const INITIAL_MESSAGES_FILE = path.join(__dirname, "../messages/messages.txt");
const MAX_MESSAGE_LENGTH = 100_000;

const processingStatus = {
  processing: false,
  startedAt: null,
  completedAt: null,
  lastError: null,
};

function splitMessageText(text) {
  const normalized = String(text || "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (blocks.length === 0) return [];

  const messages =
    blocks.length > 1
      ? blocks
      : blocks[0].split("\n").map((line) => line.trim()).filter(Boolean);
  return messages.flatMap((message) => {
    if (message.length <= MAX_MESSAGE_LENGTH) return [message];
    const chunks = [];
    for (let offset = 0; offset < message.length; offset += MAX_MESSAGE_LENGTH) {
      chunks.push(message.slice(offset, offset + MAX_MESSAGE_LENGTH));
    }
    return chunks;
  });
}

function validateMessage(message) {
  if (!message || typeof message !== "object" || Array.isArray(message)) {
    const error = new Error("Message body must be a JSON object.");
    error.status = 400;
    throw error;
  }

  const content = typeof message.content === "string" ? message.content.trim() : "";
  if (!content) {
    const error = new Error("Message content is required.");
    error.status = 400;
    throw error;
  }
  if (content.length > MAX_MESSAGE_LENGTH) {
    const error = new Error(`Message content cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
    error.status = 413;
    throw error;
  }

  return {
    content,
    source: typeof message.source === "string" ? message.source.trim().slice(0, 300) || null : null,
    sender: typeof message.sender === "string" ? message.sender.trim().slice(0, 300) || null : null,
    sourceAuthority:
      typeof message.sourceAuthority === "string"
        ? message.sourceAuthority.trim().slice(0, 100) || null
        : null,
  };
}

async function appendMessages(records) {
  let inserted = [];
  await updateJSON(MESSAGES_FILE, [], (messages) => {
    if (!Array.isArray(messages)) {
      throw new Error("Message storage must contain a JSON array.");
    }

    inserted = records.map((record) => ({
      id: record.id || `message-${crypto.randomUUID()}`,
      content: record.content,
      source: record.source || null,
      sender: record.sender || null,
      sourceAuthority: record.sourceAuthority || null,
      receivedAt: record.receivedAt || new Date().toISOString(),
      status: "received",
      ingestionKey: record.ingestionKey || null,
    }));

    const knownIngestionKeys = new Set(
      messages.map((message) => message.ingestionKey).filter(Boolean),
    );
    inserted = inserted.filter(
      (message) => !message.ingestionKey || !knownIngestionKeys.has(message.ingestionKey),
    );
    messages.push(...inserted);
    return messages;
  });
  return inserted;
}

async function importInitialMessages() {
  let text;
  try {
    text = await readMessageFile(INITIAL_MESSAGES_FILE);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  const blocks = splitMessageText(text);
  if (blocks.length === 0) return [];

  const fileIdentity = crypto
    .createHash("sha256")
    .update(text)
    .digest("hex");
  return appendMessages(
    blocks.map((content, index) => ({
      content,
      source: "Initial messages file",
      ingestionKey: `${fileIdentity}:${index}`,
    })),
  );
}

async function getMessages() {
  await importInitialMessages();
  const [messages, facts] = await Promise.all([
    readJSON(MESSAGES_FILE, []),
    factManager.getAllFacts(),
  ]);
  if (!Array.isArray(messages)) {
    throw new Error("Message storage must contain a JSON array.");
  }
  const factsByMessage = new Map();
  for (const fact of facts) {
    const messageIds = new Set([
      fact.messageId,
      ...(Array.isArray(fact.sourceReferences)
        ? fact.sourceReferences.map((reference) => reference.messageId)
        : []),
    ]);
    for (const messageId of messageIds) {
      if (!messageId) continue;
      if (!factsByMessage.has(messageId)) factsByMessage.set(messageId, []);
      factsByMessage.get(messageId).push(fact);
    }
  }

  return {
    factCount: facts.length,
    messages: messages.map((message) => ({
      ...message,
      extractedFacts: factsByMessage.get(message.id) || [],
    })),
  };
}

async function submitMessage(input) {
  const message = validateMessage(input);
  const [created] = await appendMessages([message]);
  return created;
}

async function uploadMessageFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || !file.originalname) {
    const error = new Error("A valid message file is required.");
    error.status = 400;
    throw error;
  }

  const text = await readMessageBuffer(file.buffer, file.originalname);
  const blocks = splitMessageText(text);
  if (blocks.length === 0) {
    const error = new Error("The uploaded file did not contain readable text.");
    error.status = 422;
    throw error;
  }

  const fileHash = crypto.createHash("sha256").update(file.buffer).digest("hex");
  const source = `File upload: ${path.basename(file.originalname)}`;
  const messages = await appendMessages(
    blocks.map((content, index) => ({
      content,
      source,
      ingestionKey: `${fileHash}:${index}`,
    })),
  );

  return {
    fileName: path.basename(file.originalname),
    messageCount: messages.length,
    messages,
  };
}

async function processMessageBatch() {
  if (processingStatus.processing) {
    const error = new Error("Message processing is already in progress.");
    error.status = 409;
    throw error;
  }

  processingStatus.processing = true;
  processingStatus.startedAt = new Date().toISOString();
  processingStatus.lastError = null;

  try {
    await importInitialMessages();
    const messages = await readJSON(MESSAGES_FILE, []);
    if (!Array.isArray(messages)) {
      throw new Error("Message storage must contain a JSON array.");
    }
    const pending = messages.filter((message) => message.status !== "processed");

    if (pending.length === 0) {
      const currentFacts = await factManager.getAllFacts();
      const conflicts = await detectAndResolveConflicts(currentFacts);
      const plan = await generateReliefPlan();
      processingStatus.completedAt = new Date().toISOString();
      return {
        processedMessages: [],
        facts: currentFacts,
        conflicts,
        plan,
      };
    }

    const extractedFacts = await extractFacts(pending);
    const storedFacts = await factManager.addFacts(extractedFacts);
    const factsByMessage = new Map();
    extractedFacts.forEach((fact, index) => {
      if (!factsByMessage.has(fact.messageId)) factsByMessage.set(fact.messageId, []);
      factsByMessage.get(fact.messageId).push(storedFacts[index].id);
    });
    const pendingIds = new Set(pending.map((message) => message.id));
    const processedAt = new Date().toISOString();
    await updateJSON(MESSAGES_FILE, [], (current) =>
      current.map((message) =>
        pendingIds.has(message.id)
          ? {
              ...message,
              status: "processed",
              processedAt,
              factIds: factsByMessage.get(message.id) || [],
            }
          : message,
      ),
    );

    const allFacts = await factManager.getAllFacts();
    const conflicts = await detectAndResolveConflicts(allFacts);
    const plan = await generateReliefPlan();
    processingStatus.completedAt = new Date().toISOString();

    return {
      processedMessages: pending.map((message) => message.id),
      facts: storedFacts,
      conflicts,
      plan,
    };
  } catch (error) {
    processingStatus.lastError =
      Number.isInteger(error.status) && error.status < 500
        ? error.message
        : "Message processing failed.";
    throw error;
  } finally {
    processingStatus.processing = false;
  }
}

function getProcessingStatus() {
  return { ...processingStatus };
}

module.exports = {
  MAX_MESSAGE_LENGTH,
  getMessages,
  getProcessingStatus,
  importInitialMessages,
  processMessageBatch,
  submitMessage,
  uploadMessageFile,
};
