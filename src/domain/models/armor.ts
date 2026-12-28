
import type {
  EquipmentDefinition,
  EquipmentInstance,
} from "./equipment";

export type HitLocation =
  | "head"
  | "body";

export type ArmorSourceType =
  | "worn"
  | "cyberware"
  | "other";

// Armor catalog definition

export interface ArmorDefinition
  extends EquipmentDefinition {
  category: "armor";

  stoppingPower: number;

  armorPenalty: number;

  supportedLocations: HitLocation[];

  sourceType: ArmorSourceType;

  // Core p. 350. One suit, two independent SP tracks.
  pairedSuit?: boolean;
}

// Individual armor state

export interface ArmorInstance
  extends EquipmentInstance {
  location: HitLocation;

  maximumSP: number;
  currentSP: number;

  equipped: boolean;
}

// Shield catalog definition

export interface ShieldDefinition
  extends EquipmentDefinition {
  category: "shield";

  maximumHP: number;

  handsRequired: 1 | 2;

  ruleHandlerId?: string;
}

// Individual shield state

export interface ShieldInstance
  extends EquipmentInstance {
  maximumHP: number;
  currentHP: number;

  equipped: boolean;
}
