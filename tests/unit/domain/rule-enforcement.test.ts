
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  RuleMode,
} from "../../../src/domain/models";

import type {
  RuleViolation,
  RuleEnforcementContext,
  RuleEnforcementStatus,
  RuleOverrideRequest,
} from "../../../src/domain/rules/enforcement-types";

import {
  evaluateRuleEnforcement,
  authorizeRuleOverride,
  isHardRuleViolation,
  isOverrideableViolation,
} from "../../../src/domain/rules/rule-enforcement";

// ==================================================
// FIXTURES
// ==================================================

const MODES: RuleMode[] = [
  "strict",
  "assisted",
  "sandbox",
];

function context(
  mode: RuleMode = "assisted",
): RuleEnforcementContext {
  return {
    mode,
    actionId: "test-action",
    stateRevision: 5,
  };
}

function violation(
  id = "test-violation",
  category:
    RuleViolation["category"] = "gameplay",
  overrideable = true,
): RuleViolation {
  return {
    id,
    code: "TEST_VIOLATION",
    category,
    overrideable,
    message: "Synthetic test violation.",
  };
}

function request(
  overrides:
    Partial<RuleOverrideRequest> = {},
): RuleOverrideRequest {
  return {
    actionId: "test-action",
    stateRevision: 5,
    violationIds: ["test-violation"],
    reason: "Approved GM exception.",
    ...overrides,
  };
}

// ==================================================
// CLASSIFICATION — 8 TESTS
// ==================================================

describe("Rule violation classification", () => {
  const cases: [
    RuleViolation["category"],
    boolean,
    boolean,
    boolean,
  ][] = [
    ["advisory", false, false, false],
    ["advisory", true, false, false],
    ["gameplay", true, false, true],
    ["gameplay", false, true, false],
    ["integrity", true, true, false],
    ["integrity", false, true, false],
    ["configuration", true, true, false],
    ["configuration", false, true, false],
  ];

  it.each(cases)(
    "classifies %s with overrideable=%s",
    (
      category,
      overrideable,
      hard,
      eligible,
    ) => {
      const issue = violation(
        "test",
        category,
        overrideable,
      );

      expect(
        isHardRuleViolation(issue),
      ).toBe(hard);

      expect(
        isOverrideableViolation(issue),
      ).toBe(eligible);
    },
  );
});

// ==================================================
// LEGAL ACTIONS — 6 TESTS
// ==================================================

describe("Legal actions and advisories", () => {
  it.each(MODES)(
    "allows legal actions in %s mode",
    (mode) => {
      const result =
        evaluateRuleEnforcement(
          context(mode),
          [],
        );

      expect(result.allowed).toBe(true);
      expect(result.status).toBe("allowed");
      expect(result.overrideRecord).toBeNull();
    },
  );

  it.each(MODES)(
    "allows advisory warnings in %s mode",
    (mode) => {
      const result =
        evaluateRuleEnforcement(
          context(mode),
          [
            violation(
              "warning",
              "advisory",
              false,
            ),
          ],
        );

      expect(result.allowed).toBe(true);
      expect(result.warnings).toHaveLength(1);
      expect(result.overrideRecord).toBeNull();
    },
  );
});

// ==================================================
// GAMEPLAY VIOLATIONS — 6 TESTS
// ==================================================

describe("Gameplay enforcement modes", () => {
  const cases: [
    RuleMode,
    RuleEnforcementStatus,
    boolean,
  ][] = [
    ["strict", "blocked", false],
    ["assisted", "requires-override", false],
    ["sandbox", "allowed", true],
  ];

  it.each(cases)(
    "enforces %s mode correctly",
    (mode, status, allowed) => {
      const result =
        evaluateRuleEnforcement(
          context(mode),
          [violation()],
        );

      expect(result.status).toBe(status);
      expect(result.allowed).toBe(allowed);
    },
  );

  it("records Sandbox exceptions", () => {
    const result =
      evaluateRuleEnforcement(
        context("sandbox"),
        [violation()],
      );

    expect(
      result.overrideRecord?.authorization,
    ).toBe("sandbox-policy");

    expect(
      result.overrideRecord?.violations,
    ).toHaveLength(1);
  });

  it("does not automatically approve Assisted exceptions", () => {
    const result =
      evaluateRuleEnforcement(
        context("assisted"),
        [violation()],
      );

    expect(result.overrideRecord).toBeNull();
    expect(result.overrideCandidates)
      .toHaveLength(1);
  });

  it("reports Strict gameplay blockers", () => {
    const result =
      evaluateRuleEnforcement(
        context("strict"),
        [violation()],
      );

    expect(result.blockingViolations)
      .toHaveLength(1);
  });
});

