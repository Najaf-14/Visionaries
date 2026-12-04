const crypto = require("crypto");
const path = require("path");
const { readJSON, updateJSON } = require("../utils/fileWriter");

const FACTS_FILE = path.join(__dirname, "../data/facts.json");

function sourceReference(fact) {
  return {
    source: fact.source || null,
    sourceAuthority: fact.sourceAuthority || null,
    timestamp: fact.timestamp || null,
    confidence: fact.confidence ?? null,
    messageId: fact.messageId || null,
    evidence: Array.isArray(fact.evidence) ? fact.evidence : [],
    isCorrection: fact.isCorrection === true,
    isOutdated: fact.isOutdated === true,
    supersedesMessageIds: Array.isArray(fact.supersedesMessageIds)
      ? fact.supersedesMessageIds
      : [],
  };
}

function normalized(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim().toLowerCase();
}

function factKey(fact) {
  return JSON.stringify([
    normalized(fact.category),
    normalized(fact.resourceType || fact.category),
    normalized(fact.location),
    normalized(fact.resourceName),
    normalized(fact.recordType),
    normalized(fact.value),
    normalized(fact.unit),
  ]);
}

function sameReference(first, second) {
  return (
    (first.messageId &&
      second.messageId &&
      first.messageId === second.messageId) ||
    (first.source &&
      second.source &&
      first.timestamp &&
      second.timestamp &&
      normalized(first.source) === normalized(second.source) &&
      first.timestamp === second.timestamp)
  );
}

async function getAllFacts(filePath = FACTS_FILE) {
  const facts = await readJSON(filePath, []);
  if (!Array.isArray(facts)) {
    throw new Error("Fact storage must contain a JSON array.");
  }
  return facts;
}

async function addFacts(newFacts, filePath = FACTS_FILE) {
  if (!Array.isArray(newFacts)) {
    throw new TypeError("addFacts expects an array.");
  }

  const saved = [];
  await updateJSON(filePath, [], (facts) => {
    if (!Array.isArray(facts)) {
      throw new Error("Fact storage must contain a JSON array.");
    }

    for (const fact of newFacts) {
      if (!fact || typeof fact !== "object" || Array.isArray(fact)) {
        throw new TypeError("Every fact must be an object.");
      }

      const key = factKey(fact);
      const duplicate = facts.find((existing) => factKey(existing) === key);
      const reference = sourceReference(fact);

      if (duplicate) {
        const references = duplicate.sourceReferences || [];
        if (!references.some((item) => sameReference(item, reference))) {
          duplicate.sourceReferences = [...references, reference];
        }
        saved.push(duplicate);
        continue;
      }

      const record = {
        ...fact,
        id: fact.id || `fact-${crypto.randomUUID()}`,
        sourceReferences: [reference],
        createdAt: new Date().toISOString(),
      };
      facts.push(record);
      saved.push(record);
    }

    return facts;
  });
  return saved;
}

async function getFactsByCategory(category, filePath = FACTS_FILE) {
  const target = normalized(category);
  return (await getAllFacts(filePath)).filter(
    (fact) => normalized(fact.category) === target,
  );
}

async function getFactsByLocation(location, filePath = FACTS_FILE) {
  const target = normalized(location);
  return (await getAllFacts(filePath)).filter(
    (fact) => normalized(fact.location) === target,
  );
}

async function updateFact(id, updates, filePath = FACTS_FILE) {
  let updated;
  await updateJSON(filePath, [], (facts) => {
    if (!Array.isArray(facts)) {
      throw new Error("Fact storage must contain a JSON array.");
    }
    const index = facts.findIndex((fact) => fact.id === id);
    if (index < 0) {
      const error = new Error(`Fact not found: ${id}`);
      error.status = 404;
      throw error;
    }
    updated = { ...facts[index], ...updates, id: facts[index].id };
    facts[index] = updated;
    return facts;
  });
  return updated;
}

module.exports = {
  FACTS_FILE,
  addFacts,
  getAllFacts,
  getFactsByCategory,
  getFactsByLocation,
  updateFact,
};
