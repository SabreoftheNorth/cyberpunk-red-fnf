
import type {
  BaseEntity,
  ContentSource,
  EquipmentId,
  EntityId,
} from "./common";

export type EquipmentDefinitionId = EquipmentId;
export type EquipmentInstanceId = EntityId;

export type EquipmentCategory =
  | "weapon"
  | "armor"
  | "shield"
  | "ammunition"
  | "attachment"
  | "cyberware"
  | "medical"
  | "general";

export type EquipmentCondition =
  | "functional"
  | "damaged"
  | "destroyed";

export interface EquipmentDefinition extends BaseEntity {
  id: EquipmentDefinitionId;
  category: EquipmentCategory;
  source: ContentSource;

  costEb?: number;
  tags: string[];
  notes?: string;
}

export interface EquipmentInstance {
  id: EquipmentInstanceId;
  definitionId: EquipmentDefinitionId;

  customName?: string;
  condition: EquipmentCondition;
  notes?: string;
}

export interface StackableEquipmentInstance
  extends EquipmentInstance {
  quantity: number;
}
