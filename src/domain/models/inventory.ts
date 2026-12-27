
import type {
  EquipmentInstanceId,
  StackableEquipmentInstance,
} from "./equipment";

import type {
  WeaponInstance,
} from "./weapons";

import type {
  ArmorInstance,
  ShieldInstance,
} from "./armor";

import type {
  AmmunitionStack,
} from "./ammunition";

import type {
  AttachmentInstance,
} from "./attachments";

// Everything a combatant possesses

export interface Inventory {
  weapons: WeaponInstance[];
  armor: ArmorInstance[];
  shields: ShieldInstance[];

  ammunition: AmmunitionStack[];
  attachments: AttachmentInstance[];

  generalItems: StackableEquipmentInstance[];
}

// Currently occupied hands

export type HandSlot =
  | "left"
  | "right";

export interface HandAssignment {
  hand: HandSlot;
  equipmentInstanceId: EquipmentInstanceId;
}

// Currently selected equipment

export interface EquipmentLoadout {
  hands: HandAssignment[];

  activeWeaponId: EquipmentInstanceId | null;
}
