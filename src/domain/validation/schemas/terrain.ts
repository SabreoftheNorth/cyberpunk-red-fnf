
import { z } from "zod";

import type {
  GridDimensions,
  GridConfiguration,
  GridEdge,
  SpatialBlockingProperties,
  TerrainHazard,
  TerrainTile,
  TerrainLayer,
} from "../../models";

import {
  EntityIdSchema,
  GridPositionSchema,
  PositiveIntegerSchema,
  FiniteNumberSchema,
} from "./common";

// ==================================================
// GRID
// ==================================================

export const GridDimensionsSchema =
  z.strictObject({
    columns: PositiveIntegerSchema,
    rows: PositiveIntegerSchema,
  }) satisfies z.ZodType<GridDimensions>;

export const GridConfigurationSchema =
  z.strictObject({
    dimensions: GridDimensionsSchema,

    cellSize: FiniteNumberSchema.positive(),

    movementMode: z.enum([
      "four-directional",
      "eight-directional",
    ]),
  }) satisfies z.ZodType<GridConfiguration>;

export const GridEdgeSchema =
  z.strictObject({
    from: GridPositionSchema,
    to: GridPositionSchema,
  }) satisfies z.ZodType<GridEdge>;

// ==================================================
// SPATIAL BLOCKING
// ==================================================

export const SpatialBlockingPropertiesSchema =
  z.strictObject({
    blocksMovement: z.boolean(),

    blocksVision: z.boolean(),

    blocksAttacks: z.boolean(),
  }) satisfies z.ZodType<SpatialBlockingProperties>;

export const BlockingOverrideSchema =
  SpatialBlockingPropertiesSchema.partial();

// ==================================================
// TERRAIN HAZARDS
// ==================================================

export const TerrainHazardSchema =
  z.strictObject({
    type: z.enum([
      "fire",
      "electricity",
      "radiation",
      "poison",
      "extreme-temperature",
      "falling",
      "custom",
    ]),

    ruleHandlerId:
      EntityIdSchema.optional(),

    description: z.string().optional(),
  }) satisfies z.ZodType<TerrainHazard>;

// ==================================================
// TERRAIN TILES
// ==================================================

export const TerrainTileSchema =
  z.strictObject({
    position: GridPositionSchema,

    terrainDefinitionId: EntityIdSchema,

    elevation: FiniteNumberSchema,

    blockingOverride:
      BlockingOverrideSchema.optional(),

    movementCostOverride:
      FiniteNumberSchema
        .nonnegative()
        .optional(),

    additionalHazards:
      z.array(TerrainHazardSchema).optional(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<TerrainTile>;

export const TerrainLayerSchema =
  z.strictObject({
    defaultTerrainDefinitionId:
      EntityIdSchema,

    tiles: z.array(TerrainTileSchema),
  }) satisfies z.ZodType<TerrainLayer>;
