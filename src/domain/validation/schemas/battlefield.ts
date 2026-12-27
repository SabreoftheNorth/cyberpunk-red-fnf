
import { z } from "zod";

import type {
  DeploymentZone,
  SpawnPoint,
  DeploymentLayer,
  BattlefieldBackground,
  BattlefieldEnvironmentState,
  BattlefieldData,
  BattlefieldTemplate,
  BattlefieldInstance,
} from "../../models";

import {
  EntityIdSchema,
  NonemptyStringSchema,
  NonnegativeIntegerSchema,
  FiniteNumberSchema,
  GridPositionSchema,
  ContentSourceSchema,
  EntityMetadataSchema,
} from "./common";

import {
  GridConfigurationSchema,
  TerrainLayerSchema,
} from "./terrain";

import {
  BattlefieldObjectLayerSchema,
} from "./battlefield-objects";

// ==================================================
// DEPLOYMENT ZONES
// ==================================================

export const DeploymentZoneSchema =
  z.strictObject({
    id: EntityIdSchema,

    name: NonemptyStringSchema,

    type: z.enum([
      "starting-position",
      "reinforcement",
      "reserve",
      "objective",
      "extraction",
      "custom",
    ]),

    cells: z.array(GridPositionSchema),

    allowedFactionIds:
      z.array(EntityIdSchema),

    maximumCombatants:
      NonnegativeIntegerSchema.optional(),

    color: z.string(),

    visible: z.boolean(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<DeploymentZone>;

// ==================================================
// SPAWN POINTS
// ==================================================

export const SpawnPointSchema =
  z.strictObject({
    id: EntityIdSchema,

    name: NonemptyStringSchema,

    position: GridPositionSchema,

    allowedFactionIds:
      z.array(EntityIdSchema),

    deploymentZoneId:
      EntityIdSchema.optional(),

    enabled: z.boolean(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<SpawnPoint>;

export const DeploymentLayerSchema =
  z.strictObject({
    zones: z.array(DeploymentZoneSchema),

    spawnPoints: z.array(SpawnPointSchema),
  }) satisfies z.ZodType<DeploymentLayer>;

// ==================================================
// BACKGROUND IMAGES
// ==================================================

export const BattlefieldBackgroundSchema =
  z.strictObject({
    id: EntityIdSchema,

    assetId: EntityIdSchema,

    offsetX: FiniteNumberSchema,

    offsetY: FiniteNumberSchema,

    widthInCells:
      FiniteNumberSchema.positive(),

    heightInCells:
      FiniteNumberSchema.positive(),

    rotation: FiniteNumberSchema,

    opacity:
      FiniteNumberSchema.min(0).max(1),

    visible: z.boolean(),

    locked: z.boolean(),
  }) satisfies z.ZodType<BattlefieldBackground>;

// ==================================================
// ENVIRONMENT
// ==================================================

export const BattlefieldEnvironmentStateSchema =
  z.strictObject({
    type: z.enum([
      "indoor",
      "outdoor",
      "mixed",
      "custom",
    ]),

    lighting: z.enum([
      "normal",
      "dim",
      "dark",
      "custom",
    ]),

    weather: z.string().optional(),

    description: z.string().optional(),
  }) satisfies z.ZodType<BattlefieldEnvironmentState>;

// ==================================================
// SHARED BATTLEFIELD DATA
// ==================================================

export const BattlefieldDataSchema =
  z.strictObject({
    name: NonemptyStringSchema,

    description: z.string().optional(),

    grid: GridConfigurationSchema,

    terrain: TerrainLayerSchema,

    objectLayer:
      BattlefieldObjectLayerSchema,

    deployment: DeploymentLayerSchema,

    backgrounds:
      z.array(BattlefieldBackgroundSchema),

    environment:
      BattlefieldEnvironmentStateSchema,

    notes: z.string().optional(),
  }) satisfies z.ZodType<BattlefieldData>;

// ==================================================
// REUSABLE BATTLEFIELD TEMPLATE
// ==================================================

export const BattlefieldTemplateSchema =
  BattlefieldDataSchema.extend({
    id: EntityIdSchema,

    source: ContentSourceSchema,

    metadata: EntityMetadataSchema,

    tags: z.array(z.string()),
  }) satisfies z.ZodType<BattlefieldTemplate>;

// ==================================================
// ENCOUNTER BATTLEFIELD INSTANCE
// ==================================================

export const BattlefieldInstanceSchema =
  BattlefieldDataSchema.extend({
    id: EntityIdSchema,

    templateId:
      EntityIdSchema.nullable(),

    encounterId: EntityIdSchema,
  }) satisfies z.ZodType<BattlefieldInstance>;