// ==================================================
// HARD BLOCKERS — 12 TESTS
// ==================================================

describe("Non-overrideable violations", () => {
  it.each(MODES)(
    "blocks integrity violations in %s mode",
    (mode) => {
      expect(
        evaluateRuleEnforcement(
          context(mode),
          [
            violation(
              "integrity",
              "integrity",
              true,
            ),
          ],
        ).allowed,
      ).toBe(false);
    },
  );

  it.each(MODES)(
    "blocks configuration violations in %s mode",
    (mode) => {
      expect(
        evaluateRuleEnforcement(
          context(mode),
          [
            violation(
              "configuration",
              "configuration",
              true,
            ),
          ],
        ).allowed,
      ).toBe(false);
    },
  );

  it.each(MODES)(
    "blocks protected gameplay violations in %s mode",
    (mode) => {
      expect(
        evaluateRuleEnforcement(
          context(mode),
          [
            violation(
              "protected",
              "gameplay",
              false,
            ),
          ],
        ).allowed,
      ).toBe(false);
    },
  );

  it.each(MODES)(
    "prioritizes hard blockers in %s mode",
    (mode) => {
      const result =
        evaluateRuleEnforcement(
          context(mode),
          [
            violation("gameplay"),
            violation(
              "integrity",
              "integrity",
              false,
            ),
          ],
        );

      expect(result.status).toBe("blocked");
      expect(result.overrideRecord).toBeNull();
    },
  );
});

// ==================================================
// EXPLICIT OVERRIDES — 15 TESTS
// ==================================================

describe("Explicit override authorization", () => {
  it("authorizes an Assisted override", () => {
    const result = authorizeRuleOverride(
      context(),
      [violation()],
      request(),
    );

    if (!result.success) {
      throw new Error("Expected approval.");
    }

    expect(result.decision.allowed)
      .toBe(true);

    expect(
      result.decision.overrideRecord
        ?.authorization,
    ).toBe("explicit-override");
  });

  it("supports explicit Sandbox overrides", () => {
    const result = authorizeRuleOverride(
      context("sandbox"),
      [violation()],
      request(),
    );

    expect(result.success).toBe(true);
  });

  it("rejects Strict overrides", () => {
    expect(
      authorizeRuleOverride(
        context("strict"),
        [violation()],
        request(),
      ),
    ).toMatchObject({
      success: false,
      reason: "strict-mode",
    });
  });

  it("rejects another action's override", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [violation()],
        request({
          actionId: "another-action",
        }),
      ),
    ).toMatchObject({
      success: false,
      reason: "action-mismatch",
    });
  });

  it("rejects stale revisions", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [violation()],
        request({
          stateRevision: 4,
        }),
      ),
    ).toMatchObject({
      success: false,
      reason: "stale-revision",
    });
  });

  it("rejects future revisions", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [violation()],
        request({
          stateRevision: 6,
        }),
      ),
    ).toMatchObject({
      success: false,
      reason: "stale-revision",
    });
  });

  it("rejects hard blockers", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [
          violation(
            "test-violation",
            "integrity",
            true,
          ),
        ],
        request(),
      ),
    ).toMatchObject({
      success: false,
      reason: "hard-block",
    });
  });

  it("rejects unnecessary overrides", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [],
        request(),
      ),
    ).toMatchObject({
      success: false,
      reason: "override-not-required",
    });
  });

  it("requires a meaningful reason", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [violation()],
        request({
          reason: "   ",
        }),
      ),
    ).toMatchObject({
      success: false,
      reason: "missing-reason",
    });
  });

  it("rejects empty violation selections", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [violation()],
        request({
          violationIds: [],
        }),
      ),
    ).toMatchObject({
      success: false,
      reason: "invalid-violation-selection",
    });
  });

  it("rejects partial acknowledgement", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [
          violation(),
          violation("second"),
        ],
        request(),
      ),
    ).toMatchObject({
      success: false,
      reason: "invalid-violation-selection",
    });
  });

  it("rejects unknown violation IDs", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [violation()],
        request({
          violationIds: ["unknown"],
        }),
      ),
    ).toMatchObject({
      success: false,
      reason: "invalid-violation-selection",
    });
  });

  it("rejects duplicate acknowledgement IDs", () => {
    expect(
      authorizeRuleOverride(
        context(),
        [violation()],
        request({
          violationIds: [
            "test-violation",
            "test-violation",
          ],
        }),
      ),
    ).toMatchObject({
      success: false,
      reason: "invalid-violation-selection",
    });
  });

  it("accepts all applicable violations", () => {
    const result = authorizeRuleOverride(
      context(),
      [
        violation(),
        violation("second"),
      ],
      request({
        violationIds: [
          "second",
          "test-violation",
        ],
      }),
    );

    if (!result.success) {
      throw new Error("Expected approval.");
    }

    expect(
      result.decision.overrideRecord
        ?.violations,
    ).toHaveLength(2);
  });

  it("trims and preserves the override reason", () => {
    const result = authorizeRuleOverride(
      context(),
      [violation()],
      request({
        reason: "  Narrative exception.  ",
      }),
    );

    if (!result.success) {
      throw new Error("Expected approval.");
    }

    expect(
      result.decision.overrideRecord?.reason,
    ).toBe("Narrative exception.");
  });
});

