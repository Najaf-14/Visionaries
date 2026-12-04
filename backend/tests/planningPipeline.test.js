const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { normalizeFact } = require("../agents/messageReader");
const { addFacts } = require("../services/factManager");
const {
  buildReliefPlan,
  buildResourceOverview,
} = require("../services/planningEngine");

const messageId = "message-report";
const message = {
  id: messageId,
  source: "Manual entry",
  sourceAuthority: null,
  receivedAt: "2026-12-04T08:21:10.229Z",
  content: "Around 60 families need immediate shelter.",
};

test("fact normalization preserves exact evidence and approximate values", () => {
  const fact = normalizeFact(
    {
      messageId,
      category: "shelter",
      resourceType: "shelter",
      recordType: "requirement",
      location: "Village Hassan Abdal",
      resourceName: "shelter",
      value: "60",
      unit: "families",
      timestamp: null,
      confidence: 0.9,
      evidence: "Around 60 families need immediate shelter.",
    },
    new Map([[messageId, message]]),
  );

  assert.equal(fact.value, 60);
  assert.equal(fact.isApproximate, true);
  assert.deepEqual(fact.evidence, ["Around 60 families need immediate shelter."]);
  assert.equal(fact.timestamp, null);
  assert.equal(fact.messageId, messageId);
});

test("duplicate facts enrich existing provenance without creating a second record", async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "visionaries-facts-"));
  const filePath = path.join(directory, "facts.json");
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const original = {
    category: "shelter",
    resourceType: "shelter",
    recordType: "requirement",
    location: "Village Hassan Abdal",
    resourceName: "shelter",
    value: "60",
    unit: "families",
    messageId,
    source: "Manual entry",
    evidence: [],
  };
  const [saved] = await addFacts([original], filePath);
  const [enriched] = await addFacts(
    [{ ...original, value: 60, isApproximate: true, evidence: [message.content] }],
    filePath,
  );
  const records = JSON.parse(await fs.readFile(filePath, "utf8"));

  assert.equal(records.length, 1);
  assert.equal(enriched.id, saved.id);
  assert.equal(records[0].value, 60);
  assert.equal(records[0].isApproximate, true);
  assert.deepEqual(records[0].evidence, [message.content]);
  assert.deepEqual(records[0].sourceReferences[0].evidence, [message.content]);
});

test("five-day plan keeps source totals, unknown schedules, and missing requirements explicit", () => {
  const facts = [
    {
      category: "population",
      resourceType: "families",
      recordType: "context",
      resourceName: "affected families",
      value: "150",
      unit: "families",
      location: "Village Hassan Abdal",
      messageId,
      evidence: ["Approximately 150 families are affected by flooding."],
      isApproximate: true,
    },
    {
      category: "shelter",
      resourceType: "shelter",
      recordType: "requirement",
      resourceName: "shelter",
      value: "60",
      unit: "families",
      location: "Village Hassan Abdal",
      messageId,
      evidence: ["Around 60 families need immediate shelter."],
      isApproximate: true,
    },
    {
      category: "shelter",
      resourceType: "school building",
      recordType: "available_resource",
      resourceName: "school building",
      value: "80",
      unit: "families",
      location: "Village Hassan Abdal",
      messageId,
      description: "One school building is available with a capacity of 80 families.",
      evidence: ["One school building is available with a capacity of 80 families."],
    },
    {
      category: "food",
      resourceType: "food packages",
      recordType: "available_resource",
      resourceName: "food packages",
      value: "500",
      unit: "packages",
      location: "Village Hassan Abdal",
      messageId,
      evidence: ["500 food packages."],
    },
    {
      category: "medical",
      resourceType: "medical attention",
      recordType: "requirement",
      resourceName: "injured people",
      value: "20",
      unit: "people",
      location: "Village Hassan Abdal",
      messageId,
      evidence: ["20 injured people need medical attention."],
    },
    {
      category: "transport",
      resourceType: "rescue vehicles",
      recordType: "available_resource",
      resourceName: "rescue vehicles",
      value: "2",
      unit: "vehicles",
      location: "Village Hassan Abdal",
      messageId,
      evidence: ["2 rescue vehicles are currently available."],
    },
  ];

  const plan = buildReliefPlan(facts, []);

  assert.equal(plan.days.length, 5);
  assert.equal(plan.sourceFactCount, 6);
  assert.equal(plan.sourceFacts.length, 6);
  assert.equal(plan.resourceSummary.shelter.totals.required, 60);
  assert.equal(plan.resourceSummary.shelter.totals.available, 80);
  assert.equal(plan.resourceSummary.shelter.totals.requiredIsApproximate, true);
  assert.equal(plan.resourceSummary.food.totals.available, 500);
  assert.equal(plan.resourceSummary.medical.totals.required, 20);
  assert.equal(plan.resourceSummary.transport.totals.available, 2);
  assert.equal(plan.budget.totalAvailable, null);
  assert.equal(plan.budget.remaining, null);
  assert.equal(plan.status, "not_validated");
  assert.equal(
    plan.days.every(
      (day) =>
        day.activities.length === 0 &&
        Object.values(day.allocations).every((allocations) => allocations.length === 0),
    ),
    true,
  );
  assert.ok(
    plan.validation.missingInformation.some((item) =>
      item.toLowerCase().includes("budget"),
    ),
  );
  assert.ok(
    plan.validation.missingInformation.some((item) =>
      item.toLowerCase().includes("scheduled days"),
    ),
  );
});

