
import { describe, expect, it } from "vitest";

import type {
  SkillDefinition,
  StatState,
  SkillBlock,
} from "../../../src/domain/models";

import {
  CORE_DIFFICULTY_VALUES,
  getDifficultyValue,
  getDifficultyDefinition,
  listDifficultyDefinitions,
  DIFFICULTY_VALUE_RULE_REFERENCE,
  type DifficultyRating,
} from "../../../src/domain/rules/difficulty-values";

import {
  calculateCheckTotal,
  resolveDifficultyCheck,
  resolveOpposedCheck,
  createSkillCheckInput,
  resolveSkillDifficultyCheck,
  resolveOpposedSkillCheck,
  CHECK_RESOLUTION_RULE_REFERENCE,
  type CheckTotalInput,
} from "../../../src/domain/rules/check-resolution";

import {
  resolveSkillBase,
} from "../../../src/domain/rules/skill-base";

import {
  resolveCheckModifiers,
} from "../../../src/domain/rules/check-modifiers";

import {
  createSituationalModifier,
} from "../../../src/domain/rules/situational-modifiers";

// ==================================================
// FIXTURES
// ==================================================

function check(
  base = 14,
  diceContribution = 6,
  modifierTotal = 0,
): CheckTotalInput {
  return {
    base,
    diceContribution,
    modifierTotal,
  };
}

function createStats(): StatState {
  return {
    base: {
      INT: 6,
      REF: 8,
      DEX: 7,
      TECH: 5,
      COOL: 6,
      WILL: 6,
      LUCK: 3,
      MOVE: 7,
      BODY: 5,
      EMP: 6,
    },
    modifiers: [],
  };
}

const HANDGUN: SkillDefinition = {
  id: "handgun",
  name: "Handgun",
  category: "ranged-weapon",
  stat: "REF",
  costMultiplier: 1,
  requiresSpecialization: false,
  source: {
    origin: "official",
    packId: "test-core",
  },
};

const SKILLS: SkillBlock = [
  {
    skillId: "handgun",
    mode: "level",
    level: 6,
  },
];

function createResolvedInput(
  diceContribution = 6,
) {
  return {
    skillBase: resolveSkillBase(
      HANDGUN,
      createStats(),
      SKILLS,
    ),

    modifiers: resolveCheckModifiers(
      {
        kind: "ranged-attack",
        isAction: true,
      },
      [
        createSituationalModifier(
          "extreme-stress",
        ),
      ],
    ),

    diceContribution,
  };
}

// ==================================================
// OFFICIAL DIFFICULTY VALUES — 11 TESTS
// ==================================================

describe("Official Difficulty Values", () => {
  const cases: [DifficultyRating, number][] = [
    ["simple", 9],
    ["everyday", 13],
    ["difficult", 15],
    ["professional", 17],
    ["heroic", 21],
    ["incredible", 24],
    ["legendary", 29],
  ];

  it.each(cases)(
    "assigns %s DV%i",
    (rating, dv) => {
      expect(
        getDifficultyValue(rating),
      ).toBe(dv);
    },
  );

  it("registers seven official ratings", () => {
    expect(
      Object.keys(CORE_DIFFICULTY_VALUES),
    ).toHaveLength(7);
  });

  it("returns a difficulty definition", () => {
    expect(
      getDifficultyDefinition("professional"),
    ).toEqual({
      rating: "professional",
      name: "Professional",
      dv: 17,
      minimumSuccessfulTotal: 18,
    });
  });

  it("lists difficulties in ascending order", () => {
    expect(
      listDifficultyDefinitions()
        .map((definition) => definition.dv),
    ).toEqual([9, 13, 15, 17, 21, 24, 29]);
  });

  it("references printed page 129", () => {
    expect(
      DIFFICULTY_VALUE_RULE_REFERENCE.pages,
    ).toEqual([129]);
  });
});

// ==================================================
// CHECK TOTAL CALCULATIONS — 8 TESTS
// ==================================================

