const planningEngine = require("../services/planningEngine");
const { asyncHandler, sendSuccess } = require("../utils/http");

const getPlan = asyncHandler(async (_request, response) => {
  const plan = await planningEngine.getCurrentPlan();
  return sendSuccess(response, plan, "Current relief plan retrieved");
});

const generatePlan = asyncHandler(async (_request, response) => {
  const plan = await planningEngine.generateReliefPlan();
  return sendSuccess(response, plan, "Relief plan generated");
});

const getShelter = asyncHandler(async (_request, response) => {
  const data = await planningEngine.getResourceOverview("shelter");
  return sendSuccess(response, data, "Shelter information retrieved");
});

const getFood = asyncHandler(async (_request, response) => {
  const data = await planningEngine.getResourceOverview("food");
  return sendSuccess(response, data, "Food information retrieved");
});

const getTransport = asyncHandler(async (_request, response) => {
  const data = await planningEngine.getResourceOverview("transport");
  return sendSuccess(response, data, "Transport information retrieved");
});

const getMedical = asyncHandler(async (_request, response) => {
  const data = await planningEngine.getResourceOverview("medical");
  return sendSuccess(response, data, "Medical information retrieved");
});

const getBudget = asyncHandler(async (_request, response) => {
  const budget = await planningEngine.getBudget();
  const summary = {
    totalBudget: budget.totalAvailable,
    allocatedBudget: budget.totalAllocated,
    remainingBudget: budget.remaining,
    reportedRequirement: budget.reportedRequirement,
    requirementUnit: budget.requirementUnit,
    utilization:
      typeof budget.totalAvailable === "number" &&
      budget.totalAvailable > 0 &&
      typeof budget.totalAllocated === "number"
        ? Math.round((budget.totalAllocated / budget.totalAvailable) * 100)
        : null,
  };
  const categories = (Array.isArray(budget.allocations) ? budget.allocations : []).map((allocation) => ({
    ...allocation,
    allocated: allocation.amount,
  }));
  return sendSuccess(
    response,
    { summary, categories, ...budget },
    "Budget information retrieved",
  );
});

const getVolunteers = asyncHandler(async (_request, response) => {
  const data = await planningEngine.getResourceOverview("volunteers");
  return sendSuccess(response, data, "Volunteer shift information retrieved");
});

module.exports = {
  generatePlan,
  getBudget,
  getFood,
  getMedical,
  getPlan,
  getShelter,
  getTransport,
  getVolunteers,
};
