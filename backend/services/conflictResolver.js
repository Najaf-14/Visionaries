const crypto = require("crypto");
const path = require("path");
const { readJSON, updateJSON } = require("../utils/fileWriter");

const CONFLICTS_FILE = path.join(__dirname, "../data/conflicts.json");

function normalize(value) {
  return value === null || value === undefined
    ? ""
    : String(value).trim().toLowerCase();
}

function authorityScore(value) {
  const authority = normalize(value);
  if (/official|government|district|administration|municipal|agency/.test(authority)) {
    return 4;
  }
  if (/verified.*(organization|ngo|relief)|recognized/.test(authority)) return 3;
  if (/organization|ngo|relief/.test(authority)) return 2;
  if (/volunteer|community/.test(authority)) return 1;
  return 0;
}

function referencesFor(fact) {
  return Array.isArray(fact.sourceReferences) && fact.sourceReferences.length
    ? fact.sourceReferences
    : [
        {
          source: fact.source || null,
          sourceAuthority: fact.sourceAuthority || null,
          timestamp: fact.timestamp || null,
          confidence: fact.confidence ?? null,
          messageId: fact.messageId || null,
          evidence: fact.evidence || [],
          isCorrection: fact.isCorrection === true,
          isOutdated: fact.isOutdated === true,
          supersedesMessageIds: fact.supersedesMessageIds || [],
        },
      ];
}

function claimKey(fact) {
  const unitWords = new Set(normalize(fact.unit).match(/[a-z0-9]+/g) || []);
  const genericResourceWords = new Set([
    "available",
    "availability",
    "affected",
    "assistance",
    "attention",
    "building",
    "capacity",
    "currently",
    "emergency",
    "families",
    "family",
    "government",
    "immediate",
    "injured",
    "need",
    "needs",
    "only",
    "people",
    "person",
    "remaining",
    "required",
    "requirement",
    "shelter",
  ]);
  const resourceIdentity = [
    ...new Set(
      `${fact.resourceName || ""} ${fact.resourceType || ""}`
        .toLowerCase()
        .match(/[a-z0-9]+/g) || [],
    ),
  ]
    .filter(
      (word) => !unitWords.has(word) && !genericResourceWords.has(word),
    )
    .sort()
    .join(" ");

  return JSON.stringify([
    normalize(fact.category),
    normalize(fact.location),
    normalize(fact.unit),
    normalize(fact.recordType),
    resourceIdentity,
  ]);
}

function valueKey(value) {
  if (
    typeof value === "string" &&
    /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim())
  ) {
    const numericValue = Number(value);
    if (Number.isFinite(numericValue)) return JSON.stringify(numericValue);
  }
  return JSON.stringify(value);
}

function summarizeClaim(facts) {
  const references = facts.flatMap(referencesFor);
  const sourceNames = [
    ...new Set(references.map((reference) => normalize(reference.source)).filter(Boolean)),
  ];
  const authority = Math.max(
    0,
    ...references.map((reference) => authorityScore(reference.sourceAuthority)),
  );
  const confidenceValues = references
    .filter(
      (reference) =>
        reference.confidence !== null &&
        reference.confidence !== undefined &&
        reference.confidence !== "",
    )
    .map((reference) => Number(reference.confidence))
    .filter((value) => Number.isFinite(value) && value >= 0 && value <= 1);
  const timestamps = references
    .map((reference) => reference.timestamp)
    .filter((timestamp) => timestamp && !Number.isNaN(Date.parse(timestamp)));
  const messageIds = references.map((reference) => reference.messageId).filter(Boolean);

  return {
    value: facts[0].value,
    facts,
    references,
    sources: sourceNames,
    independentSourceCount: sourceNames.length,
    authority,
    confidence:
      confidenceValues.length > 0 ? Math.max(...confidenceValues) : null,
    timestamps,
    latestTimestamp:
      timestamps.length > 0
        ? timestamps.sort((a, b) => Date.parse(b) - Date.parse(a))[0]
        : null,
    messageIds,
    supersedesMessageIds: [
      ...new Set(
        references.flatMap((reference) =>
          Array.isArray(reference.supersedesMessageIds)
            ? reference.supersedesMessageIds
            : [],
        ),
      ),
    ],
    isOutdated: references.some((reference) => reference.isOutdated === true),
    hasCorrection: references.some(
      (reference) =>
        reference.isCorrection === true ||
        (Array.isArray(reference.supersedesMessageIds) &&
          reference.supersedesMessageIds.length > 0),
    ),
    evidence: [
      ...new Set(
        references.flatMap((reference) =>
          Array.isArray(reference.evidence) ? reference.evidence : [],
        ),
      ),
    ],
  };
}

