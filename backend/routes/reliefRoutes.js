const express = require("express");
const controller = require("../controllers/reliefController");

const router = express.Router();

router.get("/relief/plan", controller.getPlan);
router.post("/relief/generate", controller.generatePlan);
router.get("/relief/shelter", controller.getShelter);
router.get("/relief/food", controller.getFood);
router.get("/relief/transport", controller.getTransport);
router.get("/relief/medical", controller.getMedical);
router.get("/relief/budget", controller.getBudget);
router.get("/relief/volunteers", controller.getVolunteers);

router.get("/relief-plan", controller.getPlan);
router.post("/relief-plan/generate", controller.generatePlan);
router.get("/shelter", controller.getShelter);
router.get("/food", controller.getFood);
router.get("/transport", controller.getTransport);
router.get("/medical", controller.getMedical);
router.get("/budget", controller.getBudget);
router.get("/volunteers", controller.getVolunteers);

module.exports = router;
