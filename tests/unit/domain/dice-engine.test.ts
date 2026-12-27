import { describe, expect, it } from "vitest";

import {
  AutomaticRandomSource,
  SequenceRandomSource,
  DiceEngine,
} from "../../../src/domain/dice";

describe("AutomaticRandomSource", () => {
  it("generates integers within the requested range", () => {
    const source = new AutomaticRandomSource();

    for (let index = 0; index < 1000; index += 1) {
      const result = source.nextInt(1, 10);

      expect(Number.isInteger(result)).toBe(true);
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(10);
    }
  });

  it("supports a range containing one value", () => {
    const source = new AutomaticRandomSource();

    expect(source.nextInt(5, 5)).toBe(5);
  });

  it("rejects reversed ranges", () => {
    const source = new AutomaticRandomSource();

    expect(() => source.nextInt(10, 1)).toThrow();
  });

  it("rejects fractional boundaries", () => {
    const source = new AutomaticRandomSource();

    expect(() => source.nextInt(1.5, 10)).toThrow();
  });

  it("rejects nonfinite boundaries", () => {
    const source = new AutomaticRandomSource();

    expect(() => source.nextInt(1, Infinity)).toThrow();
  });
});

describe("SequenceRandomSource", () => {
  it("returns values in their supplied order", () => {
    const source = new SequenceRandomSource([3, 8, 1]);

    expect(source.nextInt(1, 10)).toBe(3);
    expect(source.nextInt(1, 10)).toBe(8);
    expect(source.nextInt(1, 10)).toBe(1);
  });

  it("tracks remaining values", () => {
    const source = new SequenceRandomSource([2, 4]);

    expect(source.remaining).toBe(2);

    source.nextInt(1, 6);

    expect(source.remaining).toBe(1);
  });

  it("rejects exhausted sequences", () => {
    const source = new SequenceRandomSource([]);

    expect(() => source.nextInt(1, 10)).toThrow(
      "Random number sequence exhausted.",
    );
  });

  it("rejects values above the requested maximum", () => {
    const source = new SequenceRandomSource([11]);

    expect(() => source.nextInt(1, 10)).toThrow();
  });

  it("rejects values below the requested minimum", () => {
    const source = new SequenceRandomSource([0]);

    expect(() => source.nextInt(1, 10)).toThrow();
  });

  it("rejects fractional dice results", () => {
    const source = new SequenceRandomSource([3.5]);

    expect(() => source.nextInt(1, 6)).toThrow();
  });

  it("does not consume invalid values", () => {
    const source = new SequenceRandomSource([12]);

    expect(() => source.nextInt(1, 10)).toThrow();
    expect(source.remaining).toBe(1);
  });

  it("copies its supplied sequence", () => {
    const values = [4];
    const source = new SequenceRandomSource(values);

    values[0] = 6;

    expect(source.nextInt(1, 6)).toBe(4);
  });
});

describe("DiceEngine", () => {
  it("rolls a single d10", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([7]),
    );

    expect(engine.rollD10().total).toBe(7);
  });

  it("rolls a single d6", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([4]),
    );

    expect(engine.rollD6().total).toBe(4);
  });

  it("preserves individual dice results", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([4, 6, 3]),
    );

    const result = engine.roll({
      count: 3,
      sides: 6,
    });

    expect(result.rolls).toEqual([4, 6, 3]);
    expect(result.subtotal).toBe(13);
    expect(result.total).toBe(13);
  });

  it("applies a positive modifier", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([7]),
    );

    const result = engine.roll({
      count: 1,
      sides: 10,
      modifier: 5,
    });

    expect(result.subtotal).toBe(7);
    expect(result.modifier).toBe(5);
    expect(result.total).toBe(12);
  });

  it("applies a negative modifier", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([7]),
    );

    const result = engine.roll({
      count: 1,
      sides: 10,
      modifier: -2,
    });

    expect(result.total).toBe(5);
  });

  it("allows negative totals", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([1]),
    );

    const result = engine.roll({
      count: 1,
      sides: 10,
      modifier: -5,
    });

    expect(result.total).toBe(-4);
  });

  it("defaults to a zero modifier", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([5]),
    );

    expect(engine.rollD6().modifier).toBe(0);
  });

  it("does not automatically explode natural tens", () => {
    const source = new SequenceRandomSource([10, 5]);
    const engine = new DiceEngine(source);

    expect(engine.rollD10().total).toBe(10);
    expect(source.remaining).toBe(1);
  });

  it("does not automatically penalize natural ones", () => {
    const source = new SequenceRandomSource([1, 5]);
    const engine = new DiceEngine(source);

    expect(engine.rollD10().total).toBe(1);
    expect(source.remaining).toBe(1);
  });

  it("preserves multiple sixes in damage rolls", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([6, 2, 6]),
    );

    const result = engine.roll({
      count: 3,
      sides: 6,
    });

    expect(result.rolls).toEqual([6, 2, 6]);
    expect(result.total).toBe(14);
  });

  it("rejects zero dice", () => {
    const engine = new DiceEngine();

    expect(() =>
      engine.roll({ count: 0, sides: 6 }),
    ).toThrow();
  });

  it("rejects negative dice counts", () => {
    const engine = new DiceEngine();

    expect(() =>
      engine.roll({ count: -1, sides: 6 }),
    ).toThrow();
  });

  it("rejects fractional dice counts", () => {
    const engine = new DiceEngine();

    expect(() =>
      engine.roll({ count: 1.5, sides: 6 }),
    ).toThrow();
  });

  it("rejects zero-sided dice", () => {
    const engine = new DiceEngine();

    expect(() =>
      engine.roll({ count: 1, sides: 0 }),
    ).toThrow();
  });

  it("rejects fractional dice sides", () => {
    const engine = new DiceEngine();

    expect(() =>
      engine.roll({ count: 1, sides: 6.5 }),
    ).toThrow();
  });

  it("rejects fractional modifiers", () => {
    const engine = new DiceEngine();

    expect(() =>
      engine.roll({
        count: 1,
        sides: 6,
        modifier: 0.5,
      }),
    ).toThrow();
  });

  it("rejects unsafe maximum totals", () => {
    const engine = new DiceEngine();

    expect(() =>
      engine.roll({
        count: Number.MAX_SAFE_INTEGER,
        sides: 10,
      }),
    ).toThrow();
  });

  it("rejects invalid custom random source results", () => {
    const engine = new DiceEngine({
      nextInt: () => 99,
    });

    expect(() => engine.rollD6()).toThrow();
  });

  it("does not mutate the supplied expression", () => {
    const expression = {
      count: 2,
      sides: 6,
      modifier: 1,
    };

    const engine = new DiceEngine(
      new SequenceRandomSource([3, 4]),
    );

    const result = engine.roll(expression);

    expect(expression).toEqual({
      count: 2,
      sides: 6,
      modifier: 1,
    });

    expect(result.expression).not.toBe(expression);
  });

  it("returns independent result objects", () => {
    const engine = new DiceEngine(
      new SequenceRandomSource([3, 5]),
    );

    const first = engine.rollD6();
    const second = engine.rollD6();

    expect(first.rolls).toEqual([3]);
    expect(second.rolls).toEqual([5]);
    expect(first.rolls).not.toBe(second.rolls);
  });
});