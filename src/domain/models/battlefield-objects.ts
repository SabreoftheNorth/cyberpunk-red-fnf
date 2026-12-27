
import type {
  BaseEntity,
  ContentSource,
  EntityId,
  GridPosition,
} from "./common";

import type {
  GridEdge,
  GridFootprint,
} from "./grid";

import type {
  SpatialBlockingProperties,
} from "./terrain";

import type {
  CoverDefinitionId,
  CoverSectionState,
} from "./cover";

export type BattlefieldObjectDefinitionId =
  EntityId;

export type BattlefieldObjectId = EntityId;

export type BattlefieldObjectSectionId =
  EntityId;

export type BattlefieldObjectCategory =
  | "wall"
  | "door"
  | "window"
  | "barricade"
  | "furniture"
  | "container"
  | "vehicle"
  | "terminal"
  | "decoration"
  | "custom";

export type BattlefieldObjectRotation =
  | 0
  | 90
  | 180
  | 270;

export type DoorPosition =
  | "open"
  | "closed";

export type DoorLockState =
  | "unlocked"
  | "locked"
  | "jammed";

// An object can occupy a grid cell or sit
// between two neighboring grid cells.

export type BattlefieldObjectPlacement =
  | {
      type: "cell";
      position: GridPosition;
    }
  | {
      type: "edge";
      edge: GridEdge;
    };

// Appearance is independent of game rules.

export interface BattlefieldObjectAppearance {
  color: string;

  textureAssetId?: string;

  opacity?: number;

  label?: string;
}

export interface BattlefieldObjectDefinition
  extends BaseEntity {
  source: ContentSource;

  category: BattlefieldObjectCategory;

  footprint: GridFootprint;

  blocking: SpatialBlockingProperties;

  defaultCoverDefinitionId?:
    CoverDefinitionId;

  destructible: boolean;
  movable: boolean;
  interactive: boolean;

  appearance: BattlefieldObjectAppearance;

  ruleHandlerId?: string;

  description?: string;
}

// Each destructible section has its own HP.

export interface BattlefieldObjectSection {
  id: BattlefieldObjectSectionId;

  placement: BattlefieldObjectPlacement;

  cover: CoverSectionState | null;

  blockingOverride?: Partial<
    SpatialBlockingProperties
  >;
}

// Additional state for doors.

export interface DoorState {
  position: DoorPosition;
  lockState: DoorLockState;
}

// General object state.

export interface BattlefieldObjectState {
  door?: DoorState;

  disabled?: boolean;

  customState?: Record<
    string,
    string | number | boolean | null
  >;
}

// A placed battlefield object.

export interface BattlefieldObject {
  id: BattlefieldObjectId;

  definitionId:
    BattlefieldObjectDefinitionId;

  anchor: GridPosition;

  rotation: BattlefieldObjectRotation;

  sections: BattlefieldObjectSection[];

  state: BattlefieldObjectState;

  label?: string;

  notes?: string;
}

export interface BattlefieldObjectLayer {
  objects: BattlefieldObject[];
}
