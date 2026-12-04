require("dotenv").config();

const express = require("express");
const cors = require("cors");

const messageRoutes = require("./routes/messageRoutes");
const reliefRoutes = require("./routes/reliefRoutes");
const traceRoutes = require("./routes/traceRoutes");
const { sendSuccess } = require("./utils/http");

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_request, response) =>
  sendSuccess(
    response,
    { status: "ok", timestamp: new Date().toISOString() },
    "Visionaries backend is running",
  ),
);

app.use("/api/messages", messageRoutes);
app.use("/api", reliefRoutes);
app.use("/api", traceRoutes);

app.use((_request, response) =>
  response.status(404).json({
    success: false,
    message: "API endpoint not found",
    data: null,
    errors: [],
  }),
);

app.use((error, request, response, _next) => {
  const status =
    error.code === "LIMIT_FILE_SIZE"
      ? 413
      : Number.isInteger(error.status) && error.status >= 400 && error.status < 500
        ? error.status
        : 500;
  const message =
    status < 500
      ? error.message
      : "An unexpected server error occurred.";
  console.error("API request failed", {
    method: request.method,
    path: request.path,
    status,
    code: error.code || "REQUEST_ERROR",
  });

  response.status(status).json({
    success: false,
    message,
    data: null,
    errors: [{ code: error.code || `HTTP_${status}` }],
  });
});

const configuredPort = Number(process.env.PORT || 5000);
if (!Number.isInteger(configuredPort) || configuredPort < 0 || configuredPort > 65535) {
  throw new Error("PORT must be an integer between 0 and 65535.");
}

if (require.main === module) {
  app.listen(configuredPort, () => {
    console.log(`Visionaries backend running on http://localhost:${configuredPort}`);
  });
}

module.exports = app;
