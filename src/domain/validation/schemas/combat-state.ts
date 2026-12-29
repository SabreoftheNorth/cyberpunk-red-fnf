
import { z } from "zod";

import type {
  HeldActionTrigger,
  HeldActionState,
  HeldActionResolutionContext,
  GrappleRelationship,
  GrapplingState,
  EncounterCombatState,
} from "../../models";

import {
  EntityIdSchema,
  NonnegativeIntegerSchema,
} from "./common";

import {
  CombatActionIntentSchema,
  OngoingCombatTaskSchema,
} from "./actions";

import {
  InitiativeStateSchema,
} from "./initiative";

import {
  CombatClockSchema,
  CombatTurnStateSchema, TurnActionStateSchema,
} from "./turns";

// Held action triggers.

export const HeldActionTriggerSchema =
  z.discriminatedUnion("type", [
    z.strictObject({
      type: z.literal("initiative-position"),

      initiativePosition:
        NonnegativeIntegerSchema,
    }),

    z.strictObject({
      type: z.literal("event"),

      description: z.string(),

      eventType: z.string().optional(),

      relatedCombatantId:
        EntityIdSchema.optional(),
    }),
  ]) satisfies z.ZodType<HeldActionTrigger>;

// Held action lifecycle.

export const HeldActionStateSchema =
  z.strictObject({
    id: EntityIdSchema,

    ownerCombatantId: EntityIdSchema,

    declaredAtRound:
      NonnegativeIntegerSchema,

    declaredDuringTurnId: EntityIdSchema,

    trigger: HeldActionTriggerSchema,

    intendedAction: CombatActionIntentSchema,

    status: z.enum([
      "waiting",
      "triggered",
      "resolved",
      "forgone",
      "expired",
    ]),

    resolvedDuringTurnId:
      EntityIdSchema.optional(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<HeldActionState>;

export const HeldActionResolutionContextSchema =
  z.strictObject({
    heldActionId: EntityIdSchema,

    attack: z.strictObject({ action: TurnActionStateSchema }).optional(),
    interruptedTurnId:
      EntityIdSchema.nullable(),

    action: CombatActionIntentSchema,
  }) satisfies z.ZodType<HeldActionResolutionContext>;

// Grappling relationships.

export const GrappleRelationshipSchema =
  z.strictObject({
    id: EntityIdSchema,

    attackerId: EntityIdSchema,

    defenderId: EntityIdSchema,

    occupiedHand: z.enum([
      "left",
      "right",
      "other",
      "unspecified",
    ]),

    occupiedLimbId:
      EntityIdSchema.optional(),

    startedAtRound:
      NonnegativeIntegerSchema,

    startedDuringTurnId: EntityIdSchema,

    choke: z.strictObject({
      consecutiveRounds:
        NonnegativeIntegerSchema,

      lastChokedAtRound:
        NonnegativeIntegerSchema.nullable(),
    }),

    usedAsHumanShield: z.boolean(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<GrappleRelationship>;

export const GrapplingStateSchema =
  z.strictObject({
    activeGrapples: z.array(
      GrappleRelationshipSchema,
    ),
  }) satisfies z.ZodType<GrapplingState>;

// Complete encounter combat progression.

export const EncounterCombatStateSchema =
  z.strictObject({
    rangedPending: z.discriminatedUnion("type", [
      z.strictObject({ type: z.literal("damage"), declarationId: EntityIdSchema, targetId: EntityIdSchema,
        count: z.int().min(1).max(5), melee: z.literal(true).optional(), sectionId: EntityIdSchema.optional() }),
      z.strictObject({ type: z.literal("consequences"), declarationId: EntityIdSchema, targetId: EntityIdSchema,
        critical: z.boolean(), mortal: z.boolean(), extra: z.literal(true).optional(), rolled: z.int().min(2).max(12).optional() }),
    ]).optional(),
    clock: CombatClockSchema,

    initiative: InitiativeStateSchema,

    currentTurn:
      CombatTurnStateSchema.nullable(),

    heldActions: z.array(
      HeldActionStateSchema,
    ),

    pendingHeldAction:
      HeldActionResolutionContextSchema
        .nullable(),

    grappling: GrapplingStateSchema,

    ongoingTasks: z.array(
      OngoingCombatTaskSchema,
    ),
  }) satisfies z.ZodType<EncounterCombatState>;
