
import { STAT_KEYS } from "../models";

import type {
  StatKey,
  StatBlock,
  StatState,
  StatModifier,
} from "../models";

// ==================================================
// RESULT TYPES
// ==================================================

export interface EffectiveStatOptions {
  minimum?: number;
  maximum?: number;
  additionalModifiers?: readonly StatModifier[];
}

export interface EffectiveStatResult {
  stat: StatKey;

  baseValue: number;

  modifiers: StatModifier[];

  modifierTotal: number;

  rawValue: number;

  minimum: number | null;
  maximum: number | null;

  limitAdjustment: number;

  effectiveValue: number;
}

export type EffectiveStatBreakdown = Record<
  StatKey,
  EffectiveStatResult
>;

export type EffectiveStatBlockOptions = Partial<
  Record<StatKey, EffectiveStatOptions>
>;

// ==================================================
// VALIDATION
// ==================================================

function validateInteger(
  value: number,
  description: string,
): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(
      `${description} must be a safe integer.`,
    );
  }
}

function validateLimits(
  minimum: number | undefined,
  maximum: number | undefined,
): void {
  if (minimum !== undefined) {
    validateInteger(minimum, "Minimum STAT");
  }

  if (maximum !== undefined) {
    validateInteger(maximum, "Maximum STAT");
  }

  if (
    minimum !== undefined &&
    maximum !== undefined &&
    minimum > maximum
  ) {
    throw new RangeError(
      "Minimum STAT cannot exceed maximum STAT.",
    );
  }
}

// ==================================================
// MODIFIER COLLECTION
// ==================================================

export function collectStatModifiers(
  state: StatState,
  stat: StatKey,
  additionalModifiers: readonly StatModifier[] = [],
): StatModifier[] {
  const modifiers = [
    ...state.modifiers,
    ...additionalModifiers,
  ].filter((modifier) => modifier.stat === stat);

  const ids = new Set<string>();

  for (const modifier of modifiers) {
    if (modifier.id.trim().length === 0) {
      throw new Error(
        "STAT modifier ID cannot be empty.",
      );
    }

    if (ids.has(modifier.id)) {
      throw new Error(
        `Duplicate STAT modifier ID: ${modifier.id}`,
      );
    }

    validateInteger(
      modifier.value,
      "STAT modifier value",
    );

    ids.add(modifier.id);
  }

  return modifiers.map((modifier) => ({
    ...modifier,
  }));
}

// ==================================================
// SINGLE STAT RESOLUTION
// ==================================================

export function resolveEffectiveStat(
  state: StatState,
  stat: StatKey,
  options: EffectiveStatOptions = {},
): EffectiveStatResult {
  const baseValue = state.base[stat];

  validateInteger(baseValue, `Base ${stat}`);

  if (baseValue < 0) {
    throw new RangeError(
      `Base ${stat} cannot be negative.`,
    );
  }

  const {
    minimum,
    maximum,
    additionalModifiers = [],
  } = options;

  validateLimits(minimum, maximum);

  const modifiers = collectStatModifiers(
    state,
    stat,
    additionalModifiers,
  );

  let modifierTotal = 0;

  for (const modifier of modifiers) {
    modifierTotal += modifier.value;

    validateInteger(
      modifierTotal,
      "Combined STAT modifier",
    );
  }

  const rawValue = baseValue + modifierTotal;

  validateInteger(rawValue, "Raw STAT value");

  let effectiveValue = rawValue;

  if (minimum !== undefined) {
    effectiveValue = Math.max(
      minimum,
      effectiveValue,
    );
  }

  if (maximum !== undefined) {
    effectiveValue = Math.min(
      maximum,
      effectiveValue,
    );
  }

  const limitAdjustment =
    effectiveValue - rawValue;

  validateInteger(
    limitAdjustment,
    "STAT limit adjustment",
  );

  return {
    stat,
    baseValue,
    modifiers,
    modifierTotal,
    rawValue,
    minimum: minimum ?? null,
    maximum: maximum ?? null,
    limitAdjustment,
    effectiveValue,
  };
}

// ==================================================
// CONVENIENCE FUNCTIONS
// ==================================================

export function getEffectiveStat(
  state: StatState,
  stat: StatKey,
  options: EffectiveStatOptions = {},
): number {
  return resolveEffectiveStat(
    state,
    stat,
    options,
  ).effectiveValue;
}

// ==================================================
// COMPLETE STAT BLOCK
// ==================================================

export function resolveEffectiveStats(
  state: StatState,
  options: EffectiveStatBlockOptions = {},
): EffectiveStatBreakdown {
  const entries = STAT_KEYS.map((stat) => [
    stat,
    resolveEffectiveStat(
      state,
      stat,
      options[stat],
    ),
  ] as const);

  return Object.fromEntries(
    entries,
  ) as EffectiveStatBreakdown;
}

export function getEffectiveStats(
  state: StatState,
  options: EffectiveStatBlockOptions = {},
): StatBlock {
  const breakdown = resolveEffectiveStats(
    state,
    options,
  );

  const entries = STAT_KEYS.map((stat) => [
    stat,
    breakdown[stat].effectiveValue,
  ] as const);

  return Object.fromEntries(entries) as StatBlock;
}