function chooseResolution(claims) {
  const currentClaims = claims.filter((claim) => !claim.isOutdated);
  if (currentClaims.length === 1 && claims.some((claim) => claim.isOutdated)) {
    return {
      claim: currentClaims[0],
      explanation:
        "The competing claim was explicitly marked as outdated by its source context; both claims remain stored.",
    };
  }

  const explicitReplacement = claims.filter((claim) =>
    claims.some(
        (other) =>
          other !== claim &&
          other.messageIds.some((messageId) =>
            claim.supersedesMessageIds.includes(messageId),
          ),
    ),
  );
  if (explicitReplacement.length === 1) {
    return {
        claim: explicitReplacement[0],
        explanation:
          "Selected the claim that explicitly supersedes the competing source message; the prior report remains preserved.",
    };
  }

  const byAuthority = [...claims].sort((a, b) => b.authority - a.authority);
  if (
    byAuthority.length > 1 &&
    byAuthority[0].authority > byAuthority[1].authority
  ) {
    return {
      claim: byAuthority[0],
      explanation:
        "Selected the claim with higher stated source authority. The competing report remains preserved for review.",
    };
  }

  const byIndependence = [...claims].sort(
    (a, b) => b.independentSourceCount - a.independentSourceCount,
  );
  if (
    byIndependence.length > 1 &&
    byIndependence[0].independentSourceCount >= 2 &&
    byIndependence[0].independentSourceCount >
      byIndependence[1].independentSourceCount
  ) {
    return {
      claim: byIndependence[0],
      explanation:
        "Selected the claim supported by more independently identified sources. All conflicting source records are retained.",
    };
  }

  const byEvidence = [...claims].sort(
    (a, b) =>
      b.evidence.length - a.evidence.length ||
      b.independentSourceCount - a.independentSourceCount,
  );
  if (
    byEvidence.length > 1 &&
    byEvidence[0].evidence.length >= 2 &&
    byEvidence[0].evidence.length > byEvidence[1].evidence.length
  ) {
    return {
      claim: byEvidence[0],
      explanation:
        "Selected the claim with more distinct supporting evidence in its source records; all reports are preserved.",
    };
  }

  const byConfidence = [...claims].sort(
    (a, b) => (b.confidence ?? -1) - (a.confidence ?? -1),
  );
  if (
    byConfidence.length > 1 &&
    byConfidence[0].confidence !== null &&
    byConfidence[1].confidence !== null &&
    byConfidence[0].confidence - byConfidence[1].confidence >= 0.2
  ) {
    return {
      claim: byConfidence[0],
      explanation:
        "Selected the claim with materially stronger extraction confidence; provenance and alternatives remain available.",
    };
  }

  const byTimestamp = [...claims].sort(
    (a, b) =>
      Date.parse(b.latestTimestamp || 0) - Date.parse(a.latestTimestamp || 0),
  );
  if (
    byTimestamp.length > 1 &&
    byTimestamp[0].latestTimestamp &&
    byTimestamp[1].latestTimestamp &&
    byTimestamp[0].authority === byTimestamp[1].authority &&
    byTimestamp[0].independentSourceCount ===
      byTimestamp[1].independentSourceCount &&
    byTimestamp[0].confidence !== null &&
    byTimestamp[1].confidence !== null &&
    Math.abs(byTimestamp[0].confidence - byTimestamp[1].confidence) < 0.1 &&
    Date.parse(byTimestamp[0].latestTimestamp) >
      Date.parse(byTimestamp[1].latestTimestamp)
  ) {
    return {
      claim: byTimestamp[0],
      explanation:
        "Source authority, independent support, and confidence were comparable; the later source timestamp was used only as a tie-breaker. Both reports remain available.",
    };
  }

  const correction = claims.filter((claim) => claim.hasCorrection);
  if (correction.length === 1) {
    return {
      claim: correction[0],
      explanation:
        "Selected the explicitly identified correction. The prior information remains preserved in the conflict record.",
    };
  }

  return {
    claim: null,
    explanation:
      "Evidence is insufficient to choose safely. Authority, supporting evidence, confidence, and timestamps were retained; recency alone is not decisive.",
  };
}

