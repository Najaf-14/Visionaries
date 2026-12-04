const path = require("path");
const { writeJSON } = require("../utils/fileWriter");
const { getAllFacts } = require("./factManager");
const { claimKey, getConflicts, valueKey } = require("./conflictResolver");
const { validatePlan } = require("./constraintValidator");

const PLAN_FILE = path.join(__dirname, "../data/currentPlan.json");
const DAY_COUNT = 5;
const RESOURCE_CATEGORIES = ["shelter", "food", "medical", "transport", "volunteers"];

function normalize(value) {
  return value === null || value === undefined
    ? ""
    : String(value).trim().toLowerCase();
}

function resourceCategory(fact) {
  const text = `${fact.resourceType || ""} ${fact.category || ""}`.toLowerCase();
  if (/shelter|capacity/.test(text)) return "shelter";
  if (/food|supply|supplies/.test(text)) return "food";
  if (/medical|medicine|health/.test(text)) return "medical";
  if (/transport|vehicle|route/.test(text)) return "transport";
  if (/volunteer|staff|shift/.test(text)) return "volunteers";
  if (/budget|fund/.test(text)) return "budget";
  return null;
}

function factNumber(fact) {
  if (typeof fact.value === "number" && Number.isFinite(fact.value)) {
    return fact.value;
  }
  if (
    typeof fact.value === "string" &&
    /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(fact.value.trim())
  ) {
    const value = Number(fact.value);
    return Number.isFinite(value) ? value : null;
  }
  return null;
}

function factRole(fact) {
  const recordType = normalize(fact.recordType);
  if (["requirement", "need", "required"].includes(recordType)) return "required";
  if (["available_resource", "availability", "available"].includes(recordType)) {
    return "available";
  }
  if (["allocation", "allocated"].includes(recordType)) return "allocated";
  return null;
}

function conflictKey(conflict) {
  return claimKey(conflict);
}

function factConflictKey(fact) {
  return claimKey(fact);
}

function filterConflictedFacts(facts, conflicts) {
  const byKey = new Map(conflicts.map((conflict) => [conflictKey(conflict), conflict]));
  return facts.filter((fact) => {
    const conflict = byKey.get(factConflictKey(fact));
    if (!conflict) return true;
    if (conflict.status === "unresolved") return false;
    if (conflict.status === "resolved") {
      return valueKey(fact.value) === valueKey(conflict.selectedValue);
    }
    return true;
  });
}

function sumFactValues(facts, requireUnit = false) {
  if (!facts.length) return null;
  const units = new Set(facts.map((fact) => normalize(fact.unit)));
  if (
    units.size > 1 ||
    (requireUnit &&
      facts.some((fact) => !normalize(fact.unit)))
  ) {
    return null;
  }
  const values = facts.map(factNumber);
  return values.every((value) => value !== null)
    ? values.reduce((total, value) => total + value, 0)
    : null;
}

function unitOf(facts) {
  const units = new Set(facts.map((fact) => normalize(fact.unit)));
  return units.size === 1 && !units.has("") ? facts[0].unit : null;
}

function toResourceReport(fact) {
  const role = factRole(fact);
  const value = factNumber(fact);
  const sourceReferences =
    Array.isArray(fact.sourceReferences) && fact.sourceReferences.length
      ? fact.sourceReferences
      : [
          {
            source: fact.source || null,
            sourceAuthority: fact.sourceAuthority || null,
            timestamp: fact.timestamp || null,
            confidence: fact.confidence ?? null,
            messageId: fact.messageId || null,
            evidence: Array.isArray(fact.evidence) ? fact.evidence : [],
            isApproximate: fact.isApproximate === true,
          },
        ];
  return {
    id: fact.id,
    category: fact.category,
    name: fact.resourceName || fact.category,
    resourceName: fact.resourceName || null,
    resourceType: fact.resourceType || null,
    description: fact.description || null,
    location: fact.location || null,
    recordType: fact.recordType || "context",
    value: value === null ? fact.value : value,
    unit: fact.unit || null,
    source: fact.source || null,
    sourceAuthority: fact.sourceAuthority || null,
    timestamp: fact.timestamp || null,
    confidence: fact.confidence ?? null,
    isApproximate: fact.isApproximate === true,
    evidence: Array.isArray(fact.evidence) ? fact.evidence : [],
    messageId: fact.messageId || null,
    sourceReferences,
    ...(role === "available" && value !== null ? { available: value } : {}),
    ...(role === "required" && value !== null ? { required: value } : {}),
    ...(role === "allocated" && value !== null ? { allocated: value } : {}),
  };
}

