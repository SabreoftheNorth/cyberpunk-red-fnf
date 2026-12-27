
import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  calculateCheckTotal,
  resolveDifficultyCheck,
  resolveOpposedCheck,
} from "../../../src/domain/rules/check-resolution";

import {
  executeLuckyCheck,
  executeLuckyDifficultyCheck,
  executeLuckyOpposedCheck,
  type LuckyCheckInput,
} from "../../../src/domain/rules/lucky-check";

// ==================================================
// FIXTURES
// ==================================================

function prepared(
  pointsToSpend = 0,
  remaining = 3,
  base = 14,
): LuckyCheckInput {
  return {
    base,

    modifierTotal: -2,

    luck: {
      available: true,
      maximum: 3,
      remaining,
    },

    pointsToSpend,
  };
}

// ==================================================
// CHECK TOTAL INTEGRATION — 10 TESTS
// ==================================================

describe("LUCK in check totals", () => {
  const input = {
    base: 14,
    modifierTotal: -2,
    diceContribution: 4,
  };

  it("defaults to zero LUCK", () => {
    expect(
      calculateCheckTotal(input).luckBonus,
    ).toBe(0);
  });

  it("preserves existing check totals", () => {
    expect(
      calculateCheckTotal(input).total,
    ).toBe(16);
  });

  it("adds LUCK to the final total", () => {
    expect(
      calculateCheckTotal({
        ...input,
        luckBonus: 2,
      }).total,
    ).toBe(18);
  });

  it("keeps LUCK separate from modifiers", () => {
    const result = calculateCheckTotal({
      ...input,
      luckBonus: 2,
    });

    expect(result.modifierTotal).toBe(-2);
    expect(result.adjustedBase).toBe(12);
    expect(result.luckBonus).toBe(2);
  });

  it.each([-1, 1.5, NaN, Infinity])(
    "rejects invalid LUCK bonus %s",
    (value) => {
      expect(() =>
        calculateCheckTotal({
          ...input,
          luckBonus: value,
        }),
      ).toThrow(RangeError);
    },
  );

  it("rejects unsafe final totals", () => {
    expect(() =>
      calculateCheckTotal({
        base: Number.MAX_SAFE_INTEGER - 2,
        modifierTotal: 0,
        diceContribution: 2,
        luckBonus: 1,
      }),
    ).toThrow(RangeError);
  });

  it("does not change the dice contribution", () => {
    const result = calculateCheckTotal({
      ...input,
      diceContribution: -5,
      luckBonus: 3,
    });

    expect(result.diceContribution).toBe(-5);
    expect(result.total).toBe(10);
  });
});

// ==================================================
// FIXED AND OPPOSED RESOLUTION — 5 TESTS
// ==================================================

describe("LUCK and check outcomes", () => {
  const input = {
    base: 14,
    modifierTotal: -2,
    diceContribution: 4,
  };

  it("can turn failure into success", () => {
    expect(
      resolveDifficultyCheck(
        {
          ...input,
          luckBonus: 2,
        },
        17,
      ).success,
    ).toBe(true);
  });

  it("does not override the strict DV rule", () => {
    expect(
      resolveDifficultyCheck(
        {
          ...input,
          luckBonus: 1,
        },
        17,
      ).success,
    ).toBe(false);
  });

  it("allows independent attacker expenditure", () => {
    const result = resolveOpposedCheck(
      {
        ...input,
        luckBonus: 1,
      },
      input,
    );

    expect(result.winner).toBe("attacker");
  });

  it("allows independent defender expenditure", () => {
    const result = resolveOpposedCheck(
      input,
      {
        ...input,
        luckBonus: 1,
      },
    );

    expect(result.winner).toBe("defender");
  });

  it("preserves defender advantage on ties", () => {
    const result = resolveOpposedCheck(
      {
        ...input,
        luckBonus: 2,
      },
      {
        ...input,
        luckBonus: 2,
      },
    );

    expect(result.tied).toBe(true);
    expect(result.winner).toBe("defender");
  });
});

// ==================================================
// PRE-ROLL PIPELINE — 10 TESTS
// ==================================================

describe("Pre-roll LUCK pipeline", () => {
  it("rolls exactly once after valid expenditure", () => {
    const roll = vi.fn(() => 4);

    const result = executeLuckyCheck(
      prepared(2),
      roll,
    );

    expect(result.success).toBe(true);
    expect(roll).toHaveBeenCalledTimes(1);
  });

  it("does not roll after invalid expenditure", () => {
    const roll = vi.fn(() => 4);

    const result = executeLuckyCheck(
      prepared(4),
      roll,
    );

    expect(result.success).toBe(false);
    expect(roll).not.toHaveBeenCalled();
  });

  it("does not roll with an invalid base", () => {
    const roll = vi.fn(() => 4);

    expect(() =>
      executeLuckyCheck(
        prepared(1, 3, NaN),
        roll,
      ),
    ).toThrow(RangeError);

    expect(roll).not.toHaveBeenCalled();
  });

  it("does not roll with invalid modifiers", () => {
    const roll = vi.fn(() => 4);

    expect(() =>
      executeLuckyCheck(
        {
          ...prepared(1),
          modifierTotal: 1.5,
        },
        roll,
      ),
    ).toThrow(RangeError);

    expect(roll).not.toHaveBeenCalled();
  });

  it("does not roll with unavailable LUCK", () => {
    const roll = vi.fn(() => 4);

    const input = prepared(1);

    input.luck.available = false;

    expect(
      executeLuckyCheck(input, roll).success,
    ).toBe(false);

    expect(roll).not.toHaveBeenCalled();
  });

  it("allows checks without spending LUCK", () => {
    const result = executeLuckyCheck(
      prepared(),
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected success.");
    }

    expect(result.check.total).toBe(16);

    expect(result.expenditure.nextState.remaining)
      .toBe(3);
  });

  it("returns the updated pool and check total", () => {
    const result = executeLuckyCheck(
      prepared(2),
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected success.");
    }

    expect(result.check.total).toBe(18);

    expect(result.expenditure.nextState.remaining)
      .toBe(1);
  });

  it("does not mutate the prepared input", () => {
    const input = prepared(2);
    const original = structuredClone(input);

    executeLuckyCheck(input, () => 4);

    expect(input).toEqual(original);
  });

  it("supports resolved Critical Success", () => {
    const result = executeLuckyCheck(
      prepared(2),
      () => 17,
    );

    if (!result.success) {
      throw new Error("Expected success.");
    }

    expect(result.check.total).toBe(31);
  });

  it("supports resolved Critical Failure", () => {
    const result = executeLuckyCheck(
      prepared(2),
      () => -5,
    );

    if (!result.success) {
      throw new Error("Expected success.");
    }

    expect(result.check.total).toBe(9);
  });
});