// ==================================================
// INPUT VALIDATION — 10 TESTS
// ==================================================

describe("Enforcement input validation", () => {
  it.each([-1, 1.5, NaN, Infinity])(
    "rejects invalid revision %s",
    (stateRevision) => {
      expect(() =>
        evaluateRuleEnforcement(
          {
            ...context(),
            stateRevision,
          },
          [],
        ),
      ).toThrow(RangeError);
    },
  );

  it("rejects empty action IDs", () => {
    expect(() =>
      evaluateRuleEnforcement(
        {
          ...context(),
          actionId: " ",
        },
        [],
      ),
    ).toThrow("Action ID");
  });

  it("rejects unknown modes", () => {
    expect(() =>
      evaluateRuleEnforcement(
        {
          ...context(),
          mode: "unknown" as RuleMode,
        },
        [],
      ),
    ).toThrow("Unknown rule enforcement mode");
  });

  it("rejects duplicate violation IDs", () => {
    expect(() =>
      evaluateRuleEnforcement(
        context(),
        [
          violation(),
          violation(),
        ],
      ),
    ).toThrow("Duplicate violation ID");
  });

  it("rejects empty violation IDs", () => {
    expect(() =>
      evaluateRuleEnforcement(
        context(),
        [violation(" ")],
      ),
    ).toThrow("Violation ID");
  });

  it("rejects empty violation codes", () => {
    expect(() =>
      evaluateRuleEnforcement(
        context(),
        [
          {
            ...violation(),
            code: "",
          },
        ],
      ),
    ).toThrow("Violation code");
  });

  it("rejects empty violation messages", () => {
    expect(() =>
      evaluateRuleEnforcement(
        context(),
        [
          {
            ...violation(),
            message: "",
          },
        ],
      ),
    ).toThrow("Violation message");
  });
});

// ==================================================
// AUDIT AND IMMUTABILITY — 5 TESTS
// ==================================================

describe("Enforcement audit records", () => {
  it("preserves action and revision identifiers", () => {
    const result =
      evaluateRuleEnforcement(
        context("sandbox"),
        [violation()],
      );

    expect(result.overrideRecord)
      .toMatchObject({
        actionId: "test-action",
        stateRevision: 5,
        mode: "sandbox",
      });
  });

  it("preserves official rule references", () => {
    const issue: RuleViolation = {
      ...violation(),
      ruleReference: {
        book: "Cyberpunk RED Core Rulebook",
        pages: [169],
      },
    };

    const result =
      evaluateRuleEnforcement(
        context("sandbox"),
        [issue],
      );

    expect(
      result.overrideRecord
        ?.violations[0]?.ruleReference,
    ).toEqual(issue.ruleReference);
  });

  it("does not mutate input violations", () => {
    const issues = [violation()];
    const original = structuredClone(issues);

    evaluateRuleEnforcement(
      context("sandbox"),
      issues,
    );

    expect(issues).toEqual(original);
  });

  it("isolates returned records from input objects", () => {
    const issue = violation();

    const result =
      evaluateRuleEnforcement(
        context("sandbox"),
        [issue],
      );

    issue.message = "Changed externally.";

    expect(
      result.overrideRecord
        ?.violations[0]?.message,
    ).toBe("Synthetic test violation.");
  });

  it("does not mutate override requests", () => {
    const approval = request();

    const original =
      structuredClone(approval);

    authorizeRuleOverride(
      context(),
      [violation()],
      approval,
    );

    expect(approval).toEqual(original);
  });
});
