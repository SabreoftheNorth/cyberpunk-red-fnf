export interface RandomSource {
  nextInt(min: number, max: number): number;
}

export function validateRandomRange(
  min: number,
  max: number,
): void {
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    min > max ||
    !Number.isSafeInteger(max - min + 1)
  ) {
    throw new RangeError("Invalid random number range.");
  }
}

export class AutomaticRandomSource implements RandomSource {
  nextInt(min: number, max: number): number {
    validateRandomRange(min, max);

    return Math.floor(
      Math.random() * (max - min + 1),
    ) + min;
  }
}

export class SequenceRandomSource implements RandomSource {
  private cursor = 0;
  private readonly values: readonly number[];

  constructor(values: readonly number[]) {
    this.values = [...values];
  }

  nextInt(min: number, max: number): number {
    validateRandomRange(min, max);

    if (this.cursor >= this.values.length) {
      throw new Error("Random number sequence exhausted.");
    }

    const value = this.values[this.cursor]!;

    if (
      !Number.isSafeInteger(value) ||
      value < min ||
      value > max
    ) {
      throw new RangeError(
        `Roll ${value} is outside the range ${min}-${max}.`,
      );
    }

    this.cursor += 1;

    return value;
  }

  get remaining(): number {
    return this.values.length - this.cursor;
  }
}