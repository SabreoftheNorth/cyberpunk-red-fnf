
import { describe, expect, it } from "vitest";

import { STAT_KEYS } from "../../../src/domain/models";

import type {
  StatKey,
  StatState,
  StatModifier,
} from "../../../src/domain/models";

import {
  collectStatModifiers,
  resolveEffectiveStat,
  getEffectiveStat,
  resolveEffectiveStats,
  getEffectiveStats,
} from "../../../src/domain/rules/effective-stats";

// ==================================================
// TEST FIXTURES
// ==================================================

function createState(): StatState {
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

function createModifier(
  id: string,
  stat: StatKey,
  value: number,
): StatModifier {
  return {
    id,
    stat,
    value,
    source: "test",
  };
}

// ==================================================
// BASE STAT RESOLUTION — 12 TESTS
// ==================================================

describe("Base STAT resolution", () => {
  it.each(STAT_KEYS)(
    "preserves unmodified %s",
    (stat) => {
      const state = createState();

      expect(getEffectiveStat(state, stat))
        .toBe(state.base[stat]);
    },
  );

  it("returns a complete calculation breakdown", () => {
    expect(
      resolveEffectiveStat(createState(), "REF"),
    ).toEqual({
      stat: "REF",
      baseValue: 8,
      modifiers: [],
      modifierTotal: 0,
      rawValue: 8,
      minimum: null,
      maximum: null,
      limitAdjustment: 0,
      effectiveValue: 8,
    });
  });

  it("supports a zero base STAT", () => {
    const state = createState();

    state.base.MOVE = 0;

    expect(getEffectiveStat(state, "MOVE"))
      .toBe(0);
  });
});

// ==================================================
// MODIFIER RESOLUTION — 10 TESTS
// ==================================================

describe("STAT modifier resolution", () => {
  it("applies positive modifiers", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("bonus", "REF", 2),
    );

    expect(getEffectiveStat(state, "REF"))
      .toBe(10);
  });

  it("applies negative modifiers", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "REF", -2),
    );

    expect(getEffectiveStat(state, "REF"))
      .toBe(6);
  });

  it("combines applicable modifiers", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("bonus", "REF", 2),
      createModifier("penalty", "REF", -3),
    );

    expect(getEffectiveStat(state, "REF"))
      .toBe(7);
  });

  it("ignores modifiers for other STATS", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "DEX", -2),
    );

    expect(getEffectiveStat(state, "REF"))
      .toBe(8);
  });

  it("accepts additional modifiers", () => {
    const state = createState();

    expect(
      getEffectiveStat(state, "REF", {
        additionalModifiers: [
          createModifier("temporary", "REF", 1),
        ],
      }),
    ).toBe(9);
  });

  it("combines stored and additional modifiers", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("stored", "REF", -2),
    );

    expect(
      getEffectiveStat(state, "REF", {
        additionalModifiers: [
          createModifier("temporary", "REF", 1),
        ],
      }),
    ).toBe(7);
  });

  it("preserves modifier order", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("first", "REF", 1),
      createModifier("second", "REF", -2),
    );

    const modifiers = collectStatModifiers(
      state,
      "REF",
    );

    expect(modifiers.map((modifier) => modifier.id))
      .toEqual(["first", "second"]);
  });

  it("supports zero-value modifiers", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("neutral", "REF", 0),
    );

    expect(getEffectiveStat(state, "REF"))
      .toBe(8);
  });

  it("does not impose an implicit maximum of ten", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("bonus", "BODY", 10),
    );

    expect(getEffectiveStat(state, "BODY"))
      .toBe(15);
  });

  it("preserves negative raw calculations", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "MOVE", -10),
    );

    const result = resolveEffectiveStat(
      state,
      "MOVE",
    );

    expect(result.rawValue).toBe(-3);
    expect(result.effectiveValue).toBe(-3);
  });
});

// ==================================================
// EXPLICIT STAT LIMITS — 9 TESTS
// ==================================================

describe("Explicit STAT limits", () => {
  it("applies a minimum of zero", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "MOVE", -10),
    );

    expect(
      getEffectiveStat(state, "MOVE", {
        minimum: 0,
      }),
    ).toBe(0);
  });

  it("supports an explicit minimum of one", () => {
    const state = createState();

    state.base.MOVE = 5;

    state.modifiers.push(
      createModifier("penalty", "MOVE", -6),
    );

    expect(
      getEffectiveStat(state, "MOVE", {
        minimum: 1,
      }),
    ).toBe(1);
  });

  it("applies an explicit maximum", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("bonus", "REF", 5),
    );

    expect(
      getEffectiveStat(state, "REF", {
        maximum: 10,
      }),
    ).toBe(10);
  });

  it("supports minimum and maximum together", () => {
    expect(
      getEffectiveStat(createState(), "REF", {
        minimum: 0,
        maximum: 6,
      }),
    ).toBe(6);
  });

  it("supports identical minimum and maximum", () => {
    expect(
      getEffectiveStat(createState(), "REF", {
        minimum: 5,
        maximum: 5,
      }),
    ).toBe(5);
  });

  it("preserves the raw value after applying a limit", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "MOVE", -10),
    );

    const result = resolveEffectiveStat(
      state,
      "MOVE",
      { minimum: 0 },
    );

    expect(result.rawValue).toBe(-3);
    expect(result.effectiveValue).toBe(0);
  });

  it("records a positive limit adjustment", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "MOVE", -10),
    );

    const result = resolveEffectiveStat(
      state,
      "MOVE",
      { minimum: 0 },
    );

    expect(result.limitAdjustment).toBe(3);
  });

  it("records a negative limit adjustment", () => {
    const result = resolveEffectiveStat(
      createState(),
      "REF",
      { maximum: 5 },
    );

    expect(result.limitAdjustment).toBe(-3);
  });

  it("does not change values already within limits", () => {
    const result = resolveEffectiveStat(
      createState(),
      "REF",
      { minimum: 0, maximum: 10 },
    );

    expect(result.effectiveValue).toBe(8);
    expect(result.limitAdjustment).toBe(0);
  });
});

