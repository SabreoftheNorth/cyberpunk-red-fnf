
import type {
  EntityId,
  EntityMetadata,
  ContentSource,
  EncounterId,
  BattlefieldId,
} from "./common";

import type {
  GridConfiguration,
} from "./grid";

import type {
  TerrainLayer,
} from "./terrain";

import type {
  BattlefieldObjectLayer,
} from "./battlefield-objects";

import type {
  DeploymentLayer,
} from "./deployment";

export type BattlefieldTemplateId = EntityId;

export type BattlefieldBackgroundId =
  EntityId;

export type BattlefieldEnvironment =
  | "indoor"
  | "outdoor"
  | "mixed"
  | "custom";

export type BattlefieldLighting =
  | "normal"
  | "dim"
  | "dark"
  | "custom";

// Background images are visual assets.
// They do not automatically define terrain.

export interface BattlefieldBackground {
  id: BattlefieldBackgroundId;

  assetId: string;

  offsetX: number;
  offsetY: number;

  widthInCells: number;
  heightInCells: number;

  rotation: number;
  opacity: number;

  visible: boolean;
  locked: boolean;
}

// General environmental information.

export interface BattlefieldEnvironmentState {
  type: BattlefieldEnvironment;

  lighting: BattlefieldLighting;

  weather?: string;

  description?: string;
}

// Shared battlefield data.

export interface BattlefieldData {
  name: string;

  description?: string;

  grid: GridConfiguration;

  terrain: TerrainLayer;

  objectLayer: BattlefieldObjectLayer;

  deployment: DeploymentLayer;

  backgrounds: BattlefieldBackground[];

  environment: BattlefieldEnvironmentState;

  notes?: string;
}

// Reusable battlefield library entry.

export interface BattlefieldTemplate
  extends BattlefieldData {
  id: BattlefieldTemplateId;

  source: ContentSource;

  metadata: EntityMetadata;

  tags: string[];
}

// Encounter-specific battlefield state.

export interface BattlefieldInstance
  extends BattlefieldData {
  id: BattlefieldId;

  templateId: BattlefieldTemplateId | null;

  encounterId: EncounterId;
}
