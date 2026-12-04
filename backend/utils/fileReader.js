const fs = require("fs/promises");
const path = require("path");

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const SUPPORTED_EXTENSIONS = new Set([".txt", ".pdf", ".docx"]);

function validateExtension(fileName) {
  const extension = path.extname(fileName || "").toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    throw new Error("Unsupported file format. Use TXT, PDF or DOCX.");
  }
  return extension;
}

async function readMessageBuffer(buffer, fileName) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError("Message file content must be a Buffer.");
  }
  if (buffer.length > MAX_FILE_SIZE) {
    const error = new Error("File exceeds the 10 MB upload limit.");
    error.status = 413;
    throw error;
  }

  const extension = validateExtension(fileName);
  if (extension === ".txt") {
    if (buffer.includes(0)) {
      const error = new Error("The TXT file contains binary data and cannot be decoded safely.");
      error.status = 422;
      throw error;
    }
    return buffer.toString("utf8").replace(/^\uFEFF/, "");
  }

  if (extension === ".pdf") {
    if (!buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"))) {
      const error = new Error("The uploaded file is not a valid PDF document.");
      error.status = 422;
      throw error;
    }
    const pdfParse = require("pdf-parse");
    const result = await pdfParse(buffer);
    return result.text || "";
  }

  if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
    const error = new Error("The uploaded file is not a valid DOCX document.");
    error.status = 422;
    throw error;
  }
  const mammoth = require("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value || "";
}

async function readMessageFile(filePath) {
  const stats = await fs.stat(filePath);
  if (stats.size > MAX_FILE_SIZE) {
    const error = new Error("File exceeds the 10 MB processing limit.");
    error.status = 413;
    throw error;
  }
  return readMessageBuffer(await fs.readFile(filePath), filePath);
}

module.exports = {
  MAX_FILE_SIZE,
  SUPPORTED_EXTENSIONS,
  readMessageBuffer,
  readMessageFile,
};
