
import type {
  CheckModifier,
  RuleReference,
} from "../models";

// ==================================================
// OFFICIAL REFERENCES
// ==================================================

export const CHECK_MODIFIER_RULE_REFERENCE:
  RuleReference = {
    book: "Cyberpunk RED Core Rulebook",
    pages: [130],
    section: "Skill Check Modifiers",
  };

// ==================================================
// CHECK CONTEXT
// ==================================================

export type CheckContextKind =
  | "skill-check"
  | "ranged-attack"
  | "melee-attack"
  | "initiative"
  | "death-save"
  | "custom";

export interface CheckContext {
  kind: CheckContextKind;

  isAction: boolean;

  activeConditionHandlerIds?: readonly string[];

  excludedModifierIds?: readonly string[];

  customScopeEnabled?: boolean;
}

// ==================================================
// BONUS INPUTS
// ==================================================

export interface ComplementarySkillBonus {
  id: string;
  source: string;
  approved: boolean;
  consumed: boolean;
}

export interface ExtraTimeInput {
  normalSeconds: number;
  actualSeconds: number;
  approved: boolean;
}

export interface CheckModifierOptions {
  additionalModifiers?: readonly CheckModifier[];

  complementaryBonuses?:
    readonly ComplementarySkillBonus[];

  extraTime?: ExtraTimeInput;
}

// ==================================================
// RESULT TYPES
// ==================================================

export type ModifierExclusionReason =
  | "scope-mismatch"
  | "condition-inactive"
  | "already-included";

export interface ExcludedCheckModifier {
  modifier: CheckModifier;
  reason: ModifierExclusionReason;
}

export interface ComplementaryBonusResult {
  value: number;
  selectedBonusId: string | null;
  eligibleBonusIds: string[];
}

export interface CheckModifierResult {
  appliedModifiers: CheckModifier[];

  excludedModifiers: ExcludedCheckModifier[];

  ordinaryModifierTotal: number;

  complementaryBonus: ComplementaryBonusResult;

  extraTimeBonus: number;

