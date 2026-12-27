
import { z } from "zod";

import type {
  CoverHitPointState,
  CoverSectionState,
  BattlefieldObjectPlacement,
  BattlefieldObjectSection,
  DoorState,
  BattlefieldObjectState,
  BattlefieldObject,
  BattlefieldObjectLayer,
} from "../../models";

import {
  EntityIdSchema,
  GridPositionSchema,
  NonnegativeIntegerSchema,
  FiniteNumberSchema,
} from "./common";

import {
  GridEdgeSchema,
  BlockingOverrideSchema,
} from "./terrain";

// ==================================================
// DESTRUCTIBLE COVER
// ==================================================

export const CoverHitPointStateSchema =
  z.strictObject({
    maximum: NonnegativeIntegerSchema,

    current: NonnegativeIntegerSchema,
  }) satisfies z.ZodType<CoverHitPointState>;

export const CoverSectionStateSchema =
  z.strictObject({
    id: EntityIdSchema,

    definitionId: EntityIdSchema,

    hitPoints: CoverHitPointStateSchema,

    notes: z.string().optional(),
  }) satisfies z.ZodType<CoverSectionState>;

// ==================================================
// OBJECT PLACEMENT
// ==================================================

export const BattlefieldObjectPlacementSchema =
  z.discriminatedUnion("type", [
    z.strictObject({
      type: z.literal("cell"),

      position: GridPositionSchema,
    }),

    z.strictObject({
      type: z.literal("edge"),

      edge: GridEdgeSchema,
    }),
  ]) satisfies z.ZodType<BattlefieldObjectPlacement>;

// ==================================================
// OBJECT SECTIONS
// ==================================================

export const BattlefieldObjectSectionSchema =
  z.strictObject({
    id: EntityIdSchema,

    placement:
      BattlefieldObjectPlacementSchema,

    cover:
      CoverSectionStateSchema.nullable(),

    blockingOverride:
      BlockingOverrideSchema.optional(),
  }) satisfies z.ZodType<BattlefieldObjectSection>;

// ==================================================
// DOOR STATE
// ==================================================

export const DoorStateSchema =
  z.strictObject({
    position: z.enum([
      "open",
      "closed",
    ]),

    lockState: z.enum([
      "unlocked",
      "locked",
      "jammed",
    ]),
  }) satisfies z.ZodType<DoorState>;

// ==================================================
// GENERAL OBJECT STATE
// ==================================================

export const BattlefieldObjectStateSchema =
  z.strictObject({
    door: DoorStateSchema.optional(),

    disabled: z.boolean().optional(),

    customState: z.record(
      z.string(),

      z.union([
        z.string(),
        FiniteNumberSchema,
        z.boolean(),
        z.null(),
      ]),
    ).optional(),
  }) satisfies z.ZodType<BattlefieldObjectState>;

// ==================================================
// COMPLETE BATTLEFIELD OBJECT
// ==================================================

export const BattlefieldObjectSchema =
  z.strictObject({
    id: EntityIdSchema,

    definitionId: EntityIdSchema,

    anchor: GridPositionSchema,

    rotation: z.union([
      z.literal(0),
      z.literal(90),
      z.literal(180),
      z.literal(270),
    ]),

    sections:
      z.array(BattlefieldObjectSectionSchema),

    state: BattlefieldObjectStateSchema,

    label: z.string().optional(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<BattlefieldObject>;

export const BattlefieldObjectLayerSchema =
  z.strictObject({
    objects: z.array(BattlefieldObjectSchema),
  }) satisfies z.ZodType<BattlefieldObjectLayer>;