describe("Check total calculations", () => {
  it("adds base and dice", () => {
    expect(
      calculateCheckTotal(check()).total,
    ).toBe(20);
  });

  it("applies positive modifiers", () => {
    expect(
      calculateCheckTotal(
        check(14, 6, 2),
      ).total,
    ).toBe(22);
  });

  it("applies negative modifiers", () => {
    expect(
      calculateCheckTotal(
        check(14, 6, -2),
      ).total,
    ).toBe(18);
  });

  it("preserves the calculation breakdown", () => {
    expect(
      calculateCheckTotal(
        check(14, 6, -2),
      ),
    ).toEqual({
      base: 14,
      modifierTotal: -2,
      adjustedBase: 12,
      diceContribution: 6,
      luckBonus: 0,
      total: 18,
    });
  });

  it("accepts zero base", () => {
    expect(
      calculateCheckTotal(
        check(0, 6),
      ).total,
    ).toBe(6);
  });

  it("preserves negative bases", () => {
    expect(
      calculateCheckTotal(
        check(-3, 6),
      ).total,
    ).toBe(3);
  });

  it("preserves negative totals", () => {
    expect(
      calculateCheckTotal(
        check(2, -9, -4),
      ).total,
    ).toBe(-11);
  });

  it("does not mutate the input", () => {
    const input = check(14, 6, -2);

    const original = structuredClone(input);

    calculateCheckTotal(input);

    expect(input).toEqual(original);
  });
});

// ==================================================
// FIXED DV CHECKS — 10 TESTS
// ==================================================

describe("Fixed Difficulty Value checks", () => {
  it("succeeds when the total exceeds the DV", () => {
    expect(
      resolveDifficultyCheck(
        check(14, 6),
        15,
      ).success,
    ).toBe(true);
  });

  it("fails when the total is below the DV", () => {
    expect(
      resolveDifficultyCheck(
        check(8, 6),
        15,
      ).success,
    ).toBe(false);
  });

  it("fails when the total equals the DV", () => {
    const result = resolveDifficultyCheck(
      check(9, 6),
      15,
    );

    expect(result.success).toBe(false);
    expect(result.tied).toBe(true);
    expect(result.margin).toBe(0);
  });

  it("succeeds by a single point", () => {
    const result = resolveDifficultyCheck(
      check(10, 6),
      15,
    );

    expect(result.success).toBe(true);
    expect(result.margin).toBe(1);
  });

  it("records positive margins", () => {
    expect(
      resolveDifficultyCheck(
        check(14, 6),
        15,
      ).margin,
    ).toBe(5);
  });

  it("records negative margins", () => {
    expect(
      resolveDifficultyCheck(
        check(8, 6),
        17,
      ).margin,
    ).toBe(-3);
  });

  it("accepts specialized nonstandard DVs", () => {
    expect(
      resolveDifficultyCheck(
        check(14, 6),
        20,
      ).success,
    ).toBe(false);
  });

  it("accepts DV zero", () => {
    expect(
      resolveDifficultyCheck(
        check(0, 2),
        0,
      ).success,
    ).toBe(true);
  });

  it("supports negative numerical targets", () => {
    expect(
      resolveDifficultyCheck(
        check(0, -3),
        -4,
      ).success,
    ).toBe(true);
  });

  it("returns a discriminated result", () => {
    const result = resolveDifficultyCheck(
      check(),
      15,
    );

    expect(result.kind).toBe("difficulty");
    expect(result.outcome).toBe("success");
    expect(result.dv).toBe(15);
  });
});

// ==================================================
// OPPOSED CHECKS — 10 TESTS
// ==================================================