// ==================================================
// INPUT VALIDATION — 14 TESTS
// ==================================================

describe("STAT input validation", () => {
  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
  ])("rejects invalid base STAT %s", (value) => {
    const state = createState();

    state.base.REF = value;

    expect(() => getEffectiveStat(state, "REF"))
      .toThrow(RangeError);
  });

  it.each([
    1.5,
    NaN,
    Infinity,
  ])("rejects invalid modifier %s", (value) => {
    const state = createState();

    state.modifiers.push(
      createModifier("invalid", "REF", value),
    );

    expect(() => getEffectiveStat(state, "REF"))
      .toThrow(RangeError);
  });

  it("rejects duplicate modifier IDs", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("duplicate", "REF", 1),
      createModifier("duplicate", "REF", 1),
    );

    expect(() => getEffectiveStat(state, "REF"))
      .toThrow("Duplicate STAT modifier ID");
  });

  it("rejects duplicates across modifier sources", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("duplicate", "REF", 1),
    );

    expect(() =>
      getEffectiveStat(state, "REF", {
        additionalModifiers: [
          createModifier("duplicate", "REF", 1),
        ],
      }),
    ).toThrow("Duplicate STAT modifier ID");
  });

  it("rejects empty modifier IDs", () => {
    const state = createState();

    state.modifiers.push(
      createModifier(" ", "REF", 1),
    );

    expect(() => getEffectiveStat(state, "REF"))
      .toThrow("STAT modifier ID cannot be empty");
  });

  it("rejects fractional minimums", () => {
    expect(() =>
      getEffectiveStat(createState(), "REF", {
        minimum: 0.5,
      }),
    ).toThrow(RangeError);
  });

  it("rejects nonfinite maximums", () => {
    expect(() =>
      getEffectiveStat(createState(), "REF", {
        maximum: Infinity,
      }),
    ).toThrow(RangeError);
  });

  it("rejects reversed limits", () => {
    expect(() =>
      getEffectiveStat(createState(), "REF", {
        minimum: 10,
        maximum: 5,
      }),
    ).toThrow(RangeError);
  });

  it("rejects unsafe calculation results", () => {
    const state = createState();

    state.modifiers.push(
      createModifier(
        "overflow",
        "REF",
        Number.MAX_SAFE_INTEGER,
      ),
    );

    expect(() => getEffectiveStat(state, "REF"))
      .toThrow(RangeError);
  });
});

// ==================================================
// COMPLETE STAT BLOCK — 5 TESTS
// ==================================================

describe("Complete STAT block resolution", () => {
  it("returns all ten STATS", () => {
    const result = getEffectiveStats(createState());

    expect(Object.keys(result)).toHaveLength(10);

    expect(Object.keys(result))
      .toEqual([...STAT_KEYS]);
  });

  it("preserves an unmodified STAT block", () => {
    const state = createState();

    expect(getEffectiveStats(state))
      .toEqual(state.base);
  });

  it("resolves multiple modified STATS", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("ref", "REF", -2),
      createModifier("dex", "DEX", -2),
      createModifier("move", "MOVE", -2),
    );

    const result = getEffectiveStats(state);

    expect(result.REF).toBe(6);
    expect(result.DEX).toBe(5);
    expect(result.MOVE).toBe(5);
    expect(result.INT).toBe(6);
  });

  it("supports independent limits per STAT", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("ref", "REF", -10),
      createModifier("move", "MOVE", -10),
    );

    const result = getEffectiveStats(state, {
      REF: { minimum: 0 },
      MOVE: { minimum: 1 },
    });

    expect(result.REF).toBe(0);
    expect(result.MOVE).toBe(1);
  });

  it("provides a breakdown for every STAT", () => {
    const result = resolveEffectiveStats(
      createState(),
    );

    for (const stat of STAT_KEYS) {
      expect(result[stat].stat).toBe(stat);

      expect(result[stat].modifiers)
        .toEqual([]);
    }
  });
});

// ==================================================
// STATE IMMUTABILITY — 4 TESTS
// ==================================================

describe("STAT calculation immutability", () => {
  it("does not mutate the original state", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "REF", -2),
    );

    const original = structuredClone(state);

    getEffectiveStats(state);

    expect(state).toEqual(original);
  });

  it("returns independent modifier objects", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("penalty", "REF", -2),
    );

    const result = resolveEffectiveStat(
      state,
      "REF",
    );

    result.modifiers[0]!.value = 99;

    expect(state.modifiers[0]!.value)
      .toBe(-2);
  });

  it("returns an independent STAT block", () => {
    const state = createState();

    const result = getEffectiveStats(state);

    result.REF = 99;

    expect(state.base.REF).toBe(8);
  });

  it("restores the original value when a modifier is removed", () => {
    const state = createState();

    state.modifiers.push(
      createModifier("temporary", "REF", -2),
    );

    expect(getEffectiveStat(state, "REF"))
      .toBe(6);

    state.modifiers = [];

    expect(getEffectiveStat(state, "REF"))
      .toBe(8);
  });
});