function resourceComparisonKey(fact) {
  return claimKey({ ...fact, recordType: null });
}

function sumPairedDifference(baseFacts, comparedFacts, difference) {
  if (baseFacts.length === 0 || comparedFacts.length === 0) return null;

  const baseGroups = new Map();
  const comparedGroups = new Map();
  for (const fact of baseFacts) {
    const key = resourceComparisonKey(fact);
    if (!baseGroups.has(key)) baseGroups.set(key, []);
    baseGroups.get(key).push(fact);
  }
  for (const fact of comparedFacts) {
    const key = resourceComparisonKey(fact);
    if (!comparedGroups.has(key)) comparedGroups.set(key, []);
    comparedGroups.get(key).push(fact);
  }

  let total = 0;
  for (const [key, baseGroup] of baseGroups) {
    const comparedGroup = comparedGroups.get(key);
    if (!comparedGroup) return null;
    const baseValue = sumFactValues(baseGroup, true);
    const comparedValue = sumFactValues(comparedGroup, true);
    if (baseValue === null || comparedValue === null) return null;
    total += difference(baseValue, comparedValue);
  }
  return total;
}

function factText(fact) {
  return [
    fact.resourceName,
    fact.resourceType,
    fact.description,
    ...(Array.isArray(fact.evidence) ? fact.evidence : []),
  ]
    .filter((value) => typeof value === "string")
    .join(" ");
}

function isVehicleFact(fact) {
  return /vehicle|truck|bus|van|boat|ambulance/i.test(factText(fact));
}

function isOutOfServiceFact(fact) {
  return /\b(out of service|out-of-service|not operational|unavailable|not working)\b/i.test(
    factText(fact),
  );
}

function isExplicitlyOperationalFact(fact) {
  return (
    /\b(operational|in service)\b/i.test(factText(fact)) &&
    !isOutOfServiceFact(fact)
  );
}

function isShelterCapacityFact(fact) {
  return (
    factRole(fact) === "available" &&
    /capacity|bed|accommodat/i.test(factText(fact))
  );
}

function decorateReports(facts, conflicts) {
  const conflictsByKey = new Map(
    conflicts.map((conflict) => [claimKey(conflict), conflict]),
  );
  return facts.map((fact) => {
    const conflict = conflictsByKey.get(claimKey(fact));
    return {
      ...toResourceReport(fact),
      conflictId: conflict?.id || null,
      conflictStatus: conflict?.status || null,
      conflictingValues: conflict
        ? Array.isArray(conflict.claims)
          ? conflict.claims.map((claim) => claim.value)
          : [conflict.firstReportedValue, conflict.conflictingValue].filter(
              (value) => value !== null && value !== undefined,
            )
        : [],
      selectedValue: conflict?.selectedValue ?? null,
    };
  });
}

