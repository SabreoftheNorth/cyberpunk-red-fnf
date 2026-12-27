
import { describe, expect, it } from "vitest";

import type {
  LuckState,
} from "../../../src/domain/models";

import {
  LUCK_RULE_REFERENCE,
  isValidLuckState,
  getAvailableLuck,
  resolveLuckExpenditure,
  resetLuckForSession,
} from "../../../src/domain/rules/luck";

// ==================================================
// FIXTURES
// ==================================================

function pool(
  maximum = 3,
  remaining = maximum,
  available = true,
): LuckState {
  return {
    maximum,
    remaining,
    available,
  };
}

// ==================================================
// POOL VALIDATION — 12 TESTS
// ==================================================

describe("LUCK Pool validation", () => {
  it("accepts a full pool", () => {
    expect(isValidLuckState(pool())).toBe(true);
  });

  it("accepts a partially spent pool", () => {
    expect(
      isValidLuckState(pool(5, 2)),
    ).toBe(true);
  });

  it("accepts an exhausted pool", () => {
    expect(
      isValidLuckState(pool(5, 0)),
    ).toBe(true);
  });

  it("accepts a zero-capacity pool", () => {
    expect(
      isValidLuckState(pool(0)),
    ).toBe(true);
  });

  it("accepts unavailable LUCK", () => {
    expect(
      isValidLuckState(pool(3, 0, false)),
    ).toBe(true);
  });

  it("rejects remaining above maximum", () => {
    expect(
      isValidLuckState(pool(3, 4)),
    ).toBe(false);
  });

  it.each([-1, 1.5, NaN])(
    "rejects invalid maximum %s",
    (value) => {
      expect(
        isValidLuckState(pool(value, 0)),
      ).toBe(false);
    },
  );

  it.each([-1, 1.5, Infinity])(
    "rejects invalid remaining %s",
    (value) => {
      expect(
        isValidLuckState(pool(5, value)),
      ).toBe(false);
    },
  );
});

// ==================================================
// AVAILABLE LUCK — 4 TESTS
// ==================================================

describe("Available LUCK", () => {
  it("returns remaining points", () => {
    expect(
      getAvailableLuck(pool(5, 2)),
    ).toBe(2);
  });

  it("returns zero for exhausted pools", () => {
    expect(
      getAvailableLuck(pool(5, 0)),
    ).toBe(0);
  });

  it("returns zero when LUCK is unavailable", () => {
    expect(
      getAvailableLuck(pool(5, 3, false)),
    ).toBe(0);
  });

  it("rejects invalid pool states", () => {
    expect(() =>
      getAvailableLuck(pool(3, 4)),
    ).toThrow(RangeError);
  });
});

// ==================================================
// VALID EXPENDITURE — 8 TESTS
// ==================================================

describe("Valid LUCK expenditure", () => {
  it.each([0, 1, 2, 3])(
    "allows spending %i points",
    (points) => {
      const result = resolveLuckExpenditure(
        pool(),
        points,
        "before-roll",
      );

      expect(result.success).toBe(true);

      if (!result.success) {
        throw new Error("Expected success.");
      }

      expect(result.pointsSpent).toBe(points);
      expect(result.bonus).toBe(points);

      expect(result.nextState.remaining)
        .toBe(3 - points);
    },
  );

  it("preserves maximum capacity", () => {
    const result = resolveLuckExpenditure(
      pool(5, 3),
      2,
      "before-roll",
    );

    if (!result.success) {
      throw new Error("Expected success.");
    }

    expect(result.nextState.maximum).toBe(5);
  });

  it("allows spending zero with no LUCK", () => {
    expect(
      resolveLuckExpenditure(
        pool(0, 0, false),
        0,
        "before-roll",
      ).success,
    ).toBe(true);
  });

  it("allows spending zero when exhausted", () => {
    expect(
      resolveLuckExpenditure(
        pool(3, 0),
        0,
        "before-roll",
      ).success,
    ).toBe(true);
  });

  it("supports NPCs explicitly granted LUCK", () => {
    expect(
      resolveLuckExpenditure(
        pool(2, 2, true),
        1,
        "before-roll",
      ).success,
    ).toBe(true);
  });
});

// ==================================================
// INVALID EXPENDITURE — 11 TESTS
// ==================================================

