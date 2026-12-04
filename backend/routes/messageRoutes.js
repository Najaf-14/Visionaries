const express = require("express");
const multer = require("multer");
const path = require("path");
const {
  getMessages,
  processMessages,
  submitMessage,
  uploadFile,
} = require("../controllers/messageController");
const { MAX_FILE_SIZE, SUPPORTED_EXTENSIONS } = require("../utils/fileReader");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(_request, file, callback) {
    const extension = path.extname(file.originalname || "").toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(extension)) {
      const error = new Error("Unsupported file format. Use TXT, PDF or DOCX.");
      error.status = 415;
      callback(error);
      return;
    }
    callback(null, true);
  },
});

router.get("/", getMessages);
router.post("/", submitMessage);
router.post("/upload", upload.single("file"), uploadFile);
router.post("/process", processMessages);

module.exports = router;
