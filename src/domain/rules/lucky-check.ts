
import type {
  LuckState,
} from "../models";

import {
  resolveLuckExpenditure,
  type LuckExpenditureSuccess,
  type LuckExpenditureFailure,
} from "./luck";

import {
  calculateCheckTotal,
  resolveDifficultyCheck,
  resolveOpposedCheck,
  type CheckTotalResult,
  type CheckTotalInput,
  type DifficultyCheckResult,
  type OpposedCheckResult,
} from "./check-resolution";

// ==================================================
// INPUTS
// ==================================================

export interface LuckyCheckInput {
  base: number;

  modifierTotal: number;

  luck: LuckState;

  pointsToSpend: number;
}

export type CheckDiceRoller = () => number;

// ==================================================
// RESULTS
// ==================================================

export interface LuckyCheckSuccess {
  success: true;

  expenditure: LuckExpenditureSuccess;

  input: CheckTotalInput;

  check: CheckTotalResult;
}

export type LuckyCheckResult =
  | LuckyCheckSuccess
  | LuckExpenditureFailure;

export interface LuckyDifficultyCheckSuccess {
  success: true;

  expenditure: LuckExpenditureSuccess;

  resolution: DifficultyCheckResult;
}

export type LuckyDifficultyCheckResult =
  | LuckyDifficultyCheckSuccess
  | LuckExpenditureFailure;

export interface LuckyOpposedCheckSuccess {
  success: true;

  attackerExpenditure:
    LuckExpenditureSuccess;

  defenderExpenditure:
    LuckExpenditureSuccess;

  resolution: OpposedCheckResult;
}

export interface LuckyOpposedCheckFailure {
  success: false;

  participant: "attacker" | "defender";

  failure: LuckExpenditureFailure;
}

export type LuckyOpposedCheckResult =
  | LuckyOpposedCheckSuccess
  | LuckyOpposedCheckFailure;

// ==================================================
// INTERNAL HELPERS
// ==================================================

function validatePreparedInput(
  input: LuckyCheckInput,
): void {
  if (!Number.isSafeInteger(input.base)) {
    throw new RangeError(
      "Invalid check base.",
    );
  }

  if (
    !Number.isSafeInteger(
      input.modifierTotal,
    )
  ) {
    throw new RangeError(
      "Invalid check modifier total.",
    );
  }

  if (
    !Number.isSafeInteger(
      input.base + input.modifierTotal,
    )
  ) {
    throw new RangeError(
      "Invalid adjusted check base.",
    );
  }
}

function createRolledInput(
  input: LuckyCheckInput,
  expenditure: LuckExpenditureSuccess,
  rollDice: CheckDiceRoller,
): CheckTotalInput {
  return {
    base: input.base,

    modifierTotal: input.modifierTotal,

    luckBonus: expenditure.bonus,

    diceContribution: rollDice(),
  };
}

// ==================================================
// GENERAL LUCKY CHECK
// ==================================================

export function executeLuckyCheck(
  input: LuckyCheckInput,
  rollDice: CheckDiceRoller,
): LuckyCheckResult {
  validatePreparedInput(input);

  const expenditure =
    resolveLuckExpenditure(
      input.luck,
      input.pointsToSpend,
      "before-roll",
    );

  if (!expenditure.success) {
    return expenditure;
  }

  const rolledInput = createRolledInput(
    input,
    expenditure,
    rollDice,
  );

  return {
    success: true,

    expenditure,

    input: rolledInput,

    check: calculateCheckTotal(
      rolledInput,
    ),
  };
}

// ==================================================
// FIXED DV CHECK
// ==================================================

export function executeLuckyDifficultyCheck(
  input: LuckyCheckInput,
  dv: number,
  rollDice: CheckDiceRoller,
): LuckyDifficultyCheckResult {
  if (!Number.isSafeInteger(dv)) {
    throw new RangeError(
      "Invalid Difficulty Value.",
    );
  }

  const result = executeLuckyCheck(
    input,
    rollDice,
  );

  if (!result.success) {
    return result;
  }

  return {
    success: true,

    expenditure: result.expenditure,

    resolution: resolveDifficultyCheck(
      result.input,
      dv,
    ),
  };
}

// ==================================================
// OPPOSED CHECK
// ==================================================

export function executeLuckyOpposedCheck(
  attacker: LuckyCheckInput,
  defender: LuckyCheckInput,
  rollAttackerDice: CheckDiceRoller,
  rollDefenderDice: CheckDiceRoller,
): LuckyOpposedCheckResult {
  validatePreparedInput(attacker);
  validatePreparedInput(defender);

  // Validate both declarations before either
  // participant rolls.

  const attackerExpenditure =
    resolveLuckExpenditure(
      attacker.luck,
      attacker.pointsToSpend,
      "before-roll",
    );

  if (!attackerExpenditure.success) {
    return {
      success: false,

      participant: "attacker",

      failure: attackerExpenditure,
    };
  }

  const defenderExpenditure =
    resolveLuckExpenditure(
      defender.luck,
      defender.pointsToSpend,
      "before-roll",
    );

  if (!defenderExpenditure.success) {
    return {
      success: false,

      participant: "defender",

      failure: defenderExpenditure,
    };
  }

  const attackerInput =
    createRolledInput(
      attacker,
      attackerExpenditure,
      rollAttackerDice,
    );

  const defenderInput =
    createRolledInput(
      defender,
      defenderExpenditure,
      rollDefenderDice,
    );

  return {
    success: true,

    attackerExpenditure,

    defenderExpenditure,

    resolution: resolveOpposedCheck(
      attackerInput,
      defenderInput,
    ),
  };
}
