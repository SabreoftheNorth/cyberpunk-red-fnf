
import type {
  BaseEntity,
  ContentSource,
  EntityId,
  GridPosition,
} from "./common";

export type TerrainDefinitionId = EntityId;

export type TerrainCategory =
  | "ground"
  | "road"
  | "floor"
  | "water"
  | "vegetation"
  | "rubble"
  | "hazard"
  | "void"
  | "custom";

export type TerrainMovementType =
  | "normal"
  | "swimming"
  | "climbing"
  | "special"
  | "impassable";

export type TerrainHazardType =
  | "fire"
  | "electricity"
  | "radiation"
  | "poison"
  | "extreme-temperature"
  | "falling"
  | "custom";

export interface SpatialBlockingProperties {
  blocksMovement: boolean;
  blocksVision: boolean;
  blocksAttacks: boolean;
}

export interface TerrainMovementProperties {
  type: TerrainMovementType;

  movementCostMultiplier: number;

  ruleHandlerId?: string;
}

export interface TerrainHazard {
  type: TerrainHazardType;

  ruleHandlerId?: string;

  description?: string;
}

export interface TerrainAppearance {
  color: string;

  textureAssetId?: string;

  opacity?: number;
}

export interface TerrainDefinition
  extends BaseEntity {
  source: ContentSource;

  category: TerrainCategory;

  blocking: SpatialBlockingProperties;
  movement: TerrainMovementProperties;

  hazards: TerrainHazard[];

  appearance: TerrainAppearance;

  description?: string;
}

export interface TerrainTile {
  position: GridPosition;

  terrainDefinitionId: TerrainDefinitionId;

  elevation: number;

  blockingOverride?: Partial<
    SpatialBlockingProperties
  >;

  movementCostOverride?: number;

  additionalHazards?: TerrainHazard[];

  notes?: string;
}

export interface TerrainLayer {
  defaultTerrainDefinitionId:
    TerrainDefinitionId;

  tiles: TerrainTile[];
}
