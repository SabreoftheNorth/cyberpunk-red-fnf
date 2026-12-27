
import { z } from "zod";

import { STAT_KEYS } from "../../models";

import type {
  StatBlock,
  StatModifier,
  StatState,
  LuckState,
  HumanityState,
  SkillEntry,
  SkillBlock,
  SkillModifier,
  CheckModifier,
  RoleRank,
  RoleAbilityResource,
  RoleAbilityAllocation,
  RoleState,
} from "../../models";

import {
  EntityIdSchema,
  IntegerSchema,
  FiniteNumberSchema,
  NonnegativeIntegerSchema,
} from "./common";

// ==================================================
// CHARACTER STATISTICS
// ==================================================

export const StatKeySchema = z.enum(STAT_KEYS);

export const StatBlockSchema =
  z.record(
    StatKeySchema,
    NonnegativeIntegerSchema,
  ) satisfies z.ZodType<StatBlock>;

export const StatModifierSchema =
  z.strictObject({
    id: EntityIdSchema,

    stat: StatKeySchema,

    value: IntegerSchema,

    source: z.string(),

    description: z.string().optional(),
  }) satisfies z.ZodType<StatModifier>;

export const StatStateSchema =
  z.strictObject({
    base: StatBlockSchema,

    modifiers: z.array(StatModifierSchema),
  }) satisfies z.ZodType<StatState>;

// ==================================================
// LUCK AND HUMANITY
// ==================================================

export const LuckStateSchema =
  z.strictObject({
    available: z.boolean(),

    maximum: NonnegativeIntegerSchema,

    remaining: NonnegativeIntegerSchema,
  }) satisfies z.ZodType<LuckState>;

export const HumanityStateSchema =
  z.strictObject({
    maximum: NonnegativeIntegerSchema,

    current: IntegerSchema,
  }) satisfies z.ZodType<HumanityState>;

// ==================================================
// SKILLS
// ==================================================

export const SkillEntrySchema =
  z.discriminatedUnion("mode", [
    z.strictObject({
      skillId: EntityIdSchema,

      specialization: z.string().optional(),

      mode: z.literal("level"),

      level: NonnegativeIntegerSchema,
    }),

    z.strictObject({
      skillId: EntityIdSchema,

      specialization: z.string().optional(),

      mode: z.literal("base"),

      base: IntegerSchema,

      includedModifierIds:
        z.array(EntityIdSchema).optional(),

      referenceStatValue:
        IntegerSchema.optional(),

      notes: z.string().optional(),
    }),
  ]) satisfies z.ZodType<SkillEntry>;

export const SkillBlockSchema =
  z.array(SkillEntrySchema) satisfies z.ZodType<SkillBlock>;

export const SkillModifierSchema =
  z.strictObject({
    id: EntityIdSchema,

    skillId: EntityIdSchema,

    specialization: z.string().optional(),

    value: IntegerSchema,

    source: z.string(),

    description: z.string().optional(),
  }) satisfies z.ZodType<SkillModifier>;

// ==================================================
// CHECK MODIFIERS
// ==================================================

export const CheckModifierSchema =
  z.strictObject({
    id: EntityIdSchema,

    scope: z.enum([
      "all-actions",
      "attack",
      "ranged-attack",
      "melee-attack",
      "skill-check",
      "initiative",
      "death-save",
      "custom",
    ]),

    value: IntegerSchema,

    source: z.string(),

    conditionHandlerId:
      EntityIdSchema.optional(),

    description: z.string().optional(),
  }) satisfies z.ZodType<CheckModifier>;

// ==================================================
// ROLE ABILITIES
// ==================================================

export const RoleRankSchema =
  z.strictObject({
    roleId: EntityIdSchema,

    rank: NonnegativeIntegerSchema,
  }) satisfies z.ZodType<RoleRank>;

export const RoleAbilityResourceSchema =
  z.strictObject({
    id: EntityIdSchema,

    roleId: EntityIdSchema,

    name: z.string(),

    current: FiniteNumberSchema,

    maximum: FiniteNumberSchema.optional(),
  }) satisfies z.ZodType<RoleAbilityResource>;

export const RoleAbilityAllocationSchema =
  z.strictObject({
    id: EntityIdSchema,

    roleId: EntityIdSchema,

    abilityId: EntityIdSchema,

    points: NonnegativeIntegerSchema,
  }) satisfies z.ZodType<RoleAbilityAllocation>;

export const RoleStateSchema =
  z.strictObject({
    roles: z.array(RoleRankSchema),

    resources: z.array(
      RoleAbilityResourceSchema,
    ),

    allocations: z.array(
      RoleAbilityAllocationSchema,
    ),
  }) satisfies z.ZodType<RoleState>;
