
import type {
  EquipmentDefinition,
  EquipmentInstance,
  EquipmentInstanceId,
} from "./equipment";

import type { DiceExpression } from "./common";

export type CyberwareCategory =
  | "fashionware"
  | "neuralware"
  | "cyberoptics"
  | "cyberaudio"
  | "internal-body"
  | "external-body"
  | "cyberlimb"
  | "borgware"
  | "custom";

export interface CyberwareDefinition
  extends EquipmentDefinition {
  category: "cyberware";

  cyberwareCategory: CyberwareCategory;

  humanityLoss?: DiceExpression;

  optionSlotsProvided?: number;
  optionSlotsRequired?: number;

  requiredCyberwareDefinitionIds?: string[];

  ruleHandlerId?: string;
}

export interface CyberwareInstance
  extends EquipmentInstance {
  installed: boolean;
  enabled: boolean;

  parentCyberwareInstanceId?: EquipmentInstanceId;

  remainingUses?: number;

  cooldownUntilElapsedSeconds?: number;

  notes?: string;
}

export interface CyberwareState {
  installedCyberware: CyberwareInstance[];
}
