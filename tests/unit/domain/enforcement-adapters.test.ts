
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  ContentSource,
  RuleMode,
} from "../../../src/domain/models";

import type {
  ValidationResult,
} from "../../../src/domain/validation";

import {
  createIntegrityViolations,
  evaluateContentPermission,
} from "../../../src/domain/rules/enforcement-adapters";

import {
  evaluateRuleEnforcement,
} from "../../../src/domain/rules/rule-enforcement";

// ==================================================
// FIXTURES
// ==================================================

const MODES: RuleMode[] = [
  "strict",
  "assisted",
  "sandbox",
];

function validation(): ValidationResult {
  return {
    valid: false,

    errorCount: 1,

    warningCount: 1,

    issues: [
      {
        code: "UNKNOWN_COMBATANT",
        severity: "error",
        path: "combatants[0]",
        message: "Combatant does not exist.",
      },
      {
        code: "TEST_WARNING",
        severity: "warning",
        path: "battlefield",
        message: "Synthetic warning.",
      },
    ],
  };
}

function source(
  origin: ContentSource["origin"],
): ContentSource {
  return {
    origin,
    packId: "test-pack",
  };
}

// ==================================================
// VALIDATION ADAPTER — 7 TESTS
// ==================================================

describe("Structural validation adapter", () => {
  it("converts validation errors into integrity violations", () => {
    const result =
      createIntegrityViolations(
        validation(),
      );

    expect(result[0]).toMatchObject({
      category: "integrity",
      overrideable: false,
      code: "UNKNOWN_COMBATANT",
      path: "combatants[0]",
    });
  });

  it("converts warnings into advisories", () => {
    const result =
      createIntegrityViolations(
        validation(),
      );

    expect(result[1]?.category)
      .toBe("advisory");
  });

  it("preserves validation messages", () => {
    const result =
      createIntegrityViolations(
        validation(),
      );

    expect(result[0]?.message)
      .toBe("Combatant does not exist.");
  });

  it("generates distinct violation IDs", () => {
    const result =
      createIntegrityViolations(
        validation(),
      );

    expect(
      new Set(
        result.map((issue) => issue.id),
      ).size,
    ).toBe(result.length);
  });

  it.each(MODES)(
    "preserves integrity blocking in %s mode",
    (mode) => {
      const result =
        evaluateRuleEnforcement(
          {
            mode,
            actionId: "test-action",
            stateRevision: 0,
          },
          createIntegrityViolations(
            validation(),
          ),
        );

      expect(result.allowed).toBe(false);
      expect(result.warnings).toHaveLength(1);
    },
  );
});

// ==================================================
// CONTENT PERMISSIONS — 6 TESTS
// ==================================================

describe("Content permissions", () => {
  const cases: [
    ContentSource["origin"],
    boolean,
    number,
  ][] = [
    ["official", false, 0],
    ["official", true, 0],
    ["custom", false, 0],
    ["custom", true, 0],
    ["homebrew", false, 1],
    ["homebrew", true, 0],
  ];

  it.each(cases)(
    "evaluates %s with homebrew enabled=%s",
    (origin, allowHomebrew, count) => {
      expect(
        evaluateContentPermission(
          { allowHomebrew },
          source(origin),
          "test-content",
        ),
      ).toHaveLength(count);
    },
  );
});

// ==================================================
// CONFIGURATION INTEGRATION — 5 TESTS
// ==================================================

describe("Configuration enforcement", () => {
  it.each(MODES)(
    "blocks disabled homebrew in %s mode",
    (mode) => {
      const issues =
        evaluateContentPermission(
          { allowHomebrew: false },
          source("homebrew"),
          "custom-ability",
        );

      const result =
        evaluateRuleEnforcement(
          {
            mode,
            actionId: "test-action",
            stateRevision: 0,
          },
          issues,
        );

      expect(result.allowed).toBe(false);

      expect(
        result.blockingViolations[0]?.code,
      ).toBe("HOMEBREW_DISABLED");
    },
  );

  it("does not classify custom content as homebrew automatically", () => {
    const result =
      evaluateContentPermission(
        { allowHomebrew: false },
        source("custom"),
        "custom-npc",
      );

    expect(result).toEqual([]);
  });

  it("rejects empty content IDs", () => {
    expect(() =>
      evaluateContentPermission(
        { allowHomebrew: true },
        source("official"),
        " ",
      ),
    ).toThrow("Content ID");
  });
});