function buildResourceOverview(allFacts, conflicts, category) {
  if (!RESOURCE_CATEGORIES.includes(category)) {
    const error = new Error(`Unknown resource category: ${category}`);
    error.status = 400;
    throw error;
  }
  const resourceFacts = allFacts.filter(
    (fact) => resourceCategory(fact) === category,
  );
  const relevantFacts = filterConflictedFacts(resourceFacts, conflicts);
  const availableFacts = relevantFacts.filter(
    (fact) => factRole(fact) === "available",
  );
  const requiredFacts = relevantFacts.filter(
    (fact) => factRole(fact) === "required",
  );
  const allocatedFacts = relevantFacts.filter(
    (fact) => factRole(fact) === "allocated",
  );
  const reports = decorateReports(resourceFacts, conflicts);
  const safeReports = decorateReports(relevantFacts, conflicts);
  const conflictIds = new Set(
    reports
      .filter((report) => report.conflictId)
      .map((report) => report.conflictId),
  );
  const summary = {
    reportCount: reports.length,
    verifiedReportCount: relevantFacts.length,
    conflictCount: conflictIds.size,
    required: sumFactValues(requiredFacts, true),
    available: sumFactValues(availableFacts, true),
    allocated: sumFactValues(allocatedFacts, true),
    requiredUnit: unitOf(requiredFacts),
    requiredIsApproximate: requiredFacts.some(
      (fact) => fact.isApproximate === true,
    ),
    availableUnit: unitOf(availableFacts),
    allocatedUnit: unitOf(allocatedFacts),
  };
  const data = { summary, sourceReports: reports };

  if (category === "shelter") {
    const capacityFacts = relevantFacts.filter(isShelterCapacityFact);
    const totalCapacity = sumFactValues(capacityFacts, true);
    data.shelters = reports.map((report) => ({
      ...report,
      shelterName: report.name,
      shelterType: report.resourceType || null,
      capacity: isShelterCapacityFact(report) ? report.available ?? null : null,
      occupied: null,
      allocated: report.allocated ?? null,
      status: report.conflictStatus ? "Conflicting report" : null,
    }));
    summary.totalCapacity = totalCapacity;
    summary.occupiedCapacity = null;
    summary.availableCapacity = null;
    summary.utilization = null;
  } else if (category === "food") {
    data.items = reports.map((report) => ({
      ...report,
      status: report.conflictStatus ? "Conflicting report" : null,
      distributionStatus: null,
    }));
    const categoryGroups = new Map();
    for (const report of safeReports) {
      const key = JSON.stringify([report.category, report.name, report.unit]);
      if (!categoryGroups.has(key)) {
        categoryGroups.set(key, {
          category: report.name,
          unit: report.unit,
          availableValues: [],
          allocatedValues: [],
        });
      }
      const group = categoryGroups.get(key);
      if (typeof report.available === "number") group.availableValues.push(report.available);
      if (typeof report.allocated === "number") group.allocatedValues.push(report.allocated);
    }
    data.categories = [...categoryGroups.values()]
      .filter(
        (group) =>
          group.availableValues.length > 0 && group.allocatedValues.length > 0,
      )
      .map((group) => ({
        category: group.category,
        unit: group.unit,
        available: group.availableValues.reduce((total, value) => total + value, 0),
        allocated: group.allocatedValues.reduce((total, value) => total + value, 0),
      }));
    summary.availableStock = summary.available;
    summary.allocatedSupplies = summary.allocated;
    const units = new Set(relevantFacts.map((fact) => normalize(fact.unit)));
    summary.unit =
      units.size === 1 && !units.has("")
        ? relevantFacts.find((fact) => fact.unit)?.unit
        : null;
    summary.foodPackages = summary.available;
    summary.requiredPackages = summary.required;
    summary.distributedPackages = summary.allocated;
    summary.remainingStock = sumPairedDifference(
      availableFacts,
      allocatedFacts,
      (available, allocated) => available - allocated,
    );
    summary.shortage = sumPairedDifference(
      requiredFacts,
      availableFacts,
      (required, available) => Math.max(required - available, 0),
    );
    summary.shortageUnit = summary.requiredUnit;
  } else if (category === "transport") {
    const isVehicle = (report) =>
      isVehicleFact(report);
    const isRoute = (report) =>
      /route|destination|delivery/i.test(
        factText(report),
      );
    data.vehicles = reports
      .filter(isVehicle)
      .map((report) => ({
        ...report,
        operationalStatus: isOutOfServiceFact(report)
          ? "Out of service"
          : isExplicitlyOperationalFact(report)
            ? "Operational"
            : null,
      }));
    data.outOfServiceVehicles = data.vehicles.filter(
      (report) => report.operationalStatus === "Out of service",
    );
    data.routes = reports.filter(isRoute);
    summary.availableVehicles = sumFactValues(
      availableFacts.filter(isVehicle),
      true,
    );
    summary.requiredVehicles = sumFactValues(
      requiredFacts.filter(isVehicle),
      true,
    );
    summary.assignedVehicles = sumFactValues(
      allocatedFacts.filter(isVehicle),
      true,
    );
    summary.operationalVehicles = sumFactValues(
      availableFacts.filter(isExplicitlyOperationalFact),
      true,
    );
    const outOfServiceFacts = relevantFacts.filter(
      (fact) => isVehicle(fact) && isOutOfServiceFact(fact),
    );
    summary.outOfServiceVehicles =
      outOfServiceFacts.length === 1 ? factNumber(outOfServiceFacts[0]) : null;
    summary.routes =
      new Set(data.routes.map((route) => route.name).filter(Boolean)).size || null;
  } else if (category === "medical") {
    data.supplies = reports.filter((report) =>
      /supply|supplies|medicine|medication|kit/i.test(factText(report)),
    );
    data.teams = reports.filter((report) =>
      /team|clinician|medical staff/i.test(factText(report)),
    );
    data.requests = reports.filter((report) => factRole(report) === "required");
    data.ambulances = reports.filter((report) =>
      /\bambulance(s)?\b/i.test(factText(report)),
    );
    summary.availableSupplies = sumFactValues(
      availableFacts.filter((fact) =>
        /supply|supplies|medicine|medication|kit/i.test(factText(fact)),
      ),
      true,
    );
    summary.medicalTeams = sumFactValues(
      availableFacts.filter((fact) =>
        /team|clinician|medical staff/i.test(factText(fact)),
      ),
      true,
    );
    summary.availableAmbulances = sumFactValues(
      availableFacts.filter((fact) =>
        /\bambulance(s)?\b/i.test(factText(fact)),
      ),
      true,
    );
    const patientRequirements = requiredFacts.filter(
      (fact) =>
        normalize(fact.unit) === "people" &&
        /injur|patient|treatment|medical/i.test(factText(fact)),
    );
    summary.injuredPeople = sumFactValues(patientRequirements, true);
    summary.urgentTreatmentPeople = sumFactValues(
      patientRequirements.filter((fact) =>
        /\b(urgent|critical|emergency)\b/i.test(factText(fact)),
      ),
      true,
    );
    summary.openRequests = data.requests.length || null;
  } else if (category === "volunteers") {
    data.shifts = reports.filter((report) =>
      /shift|morning|afternoon|night/i.test(factText(report)),
    );
    data.volunteers = reports;
    summary.totalVolunteers = null;
    summary.requiredVolunteers = summary.required;
    summary.assignedVolunteers = summary.allocated;
    summary.availableVolunteers = summary.available;
    summary.shiftCount = data.shifts.length || null;
    summary.unassignedRequirements = sumPairedDifference(
      requiredFacts,
      allocatedFacts,
      (required, allocated) => Math.max(required - allocated, 0),
    );
  }

  return data;
}

