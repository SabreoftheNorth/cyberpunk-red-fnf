
import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  DiceEngine,
  SequenceRandomSource,
} from "../../../src/domain/dice";

import {
  createAutomaticCheckDice,
  createManualCheckDice,
  validateCheckDiceRecord,
} from "../../../src/domain/rules/check-dice";

import {
  resolveCriticalRoll,
} from "../../../src/domain/rules/critical-roll";

// ==================================================
// AUTOMATIC DICE — 6 TESTS
// ==================================================

describe("Automatic check dice", () => {
  it("preserves an ordinary natural roll", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([6]),
    );

    const record =
      createAutomaticCheckDice(engine)();

    expect(record.source).toBe("automatic");

    expect(record.roll).toEqual(
      resolveCriticalRoll(6),
    );
  });

  it("preserves Critical Success", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([10, 7]),
    );

    const record =
      createAutomaticCheckDice(engine)();

    expect(record.roll.total).toBe(17);

    expect(record.roll.initialRoll).toBe(10);

    expect(record.roll.additionalRoll).toBe(7);
  });

  it("preserves Critical Failure", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([1, 6]),
    );

    const record =
      createAutomaticCheckDice(engine)();

    expect(record.roll.total).toBe(-5);

    expect(record.roll.classification)
      .toBe("critical-failure");
  });

  it("does not recursively explode", () => {
    const source =
      new SequenceRandomSource([10, 10, 5]);

    const record = createAutomaticCheckDice(
      new DiceEngine(source),
    )();

    expect(record.roll.total).toBe(20);

    expect(source.remaining).toBe(1);
  });

  it("does not recursively fumble", () => {
    const source =
      new SequenceRandomSource([1, 1, 5]);

    const record = createAutomaticCheckDice(
      new DiceEngine(source),
    )();

    expect(record.roll.total).toBe(0);

    expect(source.remaining).toBe(1);
  });

  it("does not roll when creating a provider", () => {
    const source =
      new SequenceRandomSource([6]);

    createAutomaticCheckDice(
      new DiceEngine(source),
    );

    expect(source.remaining).toBe(1);
  });
});

// ==================================================
// MANUAL DICE — 7 TESTS
// ==================================================

describe("Manual check dice", () => {
  it("preserves a manual ordinary roll", () => {
    const record = createManualCheckDice(
      () => ({
        initialRoll: 8,
      }),
    )();

    expect(record.source).toBe("manual");

    expect(record.roll.total).toBe(8);
  });

  it("supports manual Critical Success", () => {
    const record = createManualCheckDice(
      () => ({
        initialRoll: 10,
        additionalRoll: 4,
      }),
    )();

    expect(record.roll.total).toBe(14);
  });

  it("supports manual Critical Failure", () => {
    const record = createManualCheckDice(
      () => ({
        initialRoll: 1,
        additionalRoll: 9,
      }),
    )();

    expect(record.roll.total).toBe(-8);
  });

  it("rejects a missing critical die", () => {
    expect(() =>
      createManualCheckDice(
        () => ({
          initialRoll: 10,
        }),
      )(),
    ).toThrow();
  });

  it("rejects an unnecessary additional die", () => {
    expect(() =>
      createManualCheckDice(
        () => ({
          initialRoll: 6,
          additionalRoll: 4,
        }),
      )(),
    ).toThrow();
  });

  it("rejects an invalid natural roll", () => {
    expect(() =>
      createManualCheckDice(
        () => ({
          initialRoll: 11,
        }),
      )(),
    ).toThrow(RangeError);
  });

  it("defers reading manual dice", () => {
    const readDice = vi.fn(() => ({
      initialRoll: 6,
    }));

    const provider =
      createManualCheckDice(readDice);

    expect(readDice).not.toHaveBeenCalled();

    provider();

    expect(readDice).toHaveBeenCalledTimes(1);
  });
});

// ==================================================
// PROVENANCE VALIDATION — 6 TESTS
// ==================================================

describe("Dice provenance validation", () => {
  it("accepts a consistent dice record", () => {
    const record = {
      source: "automatic" as const,
      roll: resolveCriticalRoll(10, 7),
    };

    expect(
      validateCheckDiceRecord(record),
    ).toEqual(record);
  });

  it("rejects an incorrect total", () => {
    expect(() =>
      validateCheckDiceRecord({
        source: "manual",

        roll: {
          ...resolveCriticalRoll(10, 7),
          total: 20,
        },
      }),
    ).toThrow("Inconsistent");
  });

  it("rejects an incorrect adjustment", () => {
    expect(() =>
      validateCheckDiceRecord({
        source: "manual",

        roll: {
          ...resolveCriticalRoll(1, 6),
          adjustment: 6,
        },
      }),
    ).toThrow("Inconsistent");
  });

  it("rejects an incorrect classification", () => {
    expect(() =>
      validateCheckDiceRecord({
        source: "manual",

        roll: {
          ...resolveCriticalRoll(10, 7),
          classification: "normal",
        },
      }),
    ).toThrow("Inconsistent");
  });

  it("rejects invalid natural dice", () => {
    expect(() =>
      validateCheckDiceRecord({
        source: "manual",

        roll: {
          ...resolveCriticalRoll(6),
          initialRoll: 0,
        },
      }),
    ).toThrow(RangeError);
  });

  it("returns an independent record", () => {
    const record = {
      source: "manual" as const,
      roll: resolveCriticalRoll(6),
    };

    const result =
      validateCheckDiceRecord(record);

    expect(result).not.toBe(record);

    expect(result.roll).not.toBe(record.roll);
  });
});
