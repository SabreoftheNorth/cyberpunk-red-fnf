
import type {
  EquipmentDefinition,
  StackableEquipmentInstance,
} from "./equipment";

export type AmmunitionTypeId = string;

export const CORE_AMMUNITION_TYPES = [
  "medium-pistol",
  "heavy-pistol",
  "very-heavy-pistol",
  "rifle",
  "slug",
  "shotgun-shell",
  "arrow",
  "grenade",
  "rocket",
] as const;

export type CoreAmmunitionType =
  (typeof CORE_AMMUNITION_TYPES)[number];

export interface AmmunitionEffect {
  id: string;
  name: string;

  ruleHandlerId?: string;
  description?: string;
}

export interface AmmunitionDefinition
  extends EquipmentDefinition {
  category: "ammunition";

  ammunitionTypeId: AmmunitionTypeId;

  variantId: string;
  unitsPerPurchase: number;

  effects: AmmunitionEffect[];
}

export interface AmmunitionStack
  extends StackableEquipmentInstance {
  quantity: number;
}
