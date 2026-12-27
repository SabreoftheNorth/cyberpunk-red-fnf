
import { describe, expect, it } from "vitest";

import {
  DiceEngine,
  SequenceRandomSource,
} from "../../../src/domain/dice";

import {
  classifyCriticalRoll,
  requiresAdditionalRoll,
  resolveCriticalRoll,
  rollCriticalD10,
  CRITICAL_ROLL_RULE_REFERENCE,
} from "../../../src/domain/rules/critical-roll";

// ==================================================
// CLASSIFICATION — 10 TESTS
// ==================================================

describe("Critical roll classification", () => {
  it("classifies a natural ten as critical success", () => {
    expect(classifyCriticalRoll(10))
      .toBe("critical-success");
  });

  it("classifies a natural one as critical failure", () => {
    expect(classifyCriticalRoll(1))
      .toBe("critical-failure");
  });

  it.each([2, 3, 4, 5, 6, 7, 8, 9])(
    "classifies %i as a normal roll",
    (value) => {
      expect(classifyCriticalRoll(value))
        .toBe("normal");
    },
  );
});

// ==================================================
// ADDITIONAL ROLL REQUIREMENTS — 3 TESTS
// ==================================================

describe("Additional roll requirements", () => {
  it("requires another die after a natural ten", () => {
    expect(requiresAdditionalRoll(10))
      .toBe(true);
  });

  it("requires another die after a natural one", () => {
    expect(requiresAdditionalRoll(1))
      .toBe(true);
  });

  it("does not require another die for normal rolls", () => {
    expect(requiresAdditionalRoll(7))
      .toBe(false);
  });
});

// ==================================================
// NORMAL RESOLUTION — 2 TESTS
// ==================================================

describe("Normal roll resolution", () => {
  it("preserves the original dice contribution", () => {
    expect(resolveCriticalRoll(7))
      .toEqual({
        initialRoll: 7,
        additionalRoll: null,
        adjustment: 0,
        total: 7,
        classification: "normal",
      });
  });

  it("rejects unnecessary additional dice", () => {
    expect(() => resolveCriticalRoll(7, 5))
      .toThrow(
        "A normal roll does not require an additional die.",
      );
  });
});

// ==================================================
// CRITICAL SUCCESS — 4 TESTS
// ==================================================

describe("Critical success resolution", () => {
  it("adds the additional die", () => {
    expect(resolveCriticalRoll(10, 5))
      .toEqual({
        initialRoll: 10,
        additionalRoll: 5,
        adjustment: 5,
        total: 15,
        classification: "critical-success",
      });
  });

  it("supports the minimum critical success contribution", () => {
    expect(resolveCriticalRoll(10, 1).total)
      .toBe(11);
  });

  it("supports the maximum dice contribution", () => {
    expect(resolveCriticalRoll(10, 10).total)
      .toBe(20);
  });

  it("requires an additional die", () => {
    expect(() => resolveCriticalRoll(10))
      .toThrow(
        "A critical roll requires an additional d10.",
      );
  });
});

// ==================================================
// CRITICAL FAILURE — 4 TESTS
// ==================================================

describe("Critical failure resolution", () => {
  it("subtracts the additional die", () => {
    expect(resolveCriticalRoll(1, 5))
      .toEqual({
        initialRoll: 1,
        additionalRoll: 5,
        adjustment: -5,
        total: -4,
        classification: "critical-failure",
      });
  });

  it("supports a zero dice contribution", () => {
    expect(resolveCriticalRoll(1, 1).total)
      .toBe(0);
  });

  it("supports the minimum dice contribution", () => {
    expect(resolveCriticalRoll(1, 10).total)
      .toBe(-9);
  });

  it("requires an additional die", () => {
    expect(() => resolveCriticalRoll(1))
      .toThrow(
        "A critical roll requires an additional d10.",
      );
  });
});

// ==================================================
// INPUT VALIDATION — 10 TESTS
// ==================================================

describe("Critical roll input validation", () => {
  it.each([
    0,
    -1,
    11,
    5.5,
    NaN,
    Infinity,
  ])("rejects invalid initial roll %s", (value) => {
    expect(() => resolveCriticalRoll(value))
      .toThrow(RangeError);
  });

  it.each([
    0,
    11,
    2.5,
    NaN,
  ])("rejects invalid additional roll %s", (value) => {
    expect(() => resolveCriticalRoll(10, value))
      .toThrow(RangeError);
  });
});

// ==================================================
// DICE ENGINE INTEGRATION — 8 TESTS
// ==================================================

describe("Critical roll dice engine integration", () => {
  it("consumes one die for a normal roll", () => {
    const source =
      new SequenceRandomSource([7, 4]);

    const engine = new DiceEngine(source);

    expect(rollCriticalD10(engine).total)
      .toBe(7);

    expect(source.remaining).toBe(1);
  });

  it("consumes two dice for a critical success", () => {
    const source =
      new SequenceRandomSource([10, 6]);

    const engine = new DiceEngine(source);

    expect(rollCriticalD10(engine).total)
      .toBe(16);

    expect(source.remaining).toBe(0);
  });

  it("consumes two dice for a critical failure", () => {
    const source =
      new SequenceRandomSource([1, 6]);

    const engine = new DiceEngine(source);

    expect(rollCriticalD10(engine).total)
      .toBe(-5);

    expect(source.remaining).toBe(0);
  });

  it("does not chain additional natural tens", () => {
    const source =
      new SequenceRandomSource([10, 10, 8]);

    const engine = new DiceEngine(source);

    expect(rollCriticalD10(engine).total)
      .toBe(20);

    expect(source.remaining).toBe(1);
  });

  it("does not chain additional natural ones", () => {
    const source =
      new SequenceRandomSource([1, 1, 8]);

    const engine = new DiceEngine(source);

    expect(rollCriticalD10(engine).total)
      .toBe(0);

    expect(source.remaining).toBe(1);
  });

  it("does not trigger failure on a success bonus die", () => {
    const source =
      new SequenceRandomSource([10, 1, 8]);

    const engine = new DiceEngine(source);

    expect(rollCriticalD10(engine).total)
      .toBe(11);

    expect(source.remaining).toBe(1);
  });

  it("does not trigger success on a failure penalty die", () => {
    const source =
      new SequenceRandomSource([1, 10, 8]);

    const engine = new DiceEngine(source);

    expect(rollCriticalD10(engine).total)
      .toBe(-9);

    expect(source.remaining).toBe(1);
  });

  it("rejects an exhausted critical roll sequence", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([10]),
    );

    expect(() => rollCriticalD10(engine))
      .toThrow("Random number sequence exhausted.");
  });
});

// ==================================================
// EXHAUSTIVE RULE VERIFICATION — 3 TESTS
// ==================================================

describe("Exhaustive critical roll verification", () => {
  it("resolves every possible critical success bonus", () => {
    for (let extra = 1; extra <= 10; extra++) {
      const result =
        resolveCriticalRoll(10, extra);

      expect(result.total).toBe(10 + extra);

      expect(result.classification)
        .toBe("critical-success");
    }
  });

  it("resolves every possible critical failure penalty", () => {
    for (let extra = 1; extra <= 10; extra++) {
      const result =
        resolveCriticalRoll(1, extra);

      expect(result.total).toBe(1 - extra);

      expect(result.classification)
        .toBe("critical-failure");
    }
  });

  it("references the correct printed rulebook page", () => {
    expect(CRITICAL_ROLL_RULE_REFERENCE.pages)
      .toEqual([130]);
  });
});
