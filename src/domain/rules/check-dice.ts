
import { DiceEngine } from "../dice";

import {
  resolveCriticalRoll,
  rollCriticalD10,
  type CriticalRollResult,
} from "./critical-roll";

export type CheckDiceSource =
  | "automatic"
  | "manual";

export interface CheckDiceRecord {
  source: CheckDiceSource;

  roll: CriticalRollResult;
}

export type CheckDiceProvider =
  () => CheckDiceRecord;

// Automatic dice provider.

export function createAutomaticCheckDice(
  engine: DiceEngine = new DiceEngine(),
): CheckDiceProvider {
  return () => ({
    source: "automatic",

    roll: rollCriticalD10(engine),
  });
}

// Manual dice provider.
//
// The callback is invoked only after the
// check has passed pre-roll validation.

export interface ManualCheckDiceInput {
  initialRoll: number;

  additionalRoll?: number | null;
}

export function createManualCheckDice(
  readDice: () => ManualCheckDiceInput,
): CheckDiceProvider {
  return () => {
    const input = readDice();

    return {
      source: "manual",

      roll: resolveCriticalRoll(
        input.initialRoll,
        input.additionalRoll ?? null,
      ),
    };
  };
}

// Validate the provenance of a supplied roll.

export function validateCheckDiceRecord(
  record: CheckDiceRecord,
): CheckDiceRecord {
  if (
    record.source !== "automatic" &&
    record.source !== "manual"
  ) {
    throw new Error(
      "Unknown check dice source.",
    );
  }

  const expected = resolveCriticalRoll(
    record.roll.initialRoll,
    record.roll.additionalRoll,
  );

  if (
    record.roll.total !== expected.total ||
    record.roll.adjustment !==
      expected.adjustment ||
    record.roll.classification !==
      expected.classification
  ) {
    throw new Error(
      "Inconsistent critical roll record.",
    );
  }

  return {
    source: record.source,
    roll: expected,
  };
}
