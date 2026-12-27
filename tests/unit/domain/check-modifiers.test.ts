
import { describe, expect, it } from "vitest";

import type {
  CheckModifier,
} from "../../../src/domain/models";

import {
  CORE_SITUATIONAL_MODIFIERS,
  createSituationalModifier,
  SITUATIONAL_MODIFIER_RULE_REFERENCE,
  type SituationalModifierId,
} from "../../../src/domain/rules/situational-modifiers";

import {
  matchesCheckScope,
  resolveComplementaryBonus,
  resolveExtraTimeBonus,
  resolveCheckModifiers,
  getCheckModifierTotal,
  CHECK_MODIFIER_RULE_REFERENCE,
  type CheckContext,
  type ComplementarySkillBonus,
} from "../../../src/domain/rules/check-modifiers";

// ==================================================
// FIXTURES
// ==================================================

const RANGED: CheckContext = {
  kind: "ranged-attack",
  isAction: true,
};

const MELEE: CheckContext = {
  kind: "melee-attack",
  isAction: true,
};

const SKILL: CheckContext = {
  kind: "skill-check",
  isAction: true,
};

const INITIATIVE: CheckContext = {
  kind: "initiative",
  isAction: false,
};

const DEATH_SAVE: CheckContext = {
  kind: "death-save",
  isAction: false,
};

function modifier(
  id: string,
  value: number,
  scope: CheckModifier["scope"] = "skill-check",
): CheckModifier {
  return {
    id,
    value,
    scope,
    source: "test",
  };
}

function bonus(
  id: string,
  approved = true,
  consumed = false,
): ComplementarySkillBonus {
  return {
    id,
    source: "test",
    approved,
    consumed,
  };
}

// ==================================================
// OFFICIAL SITUATIONAL MODIFIERS — 12 TESTS
// ==================================================

describe("Official situational modifiers", () => {
  const cases: [SituationalModifierId, number][] = [
    ["low-lighting", -1],
    ["unfamiliar-task", -1],
    ["complex-task", -2],
    ["inadequate-tools", -2],
    ["uncomfortable-sleep", -2],
    ["extreme-stress", -2],
    ["exhaustion", -4],
    ["intoxication", -4],
    ["secretive-task", -4],
    ["obscured-task", -4],
  ];

  it.each(cases)(
    "assigns %s its official value %i",
    (id, value) => {
      expect(
        createSituationalModifier(id).value,
      ).toBe(value);
    },
  );

  it("registers ten official examples", () => {
    expect(
      Object.keys(CORE_SITUATIONAL_MODIFIERS),
    ).toHaveLength(10);
  });

  it("references printed page 130", () => {
    expect(
      SITUATIONAL_MODIFIER_RULE_REFERENCE.pages,
    ).toEqual([130]);
  });
});

// ==================================================
// MODIFIER SCOPES — 16 TESTS
// ==================================================

describe("Check modifier scope matching", () => {
  const cases: [
    CheckModifier["scope"],
    CheckContext,
    boolean,
  ][] = [
    ["all-actions", RANGED, true],
    ["all-actions", MELEE, true],
    ["all-actions", INITIATIVE, false],
    ["attack", RANGED, true],
    ["attack", MELEE, true],
    ["attack", SKILL, false],
    ["ranged-attack", RANGED, true],
    ["ranged-attack", MELEE, false],
    ["melee-attack", MELEE, true],
    ["melee-attack", RANGED, false],
    ["skill-check", SKILL, true],
    ["skill-check", RANGED, true],
    ["skill-check", MELEE, true],
    ["skill-check", INITIATIVE, false],
    ["initiative", INITIATIVE, true],
    ["death-save", DEATH_SAVE, true],
  ];

  it.each(cases)(
    "matches scope %s against context %#",
    (scope, context, expected) => {
      expect(
        matchesCheckScope(
          modifier("test", 1, scope),
          context,
        ),
      ).toBe(expected);
    },
  );
});