// ==================================================
// FIXED DV PIPELINE — 6 TESTS
// ==================================================

describe("Lucky Difficulty Value checks", () => {
  it("resolves a successful check", () => {
    const result = executeLuckyDifficultyCheck(
      prepared(2),
      17,
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.success).toBe(true);
    expect(result.resolution.margin).toBe(1);
  });

  it("still spends LUCK when the check fails", () => {
    const result = executeLuckyDifficultyCheck(
      prepared(1),
      21,
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.success).toBe(false);

    expect(result.expenditure.nextState.remaining)
      .toBe(2);
  });

  it("rejects invalid expenditure before rolling", () => {
    const roll = vi.fn(() => 4);

    expect(
      executeLuckyDifficultyCheck(
        prepared(5),
        17,
        roll,
      ).success,
    ).toBe(false);

    expect(roll).not.toHaveBeenCalled();
  });

  it("rejects invalid DV before rolling", () => {
    const roll = vi.fn(() => 4);

    expect(() =>
      executeLuckyDifficultyCheck(
        prepared(1),
        NaN,
        roll,
      ),
    ).toThrow(RangeError);

    expect(roll).not.toHaveBeenCalled();
  });

  it("rejects impossible dice contributions", () => {
    expect(() =>
      executeLuckyDifficultyCheck(
        prepared(1),
        17,
        () => 10,
      ),
    ).toThrow(RangeError);
  });

  it("preserves a failed check on equal DV", () => {
    const result = executeLuckyDifficultyCheck(
      prepared(1),
      17,
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.tied).toBe(true);
    expect(result.resolution.success).toBe(false);
  });
});

// ==================================================
// OPPOSED PIPELINE — 8 TESTS
// ==================================================

describe("Lucky opposed checks", () => {
  it("spends both participants' declared LUCK", () => {
    const result = executeLuckyOpposedCheck(
      prepared(2),
      prepared(1),
      () => 4,
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected execution.");
    }

    expect(
      result.attackerExpenditure.nextState.remaining,
    ).toBe(1);

    expect(
      result.defenderExpenditure.nextState.remaining,
    ).toBe(2);
  });

  it("resolves attacker victory", () => {
    const result = executeLuckyOpposedCheck(
      prepared(2),
      prepared(1),
      () => 4,
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.winner)
      .toBe("attacker");
  });

  it("resolves defender victory", () => {
    const result = executeLuckyOpposedCheck(
      prepared(1),
      prepared(2),
      () => 4,
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.winner)
      .toBe("defender");
  });

  it("awards ties to the defender", () => {
    const result = executeLuckyOpposedCheck(
      prepared(2),
      prepared(2),
      () => 4,
      () => 4,
    );

    if (!result.success) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.tied).toBe(true);

    expect(result.resolution.winner)
      .toBe("defender");
  });

  it("does not roll if attacker expenditure fails", () => {
    const attackerRoll = vi.fn(() => 4);
    const defenderRoll = vi.fn(() => 4);

    const result = executeLuckyOpposedCheck(
      prepared(4),
      prepared(1),
      attackerRoll,
      defenderRoll,
    );

    expect(result).toMatchObject({
      success: false,
      participant: "attacker",
    });

    expect(attackerRoll).not.toHaveBeenCalled();
    expect(defenderRoll).not.toHaveBeenCalled();
  });

  it("does not roll if defender expenditure fails", () => {
    const attackerRoll = vi.fn(() => 4);
    const defenderRoll = vi.fn(() => 4);

    const result = executeLuckyOpposedCheck(
      prepared(1),
      prepared(4),
      attackerRoll,
      defenderRoll,
    );

    expect(result).toMatchObject({
      success: false,
      participant: "defender",
    });

    expect(attackerRoll).not.toHaveBeenCalled();
    expect(defenderRoll).not.toHaveBeenCalled();
  });

  it("rolls each participant exactly once", () => {
    const attackerRoll = vi.fn(() => 4);
    const defenderRoll = vi.fn(() => 4);

    executeLuckyOpposedCheck(
      prepared(1),
      prepared(1),
      attackerRoll,
      defenderRoll,
    );

    expect(attackerRoll).toHaveBeenCalledTimes(1);
    expect(defenderRoll).toHaveBeenCalledTimes(1);
  });

  it("does not mutate either participant", () => {
    const attacker = prepared(2);
    const defender = prepared(1);

    const originalAttacker =
      structuredClone(attacker);

    const originalDefender =
      structuredClone(defender);

    executeLuckyOpposedCheck(
      attacker,
      defender,
      () => 4,
      () => 4,
    );

    expect(attacker).toEqual(originalAttacker);
    expect(defender).toEqual(originalDefender);
  });
});
