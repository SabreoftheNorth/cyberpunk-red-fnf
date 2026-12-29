
import type {
  CombatantId,
  GridPosition,
  EntityId,
} from "./common";

import type {
  EquipmentInstanceId,
} from "./equipment";

import type {
  BattlefieldObjectId,
  BattlefieldObjectSectionId,
} from "./battlefield-objects";

import type { SkillId } from "./skills";

import type { AttackMode } from "./weapons";

// Core combat actions.

export type CombatActionKind =
  | "move"
  | "attack"
  | "choke"
  | "equip-shield"
  | "drop-shield"
  | "enter-vehicle"
  | "get-up"
  | "grab"
  | "hold-action"
  | "human-shield"
  | "reload"
  | "clear-malfunction"
  | "run"
  | "start-vehicle"
  | "stabilize"
  | "throw"
  | "net-actions"
  | "use-object"
  | "use-skill"
  | "vehicle-maneuver"
  | "custom";

// Application-level action classifications.

export type ActionCostKind =
  | "free"
  | "move-action"
  | "action"
  | "attack-action"
  | "special";

// Different types of attack resolution.

export type ActionTarget =
  | {
      type: "combatant";
      combatantId: CombatantId;
    }
  | {
      type: "object";
      objectId: BattlefieldObjectId;
      sectionId?: BattlefieldObjectSectionId;
    }
  | {
      type: "position";
      position: GridPosition;
    }
  | {
      type: "area";
      positions: GridPosition[];
    }
  | {
      type: "self";
    }
  | {
      type: "none";
    };

// An intended action, not its resolved outcome.

export interface CombatActionIntent {
  id: EntityId;

  actorId: CombatantId;

  kind: CombatActionKind;

  target: ActionTarget;

  reservedWeapons?: EquipmentInstanceId[];

  attackMode?: AttackMode;

  equipmentInstanceId?: EquipmentInstanceId;

  skillId?: SkillId;
  specialization?: string;

  customHandlerId?: string;

  notes?: string;
}

// Multi-turn tasks.

export interface OngoingCombatTask {
  id: EntityId;

  actorId: CombatantId;

  action: CombatActionIntent;

  requiredSeconds: number;
  investedSeconds: number;
  lastInvestedTurnId?: EntityId;

  status:
    | "in-progress"
    | "completed"
    | "cancelled";
}