async function getResourceOverview(category) {
  const [facts, conflicts] = await Promise.all([getAllFacts(), getConflicts()]);
  return buildResourceOverview(facts, conflicts, category);
}

function makeBudget(storedFacts, planningFacts = storedFacts, conflicts = []) {
  const budgetFacts = storedFacts.filter(
    (fact) => resourceCategory(fact) === "budget",
  );
  const planningBudgetFacts = planningFacts.filter(
    (fact) => resourceCategory(fact) === "budget",
  );
  const availableFacts = planningBudgetFacts.filter(
    (fact) => factRole(fact) === "available",
  );
  const requiredFacts = planningBudgetFacts.filter(
    (fact) => factRole(fact) === "required",
  );
  const allocatedFacts = planningBudgetFacts.filter(
    (fact) => factRole(fact) === "allocated",
  );
  const totalAvailable = sumFactValues(availableFacts, true);
  const allocations = allocatedFacts.map((fact) => ({
    category: fact.resourceName || fact.location || "Uncategorized",
    amount: factNumber(fact),
    unit: fact.unit || null,
    source: fact.source || null,
    sourceAuthority: fact.sourceAuthority || null,
    messageId: fact.messageId || null,
    confidence: fact.confidence ?? null,
    evidence: Array.isArray(fact.evidence) ? fact.evidence : [],
    sourceReferences: toResourceReport(fact).sourceReferences,
  }));
  const totalAllocated =
    allocations.length > 0 ? sumFactValues(allocatedFacts, true) : null;
  const allBudgetFactsHaveCurrency =
    budgetFacts.length > 0 &&
    budgetFacts.every(
      (fact) => typeof fact.unit === "string" && fact.unit.trim().length > 0,
    );

  const currencies = [
    ...new Set(
      budgetFacts
        .map((fact) => fact.unit)
        .filter((unit) => typeof unit === "string" && unit.trim()),
    ),
  ];

  return {
    currency:
      allBudgetFactsHaveCurrency && currencies.length === 1 ? currencies[0] : null,
    totalAvailable,
    reportedRequirement: sumFactValues(requiredFacts, true),
    requirementUnit: unitOf(requiredFacts),
    allocations,
    sourceReports: decorateReports(budgetFacts, conflicts),
    totalAllocated,
    remaining: sumPairedDifference(
      availableFacts,
      allocatedFacts,
      (available, allocated) => available - allocated,
    ),
  };
}

