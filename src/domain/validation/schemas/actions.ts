
import { z } from "zod";

import type {
  CombatActionKind,
  AttackMode,
  ActionTarget,
  CombatActionIntent,
  OngoingCombatTask,
} from "../../models";

import {
  EntityIdSchema,
  GridPositionSchema,
  FiniteNumberSchema,
} from "./common";

export const CombatActionKindSchema =
  z.enum([
    "move",
    "attack",
    "choke",
    "equip-shield",
    "drop-shield",
    "enter-vehicle",
    "get-up",
    "grab",
    "hold-action",
    "human-shield",
    "reload",
    "clear-malfunction",
    "run",
    "start-vehicle",
    "stabilize",
    "throw",
    "net-actions",
    "use-object",
    "use-skill",
    "vehicle-maneuver",
    "custom",
  ]) satisfies z.ZodType<CombatActionKind>;

export const AttackModeSchema =
  z.enum([
    "single-shot",
    "melee",
    "autofire",
    "suppressive-fire",
    "shotgun-shell",
    "explosive",
    "custom",
  ]) satisfies z.ZodType<AttackMode>;

export const SingleActionTargetSchema =
  z.discriminatedUnion("type", [
    z.strictObject({
      type: z.literal("combatant"),

      combatantId: EntityIdSchema,
    }),

    z.strictObject({
      type: z.literal("object"),

      objectId: EntityIdSchema,

      sectionId: EntityIdSchema.optional(),
    }),

    z.strictObject({
      type: z.literal("position"),

      position: GridPositionSchema,
    }),

    z.strictObject({
      type: z.literal("self"),
    }),
  ]);

export const ActionTargetSchema =
  z.discriminatedUnion("type", [
    ...SingleActionTargetSchema.options,
    z.strictObject({
      type: z.literal("area"),

      positions: z.array(GridPositionSchema),
    }),

    z.strictObject({
      type: z.literal("none"),
    }),
  ]) satisfies z.ZodType<ActionTarget>;

export const CombatActionIntentSchema =
  z.strictObject({
    id: EntityIdSchema,

    actorId: EntityIdSchema,

    kind: CombatActionKindSchema,

    target: ActionTargetSchema,

    reservedWeapons: z.array(EntityIdSchema).min(1).max(2).optional(),
    attackMode: AttackModeSchema.optional(),

    equipmentInstanceId:
      EntityIdSchema.optional(),

    skillId: EntityIdSchema.optional(),
    specialization: EntityIdSchema.optional(),

    customHandlerId:
      EntityIdSchema.optional(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<CombatActionIntent>;

export const OngoingCombatTaskSchema =
  z.strictObject({
    id: EntityIdSchema,

    actorId: EntityIdSchema,

    action: CombatActionIntentSchema,

    requiredSeconds: FiniteNumberSchema,

    investedSeconds: FiniteNumberSchema,
    lastInvestedTurnId: EntityIdSchema.optional(),

    status: z.enum([
      "in-progress",
      "completed",
      "cancelled",
    ]),
  }) satisfies z.ZodType<OngoingCombatTask>;
