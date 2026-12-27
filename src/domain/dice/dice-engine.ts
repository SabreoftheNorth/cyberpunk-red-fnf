import type { DiceExpression } from "../models";

import {
  AutomaticRandomSource,
  type RandomSource,
} from "./random-source";

export interface DiceRollResult {
  expression: DiceExpression;
  rolls: number[];
  subtotal: number;
  modifier: number;
  total: number;
}

export class DiceEngine {
  private readonly randomSource: RandomSource;

  constructor(
    randomSource: RandomSource = new AutomaticRandomSource(),
  ) {
    this.randomSource = randomSource;
  }

  roll(expression: DiceExpression): DiceRollResult {
    const {
      count,
      sides,
      modifier = 0,
    } = expression;

    if (!Number.isSafeInteger(count) || count < 1) {
      throw new RangeError("Invalid dice count.");
    }

    if (!Number.isSafeInteger(sides) || sides < 1) {
      throw new RangeError("Invalid dice sides.");
    }

    if (!Number.isSafeInteger(modifier)) {
      throw new RangeError("Invalid dice modifier.");
    }

    const maximumSubtotal = count * sides;

    if (
      !Number.isSafeInteger(maximumSubtotal) ||
      !Number.isSafeInteger(maximumSubtotal + modifier) ||
      !Number.isSafeInteger(count + modifier)
    ) {
      throw new RangeError("Dice expression exceeds safe limits.");
    }

    const rolls: number[] = [];

    for (let index = 0; index < count; index += 1) {
      const result = this.randomSource.nextInt(1, sides);

      if (
        !Number.isSafeInteger(result) ||
        result < 1 ||
        result > sides
      ) {
        throw new RangeError(
          "Random source returned an invalid die result.",
        );
      }

      rolls.push(result);
    }

    const subtotal = rolls.reduce(
      (sum, value) => sum + value,
      0,
    );

    return {
      expression: { ...expression },
      rolls,
      subtotal,
      modifier,
      total: subtotal + modifier,
    };
  }

  rollDie(sides: number): DiceRollResult {
    return this.roll({
      count: 1,
      sides,
    });
  }

  rollD6(): DiceRollResult {
    return this.rollDie(6);
  }

  rollD10(): DiceRollResult {
    return this.rollDie(10);
  }
}