
import { z } from "zod";

import type {
  CombatClock,
  MoveActionBudget,
  TurnMovementState,
  AttackActionBudget,
  TurnActionState,
  CombatTurnState,
} from "../../models";

import {
  EntityIdSchema,
  NonnegativeIntegerSchema,
} from "./common";

import {
  CombatActionKindSchema,
} from "./actions";

export const CombatClockSchema =
  z.strictObject({
    roundNumber:
      NonnegativeIntegerSchema,

    completedRounds:
      NonnegativeIntegerSchema,

    totalTurnsCompleted:
      NonnegativeIntegerSchema,
  }) satisfies z.ZodType<CombatClock>;

export const MoveActionBudgetSchema =
  z.strictObject({
    grantedSquares:
      NonnegativeIntegerSchema,

    spentSquares:
      NonnegativeIntegerSchema,

    started: z.boolean(),

    closed: z.boolean(),
  }) satisfies z.ZodType<MoveActionBudget>;

export const TurnMovementStateSchema =
  z.strictObject({
    standard: MoveActionBudgetSchema,

    run: MoveActionBudgetSchema.nullable(),
  }) satisfies z.ZodType<TurnMovementState>;

export const AttackActionBudgetSchema =
  z.strictObject({
    spentCapacity:
      NonnegativeIntegerSchema,

    attacksPerformed:
      NonnegativeIntegerSchema,
  }) satisfies z.ZodType<AttackActionBudget>;

export const TurnActionStateSchema =
  z.discriminatedUnion("status", [
    z.strictObject({
      status: z.literal("available"),
    }),

    z.strictObject({
      status: z.literal("attacking"),

      attackBudget:
        AttackActionBudgetSchema,
    }),

    z.strictObject({
      status: z.literal("held"),

      heldActionId: EntityIdSchema,
    }),

    z.strictObject({
      status: z.literal("spent"),

      kind: CombatActionKindSchema,

      attackBudget:
        AttackActionBudgetSchema.optional(),
    }),
  ]) satisfies z.ZodType<TurnActionState>;

export const CombatTurnStateSchema =
  z.strictObject({
    id: EntityIdSchema,

    combatantId: EntityIdSchema,

    roundNumber:
      NonnegativeIntegerSchema,

    stage: z.enum([
      "start",
      "acting",
      "end",
      "completed",
    ]),

    movement: TurnMovementStateSchema,

    action: TurnActionStateSchema,

    startOfTurnResolved: z.boolean(),

    endOfTurnResolved: z.boolean(),
  }) satisfies z.ZodType<CombatTurnState>;