// ==================================================
// CUSTOM SCOPES — 3 TESTS
// ==================================================

describe("Custom modifier scopes", () => {
  it("does not apply custom modifiers by default", () => {
    expect(
      matchesCheckScope(
        modifier("custom", 1, "custom"),
        {
          kind: "custom",
          isAction: true,
        },
      ),
    ).toBe(false);
  });

  it("supports explicitly enabled custom scope", () => {
    expect(
      matchesCheckScope(
        modifier("custom", 1, "custom"),
        {
          kind: "custom",
          isAction: true,
          customScopeEnabled: true,
        },
      ),
    ).toBe(true);
  });

  it("does not leak custom modifiers into attacks", () => {
    expect(
      matchesCheckScope(
        modifier("custom", 1, "custom"),
        {
          ...RANGED,
          customScopeEnabled: true,
        },
      ),
    ).toBe(false);
  });
});

// ==================================================
// ORDINARY AGGREGATION — 8 TESTS
// ==================================================

describe("Ordinary modifier aggregation", () => {
  it("returns zero without modifiers", () => {
    expect(
      getCheckModifierTotal(SKILL, []),
    ).toBe(0);
  });

  it("combines positive modifiers", () => {
    expect(
      getCheckModifierTotal(SKILL, [
        modifier("a", 1),
        modifier("b", 2),
      ]),
    ).toBe(3);
  });

  it("combines negative modifiers", () => {
    expect(
      getCheckModifierTotal(SKILL, [
        modifier("a", -2),
        modifier("b", -4),
      ]),
    ).toBe(-6);
  });

  it("combines positive and negative modifiers", () => {
    expect(
      getCheckModifierTotal(SKILL, [
        modifier("a", 2),
        modifier("b", -4),
      ]),
    ).toBe(-2);
  });

  it("supports zero-value modifiers", () => {
    expect(
      getCheckModifierTotal(SKILL, [
        modifier("neutral", 0),
      ]),
    ).toBe(0);
  });

  it("combines stored and additional modifiers", () => {
    expect(
      getCheckModifierTotal(
        SKILL,
        [modifier("stored", -2)],
        {
          additionalModifiers: [
            modifier("temporary", 1),
          ],
        },
      ),
    ).toBe(-1);
  });

  it("excludes unrelated scopes", () => {
    const result = resolveCheckModifiers(
      RANGED,
      [
        modifier("melee", 2, "melee-attack"),
        modifier("ranged", 1, "ranged-attack"),
      ],
    );

    expect(result.total).toBe(1);

    expect(result.excludedModifiers[0]?.reason)
      .toBe("scope-mismatch");
  });

  it("preserves applicable modifier order", () => {
    const result = resolveCheckModifiers(
      SKILL,
      [
        modifier("first", -1),
        modifier("second", 2),
      ],
    );

    expect(
      result.appliedModifiers.map((m) => m.id),
    ).toEqual(["first", "second"]);
  });
});

// ==================================================
// CONDITIONAL MODIFIERS — 4 TESTS
// ==================================================

describe("Conditional modifier resolution", () => {
  const conditional: CheckModifier = {
    ...modifier("conditional", 2),
    conditionHandlerId: "equipment-active",
  };

  it("excludes unresolved conditions", () => {
    const result = resolveCheckModifiers(
      SKILL,
      [conditional],
    );

    expect(result.total).toBe(0);

    expect(result.excludedModifiers[0]?.reason)
      .toBe("condition-inactive");
  });

  it("applies explicitly active conditions", () => {
    expect(
      getCheckModifierTotal(
        {
          ...SKILL,
          activeConditionHandlerIds: [
            "equipment-active",
          ],
        },
        [conditional],
      ),
    ).toBe(2);
  });

  it("does not substitute unrelated conditions", () => {
    expect(
      getCheckModifierTotal(
        {
          ...SKILL,
          activeConditionHandlerIds: [
            "other-condition",
          ],
        },
        [conditional],
      ),
    ).toBe(0);
  });

  it("excludes previously included modifiers", () => {
    const result = resolveCheckModifiers(
      {
        ...SKILL,
        excludedModifierIds: ["embedded"],
      },
      [
        modifier("embedded", 2),
        modifier("new", 1),
      ],
    );

    expect(result.total).toBe(1);

    expect(result.excludedModifiers[0]?.reason)
      .toBe("already-included");
  });
});

