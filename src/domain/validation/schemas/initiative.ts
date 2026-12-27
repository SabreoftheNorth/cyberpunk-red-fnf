
import { z } from "zod";

import type {
  InitiativeModifier,
  InitiativeRollRecord,
  InitiativeEntry,
  InitiativeState,
} from "../../models";

import {
  EntityIdSchema,
  FiniteNumberSchema,
  IntegerSchema,
  NonnegativeIntegerSchema,
} from "./common";

export const InitiativeModifierSchema =
  z.strictObject({
    source: z.string(),

    value: FiniteNumberSchema,
  }) satisfies z.ZodType<InitiativeModifier>;

export const InitiativeRollRecordSchema =
  z.strictObject({
    reflex: IntegerSchema,

    dieResult: IntegerSchema,

    modifiers: z.array(
      InitiativeModifierSchema,
    ),

    total: FiniteNumberSchema,

    mode: z.enum([
      "automatic",
      "manual",
    ]),
  }) satisfies z.ZodType<InitiativeRollRecord>;

export const InitiativeEntrySchema =
  z.strictObject({
    combatantId: EntityIdSchema,

    initialRoll:
      InitiativeRollRecordSchema.nullable(),

    initiativeValue: FiniteNumberSchema,

    tieBreakRolls: z.array(
      InitiativeRollRecordSchema,
    ),

    joinedAtRound:
      NonnegativeIntegerSchema,

    enabled: z.boolean(),

    overrideReason: z.string().optional(),
  }) satisfies z.ZodType<InitiativeEntry>;

export const InitiativeStateSchema =
  z.strictObject({
    status: z.enum([
      "uninitialized",
      "rolling",
      "resolving-ties",
      "ready",
    ]),

    entries: z.array(
      InitiativeEntrySchema,
    ),

    activeCombatantId:
      EntityIdSchema.nullable(),
  }) satisfies z.ZodType<InitiativeState>;
