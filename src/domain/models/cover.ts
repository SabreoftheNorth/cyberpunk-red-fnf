
import type {
  BaseEntity,
  ContentSource,
  EntityId,
} from "./common";

export type CoverDefinitionId = EntityId;
export type CoverSectionId = EntityId;

export type CoverMaterial =
  | "steel"
  | "stone"
  | "bulletproof-glass"
  | "concrete"
  | "wood"
  | "plaster-foam-plastic"
  | "custom";

export type CoverThickness =
  | "thin"
  | "thick";

export type CoverHPMode =
  | "material-derived"
  | "manual";

export interface CoverMaterialHitPoints {
  thin: number;
  thick: number;
}

export interface CoverDefinition
  extends BaseEntity {
  source: ContentSource;

  material: CoverMaterial;
  thickness: CoverThickness;

  maximumHP: number;
  hpMode: CoverHPMode;

  movable: boolean;

  description?: string;

  ruleHandlerId?: string;
}

export interface CoverHitPointState {
  maximum: number;
  current: number;
}

export interface CoverSectionState {
  id: CoverSectionId;

  definitionId: CoverDefinitionId;

  hitPoints: CoverHitPointState;

  notes?: string;
}

// Official cover material table.
// Cyberpunk RED Core Rulebook, printed p. 182.

export const CORE_COVER_HIT_POINTS:
  Readonly<
    Record<
      Exclude<CoverMaterial, "custom">,
      Readonly<CoverMaterialHitPoints>
    >
  > = {
    steel: {
      thin: 25,
      thick: 50,
    },

    stone: {
      thin: 20,
      thick: 40,
    },

    "bulletproof-glass": {
      thin: 15,
      thick: 30,
    },

    concrete: {
      thin: 10,
      thick: 25,
    },

    wood: {
      thin: 5,
      thick: 20,
    },

    "plaster-foam-plastic": {
      thin: 0,
      thick: 15,
    },
  };