describe("Opposed Skill Checks", () => {
  it("awards victory to the higher attacker total", () => {
    const result = resolveOpposedCheck(
      check(14, 6),
      check(12, 6),
    );

    expect(result.winner).toBe("attacker");
    expect(result.success).toBe(true);
  });

  it("awards victory to the higher defender total", () => {
    const result = resolveOpposedCheck(
      check(12, 6),
      check(14, 6),
    );

    expect(result.winner).toBe("defender");
    expect(result.success).toBe(false);
  });

  it("awards tied checks to the defender", () => {
    const result = resolveOpposedCheck(
      check(14, 6),
      check(12, 8),
    );

    expect(result.winner).toBe("defender");
    expect(result.tied).toBe(true);
    expect(result.margin).toBe(0);
  });

  it("uses the defender total as the DV", () => {
    const result = resolveOpposedCheck(
      check(14, 6),
      check(12, 6, -2),
    );

    expect(result.dv).toBe(16);
  });

  it("calculates attacker modifiers independently", () => {
    const result = resolveOpposedCheck(
      check(14, 6, -2),
      check(12, 6),
    );

    expect(result.attacker.total).toBe(18);
    expect(result.defender.total).toBe(18);
    expect(result.winner).toBe("defender");
  });

  it("calculates defender modifiers independently", () => {
    const result = resolveOpposedCheck(
      check(14, 6),
      check(12, 6, 3),
    );

    expect(result.attacker.total).toBe(20);
    expect(result.defender.total).toBe(21);
    expect(result.winner).toBe("defender");
  });

  it("records positive attacker margins", () => {
    expect(
      resolveOpposedCheck(
        check(14, 6),
        check(10, 6),
      ).margin,
    ).toBe(4);
  });

  it("records negative attacker margins", () => {
    expect(
      resolveOpposedCheck(
        check(10, 6),
        check(14, 6),
      ).margin,
    ).toBe(-4);
  });

  it("supports negative defender totals", () => {
    const result = resolveOpposedCheck(
      check(0, -3),
      check(0, -5),
    );

    expect(result.dv).toBe(-5);
    expect(result.margin).toBe(2);
    expect(result.winner).toBe("attacker");
  });

  it("preserves both calculation breakdowns", () => {
    const result = resolveOpposedCheck(
      check(14, 6, -2),
      check(12, 5, 1),
    );

    expect(result.kind).toBe("opposed");
    expect(result.attacker.adjustedBase).toBe(12);
    expect(result.defender.adjustedBase).toBe(13);
    expect(result.outcome).toBe("failure");
  });
});

// ==================================================
// CRITICAL ROLL INTEGRATION — 8 TESTS
// ==================================================

describe("Resolved critical dice contributions", () => {
  it("accepts the lowest Critical Failure contribution", () => {
    expect(
      calculateCheckTotal(
        check(14, -9),
      ).total,
    ).toBe(5);
  });

  it("accepts zero Critical Failure contribution", () => {
    expect(
      calculateCheckTotal(
        check(14, 0),
      ).total,
    ).toBe(14);
  });

  it("accepts the lowest Critical Success contribution", () => {
    expect(
      calculateCheckTotal(
        check(14, 11),
      ).total,
    ).toBe(25);
  });

  it("accepts the highest Critical Success contribution", () => {
    expect(
      calculateCheckTotal(
        check(14, 20),
      ).total,
    ).toBe(34);
  });

  it("allows success despite Critical Failure", () => {
    expect(
      resolveDifficultyCheck(
        check(18, -2),
        15,
      ).success,
    ).toBe(true);
  });

  it("allows failure despite Critical Success", () => {
    expect(
      resolveDifficultyCheck(
        check(4, 11),
        21,
      ).success,
    ).toBe(false);
  });

  it("supports Critical Success on both sides", () => {
    expect(
      resolveOpposedCheck(
        check(14, 15),
        check(12, 18),
      ).winner,
    ).toBe("defender");
  });

  it("supports Critical Failure on both sides", () => {
    expect(
      resolveOpposedCheck(
        check(14, -3),
        check(12, -1),
      ).winner,
    ).toBe("defender");
  });
});

// ==================================================
// INPUT VALIDATION — 17 TESTS
// ==================================================

