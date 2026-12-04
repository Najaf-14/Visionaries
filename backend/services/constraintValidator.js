const RESOURCE_FIELDS = ["shelter", "food", "medical", "transport", "volunteers"];

function isKnownNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validatePlan(plan) {
  const violations = [];
  const warnings = [];
  const days = Array.isArray(plan?.days) ? plan.days : [];

  if (plan?.sourceFactCount === 0) {
    warnings.push("No verified source facts were available to support this plan.");
  }

  if (days.length !== 5) {
    violations.push("A relief plan must contain exactly five day entries.");
  }

  for (const [dayIndex, day] of days.entries()) {
    for (const field of RESOURCE_FIELDS) {
      const allocations = day?.allocations?.[field];
      if (!Array.isArray(allocations)) {
        warnings.push(`Day ${dayIndex + 1}: ${field} allocations are missing or unknown.`);
        continue;
      }
      if (allocations.length === 0) {
        warnings.push(`Day ${dayIndex + 1}: no verified ${field} allocation records are available.`);
        continue;
      }

      for (const [allocationIndex, allocation] of allocations.entries()) {
        const label = allocation.location || allocation.resourceName || field;
        const context = `Day ${dayIndex + 1} ${field} allocation ${allocationIndex + 1} (${label})`;

        if (typeof allocation.unit !== "string" || !allocation.unit.trim()) {
          warnings.push(`${context}: resource unit is unknown.`);
        }

        for (const quantityField of ["required", "available", "allocated", "shortage"]) {
          const value = allocation[quantityField];
          if (value !== null && value !== undefined && !isKnownNumber(value)) {
            violations.push(`${context}: ${quantityField} must be a finite number or null.`);
          } else if (isKnownNumber(value) && value < 0) {
            violations.push(`${context}: ${quantityField} cannot be negative.`);
          }
        }

        if (!isKnownNumber(allocation.allocated)) {
          warnings.push(`${context}: allocation is unknown and cannot be validated.`);
        } else if (!isKnownNumber(allocation.available)) {
          warnings.push(`${context}: availability is unknown; capacity cannot be validated.`);
        } else if (allocation.allocated > allocation.available) {
          violations.push(`${context}: allocated amount exceeds available resources.`);
        }
      }
    }
  }

  const budget = plan?.budget;
  if (!budget || typeof budget !== "object") {
    warnings.push("Budget totals are unavailable.");
  } else {
    const totalAvailable = budget.totalAvailable;
    const totalAllocated = budget.totalAllocated;
    if (!isKnownNumber(totalAvailable)) {
      warnings.push("Available budget total is unknown.");
    }

    for (const [label, value] of [
      ["total available budget", totalAvailable],
      ["total allocated budget", totalAllocated],
    ]) {
      if (value !== null && value !== undefined && !isKnownNumber(value)) {
        violations.push(`${label} must be a finite number or null.`);
      } else if (isKnownNumber(value) && value < 0) {
        violations.push(`${label} cannot be negative.`);
      }
    }

    if (isKnownNumber(totalAllocated) && !isKnownNumber(totalAvailable)) {
      warnings.push("Available budget is unknown; budget allocations cannot be validated.");
    } else if (
      isKnownNumber(totalAllocated) &&
      isKnownNumber(totalAvailable) &&
      totalAllocated > totalAvailable
    ) {
      violations.push("Total budget allocations exceed the available budget.");
    }

    if (Array.isArray(budget.allocations)) {
      for (const allocation of budget.allocations) {
        if (!isKnownNumber(allocation.amount)) {
          warnings.push(`Budget allocation for ${allocation.category || "unknown category"} is unknown.`);
        } else if (allocation.amount < 0) {
          violations.push(`Budget allocation for ${allocation.category || "unknown category"} cannot be negative.`);
        }
      }
    }
  }

  return {
    valid: violations.length === 0 && warnings.length === 0,
    violations,
    warnings,
  };
}

module.exports = { validatePlan, validateReliefPlan: validatePlan };
