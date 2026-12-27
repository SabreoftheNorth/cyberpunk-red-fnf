
import type {
  RuleViolation,
  RuleEnforcementContext,
  RuleEnforcementDecision,
  RuleOverrideRequest,
  RuleOverrideRecord,
  RuleOverrideResult,
  RuleOverrideFailure,
  RuleOverrideFailureReason,
} from "./enforcement-types";

// ==================================================
// VALIDATION
// ==================================================

function validateContext(
  context: RuleEnforcementContext,
): void {
  if (!context.actionId.trim()) {
    throw new Error(
      "Action ID cannot be empty.",
    );
  }

  if (
    !Number.isSafeInteger(
      context.stateRevision,
    ) ||
    context.stateRevision < 0
  ) {
    throw new RangeError(
      "Invalid encounter state revision.",
    );
  }

  if (
    context.mode !== "strict" &&
    context.mode !== "assisted" &&
    context.mode !== "sandbox"
  ) {
    throw new Error(
      "Unknown rule enforcement mode.",
    );
  }
}

function validateViolations(
  violations: readonly RuleViolation[],
): void {
  const ids = new Set<string>();

  for (const violation of violations) {
    if (!violation.id.trim()) {
      throw new Error(
        "Violation ID cannot be empty.",
      );
    }

    if (!violation.code.trim()) {
      throw new Error(
        "Violation code cannot be empty.",
      );
    }

    if (!violation.message.trim()) {
      throw new Error(
        "Violation message cannot be empty.",
      );
    }

    if (ids.has(violation.id)) {
      throw new Error(
        `Duplicate violation ID: ${violation.id}`,
      );
    }

    ids.add(violation.id);

    if (
      violation.category !== "advisory" &&
      violation.category !== "gameplay" &&
      violation.category !== "integrity" &&
      violation.category !== "configuration"
    ) {
      throw new Error(
        "Unknown violation category.",
      );
    }

    if (
      typeof violation.overrideable !==
      "boolean"
    ) {
      throw new Error(
        "Invalid overrideable flag.",
      );
    }
  }
}

// ==================================================
// CLASSIFICATION
// ==================================================

export function isHardRuleViolation(
  violation: RuleViolation,
): boolean {
  if (
    violation.category === "advisory"
  ) {
    return false;
  }

  return (
    violation.category === "integrity" ||
    violation.category === "configuration" ||
    !violation.overrideable
  );
}

export function isOverrideableViolation(
  violation: RuleViolation,
): boolean {
  return (
    violation.category === "gameplay" &&
    violation.overrideable
  );
}

// ==================================================
// ENFORCEMENT
// ==================================================

export function evaluateRuleEnforcement(
  context: RuleEnforcementContext,
  violations: readonly RuleViolation[],
): RuleEnforcementDecision {
  validateContext(context);
  validateViolations(violations);

  const copiedViolations =
    structuredClone([...violations]);

  const warnings =
    copiedViolations.filter(
      (violation) =>
        violation.category === "advisory",
    );

  const hardViolations =
    copiedViolations.filter(
      isHardRuleViolation,
    );

  const overrideCandidates =
    copiedViolations.filter(
      isOverrideableViolation,
    );

  const decision: RuleEnforcementDecision = {
    status: "allowed",

    allowed: true,

    mode: context.mode,

    actionId: context.actionId,

    stateRevision: context.stateRevision,

    violations: copiedViolations,

    warnings,

    blockingViolations: [],

    overrideCandidates,

    overrideRecord: null,
  };

  // Integrity and configuration violations
  // always take priority.

  if (hardViolations.length > 0) {
    return {
      ...decision,

      status: "blocked",

      allowed: false,

      blockingViolations:
        context.mode === "strict"
          ? [
              ...hardViolations,
              ...overrideCandidates,
            ]
          : hardViolations,
    };
  }

  // No gameplay violations.

  if (overrideCandidates.length === 0) {
    return decision;
  }

  // Strict mode prohibits rule exceptions.

  if (context.mode === "strict") {
    return {
      ...decision,

      status: "blocked",

      allowed: false,

      blockingViolations:
        overrideCandidates,
    };
  }

  // Assisted mode requires explicit approval.

  if (context.mode === "assisted") {
    return {
      ...decision,

      status: "requires-override",

      allowed: false,
    };
  }

  // Sandbox allows overrideable gameplay
  // violations but records every exception.

  const overrideRecord: RuleOverrideRecord = {
    actionId: context.actionId,

    stateRevision: context.stateRevision,

    mode: context.mode,

    authorization: "sandbox-policy",

    reason:
      "Gameplay exception permitted by Sandbox mode.",

    violations:
      structuredClone(overrideCandidates),
  };

  return {
    ...decision,

    overrideRecord,
  };
}

// ==================================================
// OVERRIDE AUTHORIZATION
// ==================================================

function overrideFailure(
  reason: RuleOverrideFailureReason,
  message: string,
): RuleOverrideFailure {
  return {
    success: false,
    reason,
    message,
  };
}

export function authorizeRuleOverride(
  context: RuleEnforcementContext,
  violations: readonly RuleViolation[],
  request: RuleOverrideRequest,
): RuleOverrideResult {
  // Reevaluate current violations instead of
  // trusting a previously generated decision.

  const decision = evaluateRuleEnforcement(
    context,
    violations,
  );

  if (context.mode === "strict") {
    return overrideFailure(
      "strict-mode",
      "Strict mode does not permit rule overrides.",
    );
  }

  if (
    request.actionId !== context.actionId
  ) {
    return overrideFailure(
      "action-mismatch",
      "The override belongs to another action.",
    );
  }

  if (
    request.stateRevision !==
    context.stateRevision
  ) {
    return overrideFailure(
      "stale-revision",
      "The encounter has changed since the override was requested.",
    );
  }

  if (decision.status === "blocked") {
    return overrideFailure(
      "hard-block",
      "The action contains non-overrideable violations.",
    );
  }

  if (
    decision.overrideCandidates.length === 0
  ) {
    return overrideFailure(
      "override-not-required",
      "The action does not require an override.",
    );
  }

  const reason = request.reason.trim();

  if (!reason) {
    return overrideFailure(
      "missing-reason",
      "An override reason is required.",
    );
  }

  const requestedIds = new Set(
    request.violationIds,
  );

  const requiredIds = new Set(
    decision.overrideCandidates.map(
      (violation) => violation.id,
    ),
  );

  const hasDuplicateIds =
    requestedIds.size !==
    request.violationIds.length;

  const exactSelection =
    requestedIds.size === requiredIds.size &&
    [...requiredIds].every(
      (id) => requestedIds.has(id),
    );

  if (
    hasDuplicateIds ||
    !exactSelection
  ) {
    return overrideFailure(
      "invalid-violation-selection",
      "The override must acknowledge every applicable gameplay violation.",
    );
  }

  const overrideRecord: RuleOverrideRecord = {
    actionId: context.actionId,

    stateRevision: context.stateRevision,

    mode: context.mode,

    authorization: "explicit-override",

    reason,

    violations: structuredClone(
      decision.overrideCandidates,
    ),
  };

  return {
    success: true,

    decision: {
      ...decision,

      status: "allowed",

      allowed: true,

      blockingViolations: [],

      overrideRecord,
    },
  };
}