describe("Check resolution validation", () => {
  it.each([
    NaN,
    Infinity,
    1.5,
  ])("rejects invalid check base %s", (value) => {
    expect(() =>
      calculateCheckTotal(
        check(value),
      ),
    ).toThrow(RangeError);
  });

  it.each([
    NaN,
    Infinity,
    1.5,
  ])("rejects invalid modifiers %s", (value) => {
    expect(() =>
      calculateCheckTotal(
        check(14, 6, value),
      ),
    ).toThrow(RangeError);
  });

  it.each([
    -10,
    1,
    10,
    21,
    NaN,
    2.5,
  ])("rejects invalid dice contribution %s", (value) => {
    expect(() =>
      calculateCheckTotal(
        check(14, value),
      ),
    ).toThrow(RangeError);
  });

  it.each([
    NaN,
    Infinity,
    15.5,
  ])("rejects invalid DV %s", (value) => {
    expect(() =>
      resolveDifficultyCheck(
        check(),
        value,
      ),
    ).toThrow(RangeError);
  });

  it("rejects unsafe adjusted bases", () => {
    expect(() =>
      calculateCheckTotal(
        check(
          Number.MAX_SAFE_INTEGER,
          2,
          1,
        ),
      ),
    ).toThrow(RangeError);
  });

  it("rejects unsafe final totals", () => {
    expect(() =>
      calculateCheckTotal(
        check(
          Number.MAX_SAFE_INTEGER,
          2,
        ),
      ),
    ).toThrow(RangeError);
  });
});

// ==================================================
// RULES ENGINE INTEGRATION — 8 TESTS
// ==================================================

describe("Skill Check engine integration", () => {
  it("combines resolved Skill Base and modifiers", () => {
    expect(
      createSkillCheckInput(
        createResolvedInput(),
      ),
    ).toEqual({
      base: 14,
      modifierTotal: -2,
      diceContribution: 6,
    });
  });

  it("resolves a complete Skill Check against a DV", () => {
    const result = resolveSkillDifficultyCheck(
      createResolvedInput(),
      15,
    );

    expect(result.check.total).toBe(18);
    expect(result.success).toBe(true);
    expect(result.margin).toBe(3);
  });

  it("fails a complete check on a tied DV", () => {
    expect(
      resolveSkillDifficultyCheck(
        createResolvedInput(),
        18,
      ).success,
    ).toBe(false);
  });

  it("resolves two complete opposed Skill Checks", () => {
    const result = resolveOpposedSkillCheck(
      createResolvedInput(8),
      createResolvedInput(6),
    );

    expect(result.attacker.total).toBe(20);
    expect(result.defender.total).toBe(18);
    expect(result.winner).toBe("attacker");
  });

  it("preserves defender advantage in integrated checks", () => {
    expect(
      resolveOpposedSkillCheck(
        createResolvedInput(),
        createResolvedInput(),
      ).winner,
    ).toBe("defender");
  });

  it("does not apply Skill Base modifiers twice", () => {
    const input = createResolvedInput();

    input.skillBase = resolveSkillBase(
      HANDGUN,
      createStats(),
      SKILLS,
      {
        skillModifiers: [
          {
            id: "skill-bonus",
            skillId: "handgun",
            value: 2,
            source: "test",
          },
        ],
      },
    );

    const result = resolveSkillDifficultyCheck(
      input,
      15,
    );

    expect(result.check.base).toBe(16);
    expect(result.check.modifierTotal).toBe(-2);
    expect(result.check.total).toBe(20);
  });

  it("does not mutate resolved input objects", () => {
    const input = createResolvedInput();

    const original = structuredClone(input);

    resolveSkillDifficultyCheck(input, 15);

    expect(input).toEqual(original);
  });

  it("references the official Skill Check rules", () => {
    expect(
      CHECK_RESOLUTION_RULE_REFERENCE.pages,
    ).toEqual([128, 129, 130]);
  });
});
