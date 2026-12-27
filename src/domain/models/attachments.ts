
import type {
  EquipmentDefinition,
  EquipmentInstance,
} from "./equipment";

import type {
  WeaponTypeId,
} from "./weapons";

export interface AttachmentEffect {
  id: string;
  name: string;

  ruleHandlerId?: string;
  description?: string;
}

export interface AttachmentDefinition
  extends EquipmentDefinition {
  category: "attachment";

  slotsRequired: number;

  compatibleWeaponTypeIds: WeaponTypeId[];

  effects: AttachmentEffect[];
}

export interface AttachmentInstance
  extends EquipmentInstance {
  enabled: boolean;
}
