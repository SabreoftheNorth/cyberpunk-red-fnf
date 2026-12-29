
import type { DiceExpression, GridPosition } from "./common";
import type { AmmunitionStack } from "./ammunition";
import type { EquipmentLoadout } from "./inventory";

import type {
  EquipmentDefinition,
  EquipmentInstance,
  EquipmentDefinitionId,
  EquipmentInstanceId,
} from "./equipment";

import type { SkillId } from "./skills";

// Weapon classifications

export type WeaponCategory =
  | "ranged"
  | "melee";

export type WeaponQuality =
  | "poor"
  | "standard"
  | "excellent";

export type RateOfFire = 1 | 2;

export type WeaponTypeId = string;
export type RangeTableId = string;

// Attack profiles

export type AttackMode =
  | "single-shot"
  | "melee"
  | "autofire"
  | "suppressive-fire"
  | "shotgun-shell"
  | "explosive"
  | "custom";

export interface AttackProfile {
  id: string;
  name: string;
  mode: AttackMode;

  skillId: SkillId;
  damage?: DiceExpression;

  rateOfFire: RateOfFire;
  ammunitionCost: number;

  allowsAimedShot: boolean;

  rangeTableId?: RangeTableId;
  fixedDV?: number;

  autofireMultiplierCap?: number;

  compatibleAmmoTypeIds?: string[];

  ruleHandlerId?: string;
  notes?: string;
}

// Ammunition feed systems

export type AmmunitionFeed =
  | {
      type: "none";
    }
  | {
      type: "magazine";
      capacity: number;
      compatibleAmmoTypeIds: string[];
    }
  | {
      type: "per-attack";
      compatibleAmmoTypeIds: string[];
    };

// Weapon catalog definition

export interface WeaponDefinition
  extends EquipmentDefinition {
  category: "weapon";

  weaponCategory: WeaponCategory;
  weaponTypeId: WeaponTypeId;

  defaultQuality: WeaponQuality;

  handsRequired: 0 | 1 | 2;
  concealable: boolean;
  exotic: boolean;

  ammunitionFeed: AmmunitionFeed;

  attackProfiles: AttackProfile[];

  attachmentSlots: number;
}

// Loaded ammunition state

export interface LoadedAmmunition {
  ammunitionDefinitionId: EquipmentDefinitionId;
  quantity: number;
}

// Individual weapon state

export interface WeaponInstance
  extends EquipmentInstance {
  quality: WeaponQuality;

  // Original owner retains the identity record. Ground weapons are unavailable.
  droppedAt?: GridPosition;

  loadedAmmo: LoadedAmmunition[];

  malfunctioned: boolean;

  attachmentInstanceIds: EquipmentInstanceId[];

  magazineCapacityOverride?: number;
}

export type WeaponHandling =
  | { operation: "draw"; accessible: true; grip: "left" | "right" | "both" }
  | { operation: "select" | "drop" | "stow" | "clear-malfunction" }
  | { operation: "reload"; ammunitionId: string };

export interface WeaponState {
  weapons: WeaponInstance[];
  ammunition: AmmunitionStack[];
  loadout: EquipmentLoadout;
}

export interface WeaponHandlingRecord {
  weaponId: string;
  name: string;
  handling: WeaponHandling;
  cost: "use-object" | "reload" | "clear-malfunction" | null;
  position: GridPosition;
  // Captured only on this actor's first change to validate subsequent deltas.
  initial?: WeaponState;
  transfer?: {
    ammunitionId: string;
    loadedBefore: number;
    loadedAfter: number;
    reserveBefore: number;
    reserveAfter: number;
  };
}
