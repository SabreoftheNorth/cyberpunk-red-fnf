
import type { DiceExpression } from "./common";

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

  loadedAmmo: LoadedAmmunition[];

  malfunctioned: boolean;

  attachmentInstanceIds: EquipmentInstanceId[];

  magazineCapacityOverride?: number;
}
