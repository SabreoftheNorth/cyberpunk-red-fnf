
import type { RuleReference } from "../models";

import type {
  SkillBaseResult,
} from "./skill-base";

import type {
  CheckModifierResult,
} from "./check-modifiers";

// ==================================================
// OFFICIAL REFERENCES
// ==================================================

export const CHECK_RESOLUTION_RULE_REFERENCE:
  RuleReference = {
    book: "Cyberpunk RED Core Rulebook",
    pages: [128, 129, 130],
    section: "Skill Check Resolution",
  };

// ==================================================
// CHECK INPUTS
// ==================================================

export interface CheckTotalInput {
  base: number;

  modifierTotal: number;

  diceContribution: number;

  luckBonus?: number;
}

export interface ResolvedSkillCheckInput {
  skillBase: SkillBaseResult;

  modifiers: CheckModifierResult;

  diceContribution: number;

  luckBonus?: number;
}

// ==================================================
// RESULT TYPES
// ==================================================

export interface CheckTotalResult {
  base: number;

  modifierTotal: number;

  adjustedBase: number;

  diceContribution: number;

  luckBonus: number;

  total: number;
}

export type CheckOutcome =
  | "success"
  | "failure";

export interface DifficultyCheckResult {
  kind: "difficulty";

  check: CheckTotalResult;

  dv: number;

  margin: number;

  tied: boolean;

  success: boolean;

  outcome: CheckOutcome;
}

export interface OpposedCheckResult {
  kind: "opposed";

  attacker: CheckTotalResult;

  defender: CheckTotalResult;

  dv: number;

  margin: number;

  tied: boolean;

  success: boolean;

  outcome: CheckOutcome;

  winner: "attacker" | "defender";
}

export type CheckResolutionResult =
  | DifficultyCheckResult
  | OpposedCheckResult;

// ==================================================
// VALIDATION
// ==================================================

function validateInteger(
  value: number,
  label: string,
): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(
      `${label} must be a safe integer.`,
    );
  }
}

function validateDiceContribution(
  value: number,
): void {
  validateInteger(
    value,
    "Dice contribution",
  );

  // Possible contributions from a standard
  // RED Skill Check:
  //
  // Critical Failure: -9 through 0
  // Ordinary roll:     2 through 9
  // Critical Success: 11 through 20

  const criticalFailure =
    value >= -9 && value <= 0;

  const ordinary =
    value >= 2 && value <= 9;

  const criticalSuccess =
    value >= 11 && value <= 20;

  if (
    !criticalFailure &&
    !ordinary &&
    !criticalSuccess
  ) {
    throw new RangeError(
      "Invalid RED Skill Check dice contribution.",
    );
  }
}

// ==================================================
// CHECK TOTAL
// ==================================================


export function calculateCheckTotal(
  input: CheckTotalInput,
): CheckTotalResult {
  const {
    base,
    modifierTotal,
    diceContribution,
    luckBonus = 0,
  } = input;

  validateInteger(
    base,
    "Check base",
  );

  validateInteger(
    modifierTotal,
    "Check modifier total",
  );

  validateDiceContribution(
    diceContribution,
  );

  validateInteger(
    luckBonus,
    "LUCK bonus",
  );

  if (luckBonus < 0) {
    throw new RangeError(
      "LUCK bonus cannot be negative.",
    );
  }

  const adjustedBase =
    base + modifierTotal;

  validateInteger(
    adjustedBase,
    "Adjusted check base",
  );

  const subtotal =
    adjustedBase + diceContribution;

  validateInteger(
    subtotal,
    "Check subtotal",
  );

  const total =
    subtotal + luckBonus;

  validateInteger(
    total,
    "Final check total",
  );

  return {
    base,
    modifierTotal,
    adjustedBase,
    diceContribution,
    luckBonus,
    total,
  };
}


// ==================================================
// FIXED DIFFICULTY CHECK
// ==================================================

export function resolveDifficultyCheck(
  input: CheckTotalInput,
  dv: number,
): DifficultyCheckResult {
  validateInteger(
    dv,
    "Difficulty Value",
  );

  const check =
    calculateCheckTotal(input);

  const margin =
    check.total - dv;

  validateInteger(
    margin,
    "Check margin",
  );

  const success = margin > 0;

  return {
    kind: "difficulty",
    check,
    dv,
    margin,
    tied: margin === 0,
    success,
    outcome:
      success ? "success" : "failure",
  };
}

// ==================================================
// OPPOSED CHECK
// ==================================================

export function resolveOpposedCheck(
  attackerInput: CheckTotalInput,
  defenderInput: CheckTotalInput,
): OpposedCheckResult {
  const attacker =
    calculateCheckTotal(attackerInput);

  const defender =
    calculateCheckTotal(defenderInput);

  const dv = defender.total;

  const margin =
    attacker.total - defender.total;

  validateInteger(
    margin,
    "Opposed check margin",
  );

  const success = margin > 0;

  return {
    kind: "opposed",
    attacker,
    defender,
    dv,
    margin,
    tied: margin === 0,
    success,
    outcome:
      success ? "success" : "failure",
    winner:
      success ? "attacker" : "defender",
  };
}

// ==================================================
// SKILL BASE AND MODIFIER INTEGRATION
// ==================================================

export function createSkillCheckInput(
  input: ResolvedSkillCheckInput,
): CheckTotalInput {
  return {
    base: input.skillBase.finalBase,

    modifierTotal: input.modifiers.total,

    diceContribution:
      input.diceContribution,

    ...(input.luckBonus !== undefined
      ? { luckBonus: input.luckBonus }
      : {}),
  };
}

export function resolveSkillDifficultyCheck(
  input: ResolvedSkillCheckInput,
  dv: number,
): DifficultyCheckResult {
  return resolveDifficultyCheck(
    createSkillCheckInput(input),
    dv,
  );
}

export function resolveOpposedSkillCheck(
  attacker: ResolvedSkillCheckInput,
  defender: ResolvedSkillCheckInput,
): OpposedCheckResult {
  return resolveOpposedCheck(
    createSkillCheckInput(attacker),
    createSkillCheckInput(defender),
  );
}
