
import { z } from "zod";

import type {
  HitPointState,
  DeathSaveState,
  StabilizationState,
  HealthState,
  CriticalInjuryInstance,
  EffectDuration,
  StatusEffectInstance,
} from "../../models";

import {
  EntityIdSchema,
  IntegerSchema,
  PositiveIntegerSchema,
  NonnegativeIntegerSchema,
  FiniteNumberSchema,
  TimestampSchema,
} from "./common";

import {
  HitLocationSchema,
} from "./equipment";

import {
  StatModifierSchema,
  SkillModifierSchema,
  CheckModifierSchema,
} from "./character-attributes";

// ==================================================
// HIT POINTS
// ==================================================

export const HitPointStateSchema =
  z.strictObject({
    maximum: PositiveIntegerSchema,

    current: IntegerSchema,

    maximumMode: z.enum([
      "derived",
      "manual",
    ]),
  }) satisfies z.ZodType<HitPointState>;

// ==================================================
// DEATH SAVES
// ==================================================

export const DeathSaveStateSchema =
  z.strictObject({
    basePenalty: NonnegativeIntegerSchema,

    accumulatedPenalty:
      NonnegativeIntegerSchema,

    successfulSaves:
      NonnegativeIntegerSchema,

    failedSaves:
      NonnegativeIntegerSchema,

    lastRoll: IntegerSchema.nullable(),

    lastResult: z.enum([
      "success",
      "failure",
    ]).nullable(),
  }) satisfies z.ZodType<DeathSaveState>;

// ==================================================
// STABILIZATION
// ==================================================

export const StabilizationStateSchema =
  z.strictObject({
    stabilized: z.boolean(),

    stabilizedAt:
      TimestampSchema.optional(),

    unconsciousUntilElapsedSeconds:
      FiniteNumberSchema
        .nonnegative()
        .optional(),
  }) satisfies z.ZodType<StabilizationState>;

// ==================================================
// COMPLETE HEALTH STATE
// ==================================================

export const HealthStateSchema =
  z.strictObject({
    hitPoints: HitPointStateSchema,

    lifeState: z.enum([
      "alive",
      "dead",
    ]),

    consciousness: z.enum([
      "conscious",
      "unconscious",
    ]),

    deathSave: DeathSaveStateSchema,

    stabilization:
      StabilizationStateSchema,
  }) satisfies z.ZodType<HealthState>;

// ==================================================
// CRITICAL INJURIES
// ==================================================

export const CriticalInjuryInstanceSchema =
  z.strictObject({
    id: EntityIdSchema,

    definitionId: EntityIdSchema,

    location: HitLocationSchema,

    side: z.enum([
      "left",
      "right",
      "unspecified",
    ]).optional(),

    treatmentState: z.enum([
      "untreated",
      "quick-fixed",
      "treated",
    ]),

    inflictedByCombatantId:
      EntityIdSchema.optional(),

    interruptedActorId: EntityIdSchema.optional(),
    inflictedAtRound:
      NonnegativeIntegerSchema.optional(),

    inflictedAtElapsedSeconds:
      FiniteNumberSchema
        .nonnegative()
        .optional(),

    quickFixExpiresAtElapsedSeconds:
      FiniteNumberSchema
        .nonnegative()
        .optional(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<CriticalInjuryInstance>;

// ==================================================
// STATUS EFFECT DURATIONS
// ==================================================

export const EffectDurationSchema =
  z.discriminatedUnion("type", [
    z.strictObject({
      type: z.literal("indefinite"),
    }),

    z.strictObject({
      type: z.literal("elapsed-time"),

      expiresAtSeconds:
        FiniteNumberSchema.nonnegative(),
    }),

    z.strictObject({
      type: z.literal("turn-boundary"),

      combatantId: EntityIdSchema,

      boundary: z.enum([
        "start",
        "end",
      ]),

      remainingOccurrences:
        NonnegativeIntegerSchema,
    }),

    z.strictObject({
      type: z.literal("until-event"),

      eventType: z.string(),
    }),
  ]) satisfies z.ZodType<EffectDuration>;

// ==================================================
// ACTIVE STATUS EFFECTS
// ==================================================

export const StatusEffectInstanceSchema =
  z.strictObject({
    id: EntityIdSchema,

    definitionId: EntityIdSchema,

    targetCombatantId: EntityIdSchema,

    sourceCombatantId:
      EntityIdSchema.optional(),

    duration: EffectDurationSchema,

    statModifiers:
      z.array(StatModifierSchema),

    skillModifiers:
      z.array(SkillModifierSchema),

    checkModifiers:
      z.array(CheckModifierSchema),

    appliedAtRound:
      NonnegativeIntegerSchema.optional(),

    appliedAtElapsedSeconds:
      FiniteNumberSchema
        .nonnegative()
        .optional(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<StatusEffectInstance>;