describe("Invalid LUCK expenditure", () => {
  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])("rejects invalid amount %s", (points) => {
    expect(
      resolveLuckExpenditure(
        pool(),
        points,
        "before-roll",
      ),
    ).toMatchObject({
      success: false,
      reason: "invalid-amount",
    });
  });

  it("rejects spending above remaining LUCK", () => {
    expect(
      resolveLuckExpenditure(
        pool(5, 2),
        3,
        "before-roll",
      ),
    ).toMatchObject({
      success: false,
      reason: "insufficient-luck",
    });
  });

  it("rejects spending from an exhausted pool", () => {
    expect(
      resolveLuckExpenditure(
        pool(5, 0),
        1,
        "before-roll",
      ),
    ).toMatchObject({
      success: false,
      reason: "insufficient-luck",
    });
  });

  it("rejects unavailable LUCK", () => {
    expect(
      resolveLuckExpenditure(
        pool(5, 3, false),
        1,
        "before-roll",
      ),
    ).toMatchObject({
      success: false,
      reason: "luck-unavailable",
    });
  });

  it("rejects expenditure after rolling", () => {
    expect(
      resolveLuckExpenditure(
        pool(),
        1,
        "after-roll",
      ),
    ).toMatchObject({
      success: false,
      reason: "already-rolled",
    });
  });

  it("rejects even zero-point late declarations", () => {
    expect(
      resolveLuckExpenditure(
        pool(),
        0,
        "after-roll",
      ),
    ).toMatchObject({
      success: false,
      reason: "already-rolled",
    });
  });

  it("rejects invalid pool states", () => {
    expect(
      resolveLuckExpenditure(
        pool(3, 4),
        1,
        "before-roll",
      ),
    ).toMatchObject({
      success: false,
      reason: "invalid-pool",
    });
  });
});

// ==================================================
// IMMUTABILITY AND DEPLETION — 4 TESTS
// ==================================================

describe("LUCK state transitions", () => {
  it("does not mutate the original pool", () => {
    const original = pool();

    resolveLuckExpenditure(
      original,
      2,
      "before-roll",
    );

    expect(original.remaining).toBe(3);
  });

  it("preserves an independent previous state", () => {
    const original = pool();

    const result = resolveLuckExpenditure(
      original,
      2,
      "before-roll",
    );

    if (!result.success) {
      throw new Error("Expected success.");
    }

    expect(result.previousState)
      .not.toBe(original);

    expect(result.previousState.remaining)
      .toBe(3);
  });

  it("supports sequential expenditure", () => {
    const first = resolveLuckExpenditure(
      pool(),
      2,
      "before-roll",
    );

    if (!first.success) {
      throw new Error("Expected success.");
    }

    const second = resolveLuckExpenditure(
      first.nextState,
      1,
      "before-roll",
    );

    if (!second.success) {
      throw new Error("Expected success.");
    }

    expect(second.nextState.remaining)
      .toBe(0);
  });

  it("prevents overspending a depleted pool", () => {
    const first = resolveLuckExpenditure(
      pool(),
      3,
      "before-roll",
    );

    if (!first.success) {
      throw new Error("Expected success.");
    }

    expect(
      resolveLuckExpenditure(
        first.nextState,
        1,
        "before-roll",
      ).success,
    ).toBe(false);
  });
});

// ==================================================
// SESSION RESET — 7 TESTS
// ==================================================

describe("LUCK session reset", () => {
  it("refills a partially depleted pool", () => {
    expect(
      resetLuckForSession(pool(5, 2)),
    ).toEqual(pool(5));
  });

  it("refills an exhausted pool", () => {
    expect(
      resetLuckForSession(pool(5, 0)),
    ).toEqual(pool(5));
  });

  it("preserves a full pool", () => {
    expect(
      resetLuckForSession(pool(5)),
    ).toEqual(pool(5));
  });

  it("does not grant LUCK to unavailable pools", () => {
    expect(
      resetLuckForSession(
        pool(5, 0, false),
      ),
    ).toEqual(pool(5, 0, false));
  });

  it("clears inaccessible remaining points", () => {
    expect(
      resetLuckForSession(
        pool(5, 3, false),
      ).remaining,
    ).toBe(0);
  });

  it("does not mutate the original pool", () => {
    const original = pool(5, 1);

    resetLuckForSession(original);

    expect(original.remaining).toBe(1);
  });

  it("rejects invalid pools", () => {
    expect(() =>
      resetLuckForSession(pool(3, 4)),
    ).toThrow(RangeError);
  });
});

// ==================================================
// RULE REFERENCE — 1 TEST
// ==================================================

describe("LUCK rule reference", () => {
  it("references the official printed pages", () => {
    expect(
      LUCK_RULE_REFERENCE.pages,
    ).toEqual([72, 130, 412]);
  });
});