test("resource overviews expose conflicting source reports without using them in totals", () => {
  const facts = [
    {
      id: "capacity-80",
      category: "shelter",
      resourceType: "school building",
      recordType: "available_resource",
      resourceName: "school building capacity",
      value: 80,
      unit: "families",
      location: "Village Hassan Abdal",
      messageId: "message-1",
      source: "Local Volunteer Team",
      evidence: ["School building capacity: 80 families."],
      confidence: 0.9,
    },
    {
      id: "capacity-70",
      category: "shelter",
      resourceType: "school building",
      recordType: "available_resource",
      resourceName: "school building capacity",
      value: 70,
      unit: "families",
      location: "Village Hassan Abdal",
      messageId: "message-2",
      source: "District Report",
      evidence: ["Updated school capacity: 70 families."],
      confidence: 0.8,
    },
    {
      id: "shelter-need",
      category: "shelter",
      resourceType: "shelter",
      recordType: "requirement",
      resourceName: "immediate shelter",
      value: 60,
      unit: "families",
      location: "Village Hassan Abdal",
      messageId: "message-1",
      source: "Local Volunteer Team",
      evidence: ["60 families need immediate shelter."],
      confidence: 0.9,
    },
    {
      id: "shelter-need-update",
      category: "shelter",
      resourceType: "shelter",
      recordType: "requirement",
      resourceName: "immediate shelter",
      value: 95,
      unit: "families",
      location: "Village Hassan Abdal",
      messageId: "message-2",
      source: "District Report",
      evidence: ["95 families need immediate shelter."],
      confidence: 0.8,
    },
  ];
  const conflicts = [
    { ...facts[0], id: "capacity-conflict", status: "unresolved", claims: [{ value: 80 }, { value: 70 }] },
    { ...facts[2], id: "need-conflict", status: "unresolved", claims: [{ value: 60 }, { value: 95 }] },
  ];

  const result = buildResourceOverview(facts, conflicts, "shelter");

  assert.equal(result.sourceReports.length, 4);
  assert.equal(result.summary.reportCount, 4);
  assert.equal(result.summary.verifiedReportCount, 0);
  assert.equal(result.summary.totalCapacity, null);
  assert.equal(result.summary.required, null);
  assert.equal(result.shelters[0].conflictStatus, "unresolved");
  assert.equal(result.shelters[0].conflictId, "capacity-conflict");
  assert.deepEqual(result.shelters[0].evidence, [
    "School building capacity: 80 families.",
  ]);
});

test("transport keeps out-of-service reports separate from available counts", () => {
  const facts = [
    {
      id: "available-vehicles",
      category: "transport",
      resourceType: "rescue vehicles",
      recordType: "available_resource",
      resourceName: "rescue vehicles",
      value: 2,
      unit: "vehicles",
      location: "Village Hassan Abdal",
      evidence: ["2 rescue vehicles are available."],
    },
    {
      id: "out-of-service",
      category: "transport",
      resourceType: "rescue vehicles",
      recordType: "context",
      resourceName: "rescue vehicles",
      value: 1,
      unit: "vehicle",
      location: "Village Hassan Abdal",
      evidence: ["1 rescue vehicle is out of service."],
    },
  ];

  const result = buildResourceOverview(facts, [], "transport");

  assert.equal(result.summary.availableVehicles, 2);
  assert.equal(result.summary.outOfServiceVehicles, 1);
  assert.equal(result.vehicles[1].operationalStatus, "Out of service");
});

test("shelter allocations do not imply occupancy or available capacity", () => {
  const facts = [
    {
      id: "shelter-capacity",
      category: "shelter",
      resourceType: "school building",
      recordType: "available_resource",
      resourceName: "school building capacity",
      value: 80,
      unit: "families",
      evidence: ["School building capacity is 80 families."],
    },
    {
      id: "shelter-allocation",
      category: "shelter",
      resourceType: "school building",
      recordType: "allocation",
      resourceName: "school building",
      value: 25,
      unit: "families",
      evidence: ["25 families have been allocated to the school building."],
    },
  ];

  const result = buildResourceOverview(facts, [], "shelter");

  assert.equal(result.summary.totalCapacity, 80);
  assert.equal(result.summary.allocated, 25);
  assert.equal(result.summary.occupiedCapacity, null);
  assert.equal(result.summary.availableCapacity, null);
  assert.equal(result.summary.utilization, null);
  assert.equal(result.shelters[1].occupied, null);
  assert.equal(result.shelters[1].allocated, 25);
});