function conflictSignature(conflict) {
  return claimKey(conflict);
}

async function detectAndResolveConflicts(facts, filePath = CONFLICTS_FILE) {
  if (!Array.isArray(facts)) {
    throw new TypeError("Conflict detection expects an array of facts.");
  }

  const groups = new Map();
  for (const fact of facts) {
    if (fact.value === null || fact.value === undefined) continue;
    if (!fact.location && !fact.resourceName) continue;
    const key = claimKey(fact);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(fact);
  }

  const discovered = [];
  for (const group of groups.values()) {
    const valueGroups = new Map();
    for (const fact of group) {
      const key = valueKey(fact.value);
      if (!valueGroups.has(key)) valueGroups.set(key, []);
      valueGroups.get(key).push(fact);
    }
    if (valueGroups.size < 2) continue;

    const claims = [...valueGroups.values()].map(summarizeClaim);
    const resolution = chooseResolution(claims);
    const orderedFacts = group;
    const firstValue = orderedFacts[0].value;
    const competingClaim =
      claims.find((claim) => valueKey(claim.value) !== valueKey(firstValue)) ||
      claims[1];
    const firstClaim =
      claims.find((claim) => valueKey(claim.value) === valueKey(firstValue)) ||
      claims[0];

    discovered.push({
      category: group[0].category,
      resourceType: group[0].resourceType || group[0].category,
      location: group[0].location || null,
      resourceName: group[0].resourceName || null,
      unit: group[0].unit || null,
      recordType: group[0].recordType || "context",
      firstReportedValue: firstValue,
      conflictingValue: competingClaim.value,
      firstSources: firstClaim.references,
      conflictingSources: competingClaim.references,
      firstSource: firstClaim.sources[0] || null,
      conflictingSource: competingClaim.sources[0] || null,
      firstTimestamp: firstClaim.timestamps[0] || null,
      conflictingTimestamp: competingClaim.timestamps[0] || null,
      firstAuthority:
        [...firstClaim.references].sort(
          (a, b) => authorityScore(b.sourceAuthority) - authorityScore(a.sourceAuthority),
        )[0]?.sourceAuthority || "unknown",
      conflictingAuthority:
        [...competingClaim.references].sort(
          (a, b) => authorityScore(b.sourceAuthority) - authorityScore(a.sourceAuthority),
        )[0]?.sourceAuthority || "unknown",
      firstConfidence: firstClaim.confidence,
      conflictingConfidence: competingClaim.confidence,
      claims: claims.map((claim) => ({
        value: claim.value,
        sources: claim.references,
        independentSourceCount: claim.independentSourceCount,
        authorityScore: claim.authority,
        confidence: claim.confidence,
        timestamps: claim.timestamps,
        latestTimestamp: claim.latestTimestamp,
        evidence: claim.evidence,
      })),
      selectedValue: resolution.claim ? resolution.claim.value : null,
      rejectedValue: resolution.claim
        ? claims.find((claim) => claim !== resolution.claim)?.value ?? null
        : null,
      resolutionExplanation: resolution.explanation,
      status: resolution.claim ? "resolved" : "unresolved",
      updatedAt: new Date().toISOString(),
    });
  }

  let savedConflicts = [];
  await updateJSON(filePath, [], (existing) => {
    if (!Array.isArray(existing)) {
      throw new Error("Conflict storage must contain a JSON array.");
    }

    const previousBySignature = new Map(
      existing.map((conflict) => [conflictSignature(conflict), conflict]),
    );
    const bySignature = new Map();
    for (const conflict of discovered) {
      const signature = conflictSignature(conflict);
      const previous = previousBySignature.get(signature);
      const record = {
        ...previous,
        ...conflict,
        id: previous?.id || `conflict-${crypto.randomUUID()}`,
        createdAt: previous?.createdAt || new Date().toISOString(),
      };
      bySignature.set(signature, record);
    }
    savedConflicts = [...bySignature.values()];
    return savedConflicts;
  });
  return savedConflicts;
}

async function getConflicts(filePath = CONFLICTS_FILE) {
  const conflicts = await readJSON(filePath, []);
  if (!Array.isArray(conflicts)) {
    throw new Error("Conflict storage must contain a JSON array.");
  }
  return conflicts;
}

module.exports = {
  CONFLICTS_FILE,
  authorityScore,
  claimKey,
  detectAndResolveConflicts,
  getConflicts,
  valueKey,
};