  total: number;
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

function validateId(
  id: string,
  label: string,
): void {
  if (!id.trim()) {
    throw new Error(
      `${label} ID cannot be empty.`,
    );
  }
}

function isSkillCheckContext(
  context: CheckContext,
): boolean {
  return (
    context.kind === "skill-check" ||
    context.kind === "ranged-attack" ||
    context.kind === "melee-attack"
  );
}

// ==================================================
// MODIFIER SCOPE MATCHING
// ==================================================

export function matchesCheckScope(
  modifier: CheckModifier,
  context: CheckContext,
): boolean {
  switch (modifier.scope) {
    case "all-actions":
      return context.isAction;

    case "attack":
      return (
        context.kind === "ranged-attack" ||
        context.kind === "melee-attack"
      );

    case "ranged-attack":
      return context.kind === "ranged-attack";

    case "melee-attack":
      return context.kind === "melee-attack";

    case "skill-check":
      return isSkillCheckContext(context);

    case "initiative":
      return context.kind === "initiative";

    case "death-save":
      return context.kind === "death-save";

    case "custom":
      return (
        context.kind === "custom" &&
        context.customScopeEnabled === true
      );

    default:
      return false;
  }
}

// ==================================================
// COMPLEMENTARY SKILL BONUS
// ==================================================

export function resolveComplementaryBonus(
  bonuses: readonly ComplementarySkillBonus[],
): ComplementaryBonusResult {
  const ids = new Set<string>();

  for (const bonus of bonuses) {
    validateId(
      bonus.id,
      "Complementary bonus",
    );

    if (ids.has(bonus.id)) {
      throw new Error(
        `Duplicate complementary bonus ID: ${bonus.id}`,
      );
    }

    ids.add(bonus.id);
  }

  const eligible = bonuses.filter(
    (bonus) =>
      bonus.approved &&
      !bonus.consumed,
  );

  return {
    value: eligible.length > 0 ? 1 : 0,

    selectedBonusId:
      eligible[0]?.id ?? null,

    eligibleBonusIds:
      eligible.map((bonus) => bonus.id),
  };
}

// ==================================================
// EXTRA TIME BONUS
// ==================================================

export function resolveExtraTimeBonus(
  input: ExtraTimeInput,
): number {
  const {
    normalSeconds,
    actualSeconds,
    approved,
  } = input;

  if (
    !Number.isFinite(normalSeconds) ||
    normalSeconds <= 0
  ) {
    throw new RangeError(
      "Normal duration must be finite and positive.",
    );
  }

  if (
    !Number.isFinite(actualSeconds) ||
    actualSeconds < 0
  ) {
    throw new RangeError(
      "Actual duration must be finite and nonnegative.",
    );
  }

  if (!approved) {
    return 0;
  }

  return actualSeconds / normalSeconds >= 4
    ? 1
    : 0;
}

// ==================================================
// CHECK MODIFIER AGGREGATION
// ==================================================

export function resolveCheckModifiers(
  context: CheckContext,
  modifiers: readonly CheckModifier[],
  options: CheckModifierOptions = {},
): CheckModifierResult {
  const candidates = [
    ...modifiers,
    ...(options.additionalModifiers ?? []),
  ];

  const activeConditions = new Set(
    context.activeConditionHandlerIds ?? [],
  );

  const excludedIds = new Set(
    context.excludedModifierIds ?? [],
  );

  const seenIds = new Set<string>();

  const appliedModifiers: CheckModifier[] = [];

  const excludedModifiers:
    ExcludedCheckModifier[] = [];

  let ordinaryModifierTotal = 0;

  for (const candidate of candidates) {
    validateId(
      candidate.id,
      "Check modifier",
    );

    validateInteger(
      candidate.value,
      "Check modifier value",
    );

    if (seenIds.has(candidate.id)) {
      throw new Error(
        `Duplicate check modifier ID: ${candidate.id}`,
      );
    }

    seenIds.add(candidate.id);

    const modifier = { ...candidate };

    let reason:
      ModifierExclusionReason | null = null;

    if (!matchesCheckScope(modifier, context)) {
      reason = "scope-mismatch";
    } else if (
      modifier.conditionHandlerId !== undefined &&
      !activeConditions.has(
        modifier.conditionHandlerId,
      )
    ) {
      reason = "condition-inactive";
    } else if (
      excludedIds.has(modifier.id)
    ) {
      reason = "already-included";
    }

    if (reason !== null) {
      excludedModifiers.push({
        modifier,
        reason,
      });

      continue;
    }

    appliedModifiers.push(modifier);

    ordinaryModifierTotal += modifier.value;

    validateInteger(
      ordinaryModifierTotal,
      "Combined check modifiers",
    );
  }

  // These bonuses belong to eligible Skill Checks,
  // not initiative or Death Saves.

  const complementaryBonus =
    isSkillCheckContext(context)
      ? resolveComplementaryBonus(
          options.complementaryBonuses ?? [],
        )
      : {
          value: 0,
          selectedBonusId: null,
          eligibleBonusIds: [],
        };

  const extraTimeBonus =
    isSkillCheckContext(context) &&
    options.extraTime !== undefined
      ? resolveExtraTimeBonus(
          options.extraTime,
        )
      : 0;

  const total =
    ordinaryModifierTotal +
    complementaryBonus.value +
    extraTimeBonus;

  validateInteger(
    total,
    "Final check modifier total",
  );

  return {
    appliedModifiers,
    excludedModifiers,
    ordinaryModifierTotal,
    complementaryBonus,
    extraTimeBonus,
    total,
  };
}

// ==================================================
// CONVENIENCE FUNCTION
// ==================================================

export function getCheckModifierTotal(
  context: CheckContext,
  modifiers: readonly CheckModifier[],
  options: CheckModifierOptions = {},
): number {
  return resolveCheckModifiers(
    context,
    modifiers,
    options,
  ).total;
}
