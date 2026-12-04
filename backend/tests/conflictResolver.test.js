const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {
  detectAndResolveConflicts,
} = require("../services/conflictResolver");
const { buildReliefPlan } = require("../services/planningEngine");

const location = "Village Hassan Abdal";
const earlierMessage = "earlier-report";
const updateMessage = "field-update";

function fact(overrides) {
  return {
    category: "food",
    resourceType: "food packages",
    recordType: "available_resource",
    location,
    resourceName: "food packages",
    value: 500,
    unit: "packages",
    messageId: earlierMessage,
    source: "Manual entry",
    evidence: ["500 food packages are available."],
    confidence: 0.9,
    ...overrides,
  };
}

test("detects updated claims when resource labels differ but category and evidence align", async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "visionaries-conflicts-"));
  const filePath = path.join(directory, "conflicts.json");
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const facts = [
    fact({
      category: "population",
      resourceType: "families",
      recordType: "context",
      resourceName: "affected families",
      value: "150",
      unit: "families",
    }),
    fact({
      category: "population",
      resourceType: "affected families",
      recordType: "context",
      resourceName: null,
      value: 230,
      unit: "families",
      messageId: updateMessage,
    }),
    fact({
      category: "shelter",
      resourceType: "shelter",
      recordType: "requirement",
      resourceName: "shelter",
      value: 60,
      unit: "families",
    }),
    fact({
      category: "shelter",
      resourceType: "shelter",
      recordType: "requirement",
      resourceName: null,
      value: 95,
      unit: "families",
      messageId: updateMessage,
    }),
    fact({
      category: "shelter",
      resourceType: "school building",
      recordType: "available_resource",
      resourceName: "school building",
      value: 80,
      unit: "families",
    }),
    fact({
      category: "shelter",
      resourceType: "government school shelter capacity",
      recordType: "available_resource",
      resourceName: "government school",
      value: 70,
      unit: "families",
      messageId: updateMessage,
    }),
    fact({
      category: "medical",
      resourceType: "medical attention",
      recordType: "requirement",
      resourceName: "injured people",
      value: 20,
      unit: "people",
    }),
    fact({
      category: "medical",
      resourceType: "medical assistance",
      recordType: "requirement",
      resourceName: null,
      value: 30,
      unit: "people",
      messageId: updateMessage,
    }),
    fact(),
    fact({
      value: 450,
      messageId: updateMessage,
      resourceName: null,
    }),
    fact({
      value: "450",
      messageId: "repeated-update",
      resourceName: "food packages",
    }),
  ];

  const conflicts = await detectAndResolveConflicts(facts, filePath);

  assert.equal(conflicts.length, 5);
  assert.deepEqual(
    [...new Set(conflicts.map((conflict) => conflict.category))].sort(),
    ["food", "medical", "population", "shelter"],
  );
  assert.equal(
    conflicts.filter((conflict) => conflict.category === "shelter").length,
    2,
  );
  const foodConflict = conflicts.find((conflict) => conflict.category === "food");
  assert.equal(foodConflict.claims.length, 2);
  assert.equal(foodConflict.status, "unresolved");
  assert.equal(foodConflict.claims.find((claim) => claim.value === 450).sources.length, 2);

  const plan = buildReliefPlan(facts, conflicts);
  assert.equal(plan.sourceFactCount, facts.length);
  assert.equal(plan.planningFactCount, 0);
});
