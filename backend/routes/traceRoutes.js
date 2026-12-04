const express = require("express");
const controller = require("../controllers/traceController");

const router = express.Router();

router.get("/trace", controller.getTraces);
router.get("/trace/summary", controller.getSummary);
router.get("/trace/conflicts", controller.getConflicts);
router.get("/trace/status", controller.getStatus);

router.get("/traces", controller.getTraces);
router.get("/traces/tokens", controller.getSummary);
router.get("/conflicts", controller.getConflicts);

module.exports = router;