// ==================================================
// COMPLEMENTARY BONUSES — 8 TESTS
// ==================================================

describe("Complementary Skill bonuses", () => {
  it("returns zero without bonuses", () => {
    expect(
      resolveComplementaryBonus([]).value,
    ).toBe(0);
  });

  it("applies one approved bonus", () => {
    expect(
      resolveComplementaryBonus([
        bonus("a"),
      ]).value,
    ).toBe(1);
  });

  it("does not stack multiple bonuses", () => {
    expect(
      resolveComplementaryBonus([
        bonus("a"),
        bonus("b"),
        bonus("c"),
      ]).value,
    ).toBe(1);
  });

  it("excludes unapproved bonuses", () => {
    expect(
      resolveComplementaryBonus([
        bonus("a", false),
      ]).value,
    ).toBe(0);
  });

  it("excludes consumed bonuses", () => {
    expect(
      resolveComplementaryBonus([
        bonus("a", true, true),
      ]).value,
    ).toBe(0);
  });

  it("identifies the first eligible bonus", () => {
    const result = resolveComplementaryBonus([
      bonus("consumed", true, true),
      bonus("eligible-a"),
      bonus("eligible-b"),
    ]);

    expect(result.selectedBonusId)
      .toBe("eligible-a");

    expect(result.eligibleBonusIds)
      .toEqual(["eligible-a", "eligible-b"]);
  });

  it("rejects duplicate bonus IDs", () => {
    expect(() =>
      resolveComplementaryBonus([
        bonus("duplicate"),
        bonus("duplicate"),
      ]),
    ).toThrow("Duplicate complementary bonus ID");
  });

  it("rejects empty bonus IDs", () => {
    expect(() =>
      resolveComplementaryBonus([
        bonus(" "),
      ]),
    ).toThrow("ID cannot be empty");
  });
});

// ==================================================
// EXTRA TIME — 10 TESTS
// ==================================================

describe("Extra time bonuses", () => {
  const cases: [number, number][] = [
    [0, 0],
    [3, 0],
    [6, 0],
    [9, 0],
    [11.99, 0],
    [12, 1],
    [24, 1],
  ];

  it.each(cases)(
    "resolves %s seconds to bonus %i",
    (actualSeconds, expected) => {
      expect(
        resolveExtraTimeBonus({
          normalSeconds: 3,
          actualSeconds,
          approved: true,
        }),
      ).toBe(expected);
    },
  );

  it("requires approval", () => {
    expect(
      resolveExtraTimeBonus({
        normalSeconds: 3,
        actualSeconds: 12,
        approved: false,
      }),
    ).toBe(0);
  });

  it("rejects zero normal duration", () => {
    expect(() =>
      resolveExtraTimeBonus({
        normalSeconds: 0,
        actualSeconds: 12,
        approved: true,
      }),
    ).toThrow(RangeError);
  });

  it("rejects negative actual duration", () => {
    expect(() =>
      resolveExtraTimeBonus({
        normalSeconds: 3,
        actualSeconds: -1,
        approved: true,
      }),
    ).toThrow(RangeError);
  });
});

// ==================================================
// VALIDATION — 7 TESTS
// ==================================================

