
import type { RuleReference } from "../models";

import { DiceEngine } from "../dice";

// ==================================================
// RULEBOOK REFERENCE
// ==================================================

export const CRITICAL_ROLL_RULE_REFERENCE: RuleReference = {
  book: "Cyberpunk RED Core Rulebook",
  pages: [130],
  section: "Critical Success and Critical Failure",
};

// ==================================================
// RESULT TYPES
// ==================================================

export type CriticalRollClassification =
  | "normal"
  | "critical-success"
  | "critical-failure";

export interface CriticalRollResult {
  initialRoll: number;

  additionalRoll: number | null;

  adjustment: number;

  total: number;

  classification: CriticalRollClassification;
}

// ==================================================
// INPUT VALIDATION
// ==================================================

function validateD10Result(value: number): void {
  if (
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 10
  ) {
    throw new RangeError(
      "A d10 result must be an integer between 1 and 10.",
    );
  }
}

// ==================================================
// CRITICAL ROLL DETECTION
// ==================================================

export function classifyCriticalRoll(
  initialRoll: number,
): CriticalRollClassification {
  validateD10Result(initialRoll);

  if (initialRoll === 10) {
    return "critical-success";
  }

  if (initialRoll === 1) {
    return "critical-failure";
  }

  return "normal";
}

export function requiresAdditionalRoll(
  initialRoll: number,
): boolean {
  return classifyCriticalRoll(initialRoll) !== "normal";
}

// ==================================================
// PURE CRITICAL ROLL RESOLUTION
// ==================================================

export function resolveCriticalRoll(
  initialRoll: number,
  additionalRoll: number | null = null,
): CriticalRollResult {
  const classification =
    classifyCriticalRoll(initialRoll);

  if (classification === "normal") {
    if (additionalRoll !== null) {
      throw new Error(
        "A normal roll does not require an additional die.",
      );
    }

    return {
      initialRoll,
      additionalRoll: null,
      adjustment: 0,
      total: initialRoll,
      classification,
    };
  }

  if (additionalRoll === null) {
    throw new Error(
      "A critical roll requires an additional d10.",
    );
  }

  validateD10Result(additionalRoll);

  const adjustment =
    classification === "critical-success"
      ? additionalRoll
      : -additionalRoll;

  return {
    initialRoll,
    additionalRoll,
    adjustment,
    total: initialRoll + adjustment,
    classification,
  };
}

// ==================================================
// DICE ENGINE INTEGRATION
// ==================================================

export function rollCriticalD10(
  engine: DiceEngine = new DiceEngine(),
): CriticalRollResult {
  const initialRoll = engine.rollD10().total;

  const additionalRoll =
    requiresAdditionalRoll(initialRoll)
      ? engine.rollD10().total
      : null;

  return resolveCriticalRoll(
    initialRoll,
    additionalRoll,
  );
}
