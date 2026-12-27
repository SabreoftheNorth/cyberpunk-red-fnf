
import type {
  RuleReference,
  StatState,
  StatKey,
  SkillDefinition,
  SkillEntry,
  SkillBlock,
  SkillModifier,
} from "../models";

import {
  resolveEffectiveStat,
  type EffectiveStatOptions,
  type EffectiveStatResult,
} from "./effective-stats";

// ==================================================
// OFFICIAL REFERENCES
// ==================================================

export const SKILL_BASE_RULE_REFERENCE: RuleReference = {
  book: "Cyberpunk RED Core Rulebook",
  pages: [128, 130, 412],
  section: "Skill Bases and NPC Skill Bases",
};

// ==================================================
// RESULT TYPES
// ==================================================

export type SkillBaseMode =
  | "level"
  | "base"
  | "untrained";

export interface SkillBaseOptions {
  specialization?: string;

  statOptions?: EffectiveStatOptions;

  skillModifiers?: readonly SkillModifier[];

  additionalSkillModifiers?: readonly SkillModifier[];
}

export interface SkillBaseResult {
  skillId: string;
  specialization: string | null;

  mode: SkillBaseMode;

  stat: StatKey;
  statResult: EffectiveStatResult;

  skillLevel: number | null;

  recordedBase: number | null;
  referenceStatValue: number | null;

  statAdjustment: number;

  baseBeforeModifiers: number;

  appliedModifiers: SkillModifier[];

  excludedModifierIds: string[];

  modifierTotal: number;

  finalBase: number;
}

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

function validateSpecialization(
  definition: SkillDefinition,
  specialization: string | undefined,
): void {
  if (
    definition.requiresSpecialization &&
    !specialization?.trim()
  ) {
    throw new Error(
      `Skill ${definition.name} requires a specialization.`,
    );
  }

  if (
    !definition.requiresSpecialization &&
    specialization !== undefined
  ) {
    throw new Error(
      `Skill ${definition.name} does not use specializations.`,
    );
  }
}

// ==================================================
// SKILL ENTRY LOOKUP
// ==================================================

export function findSkillEntry(
  skills: readonly SkillEntry[],
  skillId: string,
  specialization?: string,
): SkillEntry | undefined {
  const matches = skills.filter(
    (entry) =>
      entry.skillId === skillId &&
      entry.specialization === specialization,
  );

  if (matches.length > 1) {
    throw new Error(
      `Duplicate skill entry: ${skillId}`,
    );
  }

  return matches[0];
}

// ==================================================
// SKILL MODIFIER COLLECTION
// ==================================================

export function collectSkillModifiers(
  skillId: string,
  specialization: string | undefined,
  modifiers: readonly SkillModifier[],
): SkillModifier[] {
  const applicable = modifiers.filter(
    (modifier) =>
      modifier.skillId === skillId &&
      (
        modifier.specialization === undefined ||
        modifier.specialization === specialization
      ),
  );

  const ids = new Set<string>();

  for (const modifier of applicable) {
    if (!modifier.id.trim()) {
      throw new Error(
        "Skill modifier ID cannot be empty.",
      );
    }

    if (ids.has(modifier.id)) {
      throw new Error(
        `Duplicate skill modifier ID: ${modifier.id}`,
      );
    }

    validateInteger(
      modifier.value,
      "Skill modifier",
    );

    ids.add(modifier.id);
  }

  return applicable.map(
    (modifier) => ({ ...modifier }),
  );
}

// ==================================================
// SKILL BASE RESOLUTION
// ==================================================

export function resolveSkillBase(
  definition: SkillDefinition,
  stats: StatState,
  skills: SkillBlock,
  options: SkillBaseOptions = {},
): SkillBaseResult {
  const {
    specialization,
    statOptions,
    skillModifiers = [],
    additionalSkillModifiers = [],
  } = options;

  validateSpecialization(
    definition,
    specialization,
  );

  const entry = findSkillEntry(
    skills,
    definition.id,
    specialization,
  );

  const statResult = resolveEffectiveStat(
    stats,
    definition.stat,
    statOptions,
  );

  const effectiveStat =
    statResult.effectiveValue;

  let mode: SkillBaseMode = "untrained";

  let skillLevel: number | null = 0;

  let recordedBase: number | null = null;

  let referenceStatValue: number | null = null;

  let statAdjustment = 0;

  let baseBeforeModifiers = effectiveStat;

  const includedModifierIds =
    new Set<string>();

  // ADVANCED CHARACTER

  if (entry?.mode === "level") {
    validateInteger(
      entry.level,
      "Skill Level",
    );

    if (entry.level < 0) {
      throw new RangeError(
        "Skill Level cannot be negative.",
      );
    }

    mode = "level";

    skillLevel = entry.level;

    baseBeforeModifiers =
      effectiveStat + entry.level;
  }

  // PRECALCULATED NPC SKILL BASE

  if (entry?.mode === "base") {
    validateInteger(
      entry.base,
      "Recorded Skill Base",
    );

    mode = "base";

    skillLevel = null;

    recordedBase = entry.base;

    referenceStatValue =
      entry.referenceStatValue ??
      statResult.baseValue;

    validateInteger(
      referenceStatValue,
      "Reference STAT",
    );

    statAdjustment =
      effectiveStat - referenceStatValue;

    validateInteger(
      statAdjustment,
      "STAT adjustment",
    );

    baseBeforeModifiers =
      recordedBase + statAdjustment;

    for (const id of entry.includedModifierIds ?? []) {
      if (!id.trim()) {
        throw new Error(
          "Included modifier ID cannot be empty.",
        );
      }

      includedModifierIds.add(id);
    }
  }

  validateInteger(
    baseBeforeModifiers,
    "Skill Base before modifiers",
  );

  // COLLECT APPLICABLE MODIFIERS

  const applicableModifiers =
    collectSkillModifiers(
      definition.id,
      specialization,
      [
        ...skillModifiers,
        ...additionalSkillModifiers,
      ],
    );

  const appliedModifiers =
    applicableModifiers.filter(
      (modifier) =>
        !includedModifierIds.has(modifier.id),
    );

  const excludedModifierIds =
    applicableModifiers
      .filter((modifier) =>
        includedModifierIds.has(modifier.id),
      )
      .map((modifier) => modifier.id);

  let modifierTotal = 0;

  for (const modifier of appliedModifiers) {
    modifierTotal += modifier.value;

    validateInteger(
      modifierTotal,
      "Combined skill modifier",
    );
  }

  const finalBase =
    baseBeforeModifiers + modifierTotal;

  validateInteger(
    finalBase,
    "Final Skill Base",
  );

  return {
    skillId: definition.id,

    specialization:
      specialization ?? null,

    mode,

    stat: definition.stat,
    statResult,

    skillLevel,

    recordedBase,
    referenceStatValue,

    statAdjustment,

    baseBeforeModifiers,

    appliedModifiers,
    excludedModifierIds,

    modifierTotal,

    finalBase,
  };
}

// ==================================================
// CONVENIENCE FUNCTION
// ==================================================

export function getSkillBase(
  definition: SkillDefinition,
  stats: StatState,
  skills: SkillBlock,
  options: SkillBaseOptions = {},
): number {
  return resolveSkillBase(
    definition,
    stats,
    skills,
    options,
  ).finalBase;
}