function createResourceSummary(facts) {
  return Object.fromEntries(
    [...RESOURCE_CATEGORIES, "budget"].map((category) => {
      const reports = facts
        .filter((fact) => resourceCategory(fact) === category)
        .map(toResourceReport);
      const requirements = reports.filter(
        (fact) => factRole(fact) === "required",
      );
      const availability = reports.filter(
        (fact) => factRole(fact) === "available",
      );
      const allocations = reports.filter(
        (fact) => factRole(fact) === "allocated",
      );
      return [
        category,
        {
          reports,
          requirements,
          availability,
          allocations,
          totals: {
            required: sumFactValues(requirements, true),
            requiredUnit: unitOf(requirements),
            requiredIsApproximate: requirements.some(
              (fact) => fact.isApproximate === true,
            ),
            available: sumFactValues(availability, true),
            availableUnit: unitOf(availability),
            allocated: sumFactValues(allocations, true),
            allocatedUnit: unitOf(allocations),
          },
        },
      ];
    }),
  );
}

function buildReliefPlan(storedFacts, conflicts) {
  if (!Array.isArray(storedFacts) || !Array.isArray(conflicts)) {
    throw new TypeError("Relief plan generation requires stored facts and conflicts.");
  }

  const facts = filterConflictedFacts(storedFacts, conflicts);
  const resourceSummary = createResourceSummary(facts);
  const budget = makeBudget(storedFacts, facts, conflicts);
  const planningAssumptions = [
    "No daily resource quantities or activities are scheduled because source facts do not specify day-by-day assignments.",
  ];

  for (const category of RESOURCE_CATEGORIES) {
    if (resourceSummary[category].reports.length === 0) {
      planningAssumptions.push(
        `No verified ${category} information is available from stored facts.`,
      );
    }
  }

  const days = Array.from({ length: DAY_COUNT }, (_, index) => {
    const day = index + 1;
    return {
      day,
      label: `Day ${day}`,
      date: null,
      status: "Needs information",
      activities: [],
      resources: {},
      allocations: Object.fromEntries(
        RESOURCE_CATEGORIES.map((category) => [category, []]),
      ),
      budget: {
        totalAvailable: budget.totalAvailable,
        plannedAllocation: null,
        remaining: null,
        currency: budget.currency,
      },
      assumptions: planningAssumptions,
    };
  });

  const plan = {
    id: `plan-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    horizonDays: DAY_COUNT,
    days,
    resourceSummary,
    sourceFacts: storedFacts.map(toResourceReport),
    budget,
    sourceFactCount: storedFacts.length,
    planningFactCount: facts.length,
    unresolvedConflictCount: conflicts.filter(
      (conflict) => conflict.status === "unresolved",
    ).length,
    planningAssumptions,
  };
  plan.validation = validatePlan(plan);
  plan.status = plan.validation.valid ? "validated" : "not_validated";

  return plan;
}

async function generateReliefPlan() {
  const [storedFacts, conflicts] = await Promise.all([
    getAllFacts(),
    getConflicts(),
  ]);
  const plan = buildReliefPlan(storedFacts, conflicts);
  await writeJSON(PLAN_FILE, plan);
  return plan;
}

async function getCurrentPlan() {
  const { readJSON } = require("../utils/fileWriter");
  const plan = await readJSON(PLAN_FILE, {});
  return plan && typeof plan === "object" && !Array.isArray(plan) ? plan : {};
}

async function getResourceAllocations(category) {
  const plan = await getCurrentPlan();
  if (!RESOURCE_CATEGORIES.includes(category)) {
    const error = new Error(`Unknown resource category: ${category}`);
    error.status = 400;
    throw error;
  }

  return (Array.isArray(plan.days) ? plan.days : []).map((day) => ({
    day: day.day,
    label: day.label,
    allocations: day.allocations?.[category] || [],
  }));
}

async function getBudget() {
  const plan = await getCurrentPlan();
  return plan.budget || {
    currency: null,
    totalAvailable: null,
    allocations: [],
    totalAllocated: null,
    remaining: null,
  };
}

module.exports = {
  PLAN_FILE,
  buildReliefPlan,
  buildResourceOverview,
  generateReliefPlan,
  getBudget,
  getCurrentPlan,
  getResourceOverview,
  getResourceAllocations,
};
