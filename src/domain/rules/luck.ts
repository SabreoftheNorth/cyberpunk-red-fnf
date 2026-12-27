
import type {
  LuckState,
  RuleReference,
} from "../models";

// ==================================================
// OFFICIAL REFERENCES
// ==================================================

export const LUCK_RULE_REFERENCE:
  RuleReference = {
    book: "Cyberpunk RED Core Rulebook",
    pages: [72, 130, 412],
    section: "Using Your LUCK",
  };

// ==================================================
// TYPES
// ==================================================

export type LuckExpenditureTiming =
  | "before-roll"
  | "after-roll";

export type LuckExpenditureFailureReason =
  | "invalid-pool"
  | "invalid-amount"
  | "already-rolled"
  | "luck-unavailable"
  | "insufficient-luck";

export interface LuckExpenditureSuccess {
  success: true;

  pointsSpent: number;

  bonus: number;

  previousState: LuckState;

  nextState: LuckState;
}

export interface LuckExpenditureFailure {
  success: false;

  reason: LuckExpenditureFailureReason;

  message: string;
}

export type LuckExpenditureResult =
  | LuckExpenditureSuccess
  | LuckExpenditureFailure;

// ==================================================
// POOL VALIDATION
// ==================================================

function isNonnegativeInteger(
  value: number,
): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

export function isValidLuckState(
  state: LuckState,
): boolean {
  return (
    typeof state.available === "boolean" &&
    isNonnegativeInteger(state.maximum) &&
    isNonnegativeInteger(state.remaining) &&
    state.remaining <= state.maximum
  );
}

function assertValidLuckState(
  state: LuckState,
): void {
  if (!isValidLuckState(state)) {
    throw new RangeError(
      "Invalid LUCK Pool state.",
    );
  }
}

// ==================================================
// AVAILABLE LUCK
// ==================================================

export function getAvailableLuck(
  state: LuckState,
): number {
  assertValidLuckState(state);

  return state.available
    ? state.remaining
    : 0;
}

// ==================================================
// EXPENDITURE
// ==================================================

export function resolveLuckExpenditure(
  state: LuckState,
  points: number,
  timing: LuckExpenditureTiming,
): LuckExpenditureResult {
  if (!isValidLuckState(state)) {
    return {
      success: false,
      reason: "invalid-pool",
      message: "The LUCK Pool is invalid.",
    };
  }

  if (!isNonnegativeInteger(points)) {
    return {
      success: false,
      reason: "invalid-amount",
      message:
        "LUCK expenditure must be a nonnegative integer.",
    };
  }

  if (timing !== "before-roll") {
    return {
      success: false,
      reason: "already-rolled",
      message:
        "LUCK must be declared before rolling.",
    };
  }

  if (points > 0 && !state.available) {
    return {
      success: false,
      reason: "luck-unavailable",
      message:
        "This character does not have available LUCK.",
    };
  }

  if (points > state.remaining) {
    return {
      success: false,
      reason: "insufficient-luck",
      message:
        "Not enough LUCK Points remain.",
    };
  }

  return {
    success: true,

    pointsSpent: points,

    bonus: points,

    previousState: {
      ...state,
    },

    nextState: {
      ...state,
      remaining: state.remaining - points,
    },
  };
}

// ==================================================
// SESSION RESET
// ==================================================

export function resetLuckForSession(
  state: LuckState,
): LuckState {
  assertValidLuckState(state);

  return {
    ...state,

    remaining: state.available
      ? state.maximum
      : 0,
  };
}