describe("Check modifier validation", () => {
  it("rejects duplicate modifier IDs", () => {
    expect(() =>
      resolveCheckModifiers(SKILL, [
        modifier("duplicate", 1),
        modifier("duplicate", 2),
      ]),
    ).toThrow("Duplicate check modifier ID");
  });

  it("rejects duplicates across input sources", () => {
    expect(() =>
      resolveCheckModifiers(
        SKILL,
        [modifier("duplicate", 1)],
        {
          additionalModifiers: [
            modifier("duplicate", 2),
          ],
        },
      ),
    ).toThrow("Duplicate check modifier ID");
  });

  it("rejects empty modifier IDs", () => {
    expect(() =>
      resolveCheckModifiers(SKILL, [
        modifier(" ", 1),
      ]),
    ).toThrow("ID cannot be empty");
  });

  it.each([NaN, Infinity, 1.5])(
    "rejects invalid modifier value %s",
    (value) => {
      expect(() =>
        resolveCheckModifiers(SKILL, [
          modifier("invalid", value),
        ]),
      ).toThrow(RangeError);
    },
  );

  it("rejects unsafe combined totals", () => {
    expect(() =>
      resolveCheckModifiers(SKILL, [
        modifier(
          "maximum",
          Number.MAX_SAFE_INTEGER,
        ),
        modifier("overflow", 1),
      ]),
    ).toThrow(RangeError);
  });
});

// ==================================================
// INTEGRATION — 8 TESTS
// ==================================================

describe("Complete check modifier integration", () => {
  it("combines official situational penalties", () => {
    expect(
      getCheckModifierTotal(RANGED, [
        createSituationalModifier("low-lighting"),
        createSituationalModifier("extreme-stress"),
      ]),
    ).toBe(-3);
  });

  it("combines complementary and extra time bonuses", () => {
    const result = resolveCheckModifiers(
      SKILL,
      [modifier("penalty", -4)],
      {
        complementaryBonuses: [
          bonus("assistance"),
        ],
        extraTime: {
          normalSeconds: 3,
          actualSeconds: 12,
          approved: true,
        },
      },
    );

    expect(result.ordinaryModifierTotal).toBe(-4);
    expect(result.complementaryBonus.value).toBe(1);
    expect(result.extraTimeBonus).toBe(1);
    expect(result.total).toBe(-2);
  });

  it("does not apply Skill Check bonuses to initiative", () => {
    expect(
      getCheckModifierTotal(
        INITIATIVE,
        [],
        {
          complementaryBonuses: [bonus("a")],
          extraTime: {
            normalSeconds: 3,
            actualSeconds: 12,
            approved: true,
          },
        },
      ),
    ).toBe(0);
  });

  it("does not apply Skill Check bonuses to Death Saves", () => {
    expect(
      getCheckModifierTotal(
        DEATH_SAVE,
        [],
        {
          complementaryBonuses: [bonus("a")],
          extraTime: {
            normalSeconds: 3,
            actualSeconds: 12,
            approved: true,
          },
        },
      ),
    ).toBe(0);
  });

  it("keeps wound-style Action penalties out of initiative", () => {
    const wound = modifier(
      "wound",
      -2,
      "all-actions",
    );

    expect(
      getCheckModifierTotal(RANGED, [wound]),
    ).toBe(-2);

    expect(
      getCheckModifierTotal(INITIATIVE, [wound]),
    ).toBe(0);
  });

  it("does not mutate modifier inputs", () => {
    const modifiers = [
      modifier("test", -2),
    ];

    const original = structuredClone(modifiers);

    const result = resolveCheckModifiers(
      SKILL,
      modifiers,
    );

    result.appliedModifiers[0]!.value = 99;

    expect(modifiers).toEqual(original);
  });

  it("does not consume complementary bonuses during calculation", () => {
    const assistance = bonus("assistance");

    resolveCheckModifiers(
      SKILL,
      [],
      {
        complementaryBonuses: [assistance],
      },
    );

    expect(assistance.consumed).toBe(false);
  });

  it("references the official modifier rules", () => {
    expect(
      CHECK_MODIFIER_RULE_REFERENCE.pages,
    ).toEqual([130]);
  });
});
