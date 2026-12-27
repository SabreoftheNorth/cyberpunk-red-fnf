
import type {
  EntityId,
  CombatantId,
  GridPosition,
  RuleReference,
} from "./common";

import type {
  EquipmentInstanceId,
} from "./equipment";

import type { AttackMode } from "./weapons";
import type { HitLocation } from "./armor";

import type {
  InjuryDefinitionId,
  InjuryInstanceId,
} from "./injuries";

import type {
  CoverSectionId,
} from "./cover";

import type {
  CombatActionIntent,
  ActionTarget,
} from "./actions";

import type { GridPath } from "./grid";

import type {
  DiceRollRecord,
  CheckResolutionRecord,
} from "./roll-records";

// Attack resolution.

export type AttackResolutionOutcome =
  | "hit"
  | "miss"
  | "evaded"
  | "blocked"
  | "cancelled"
  | "resolved-without-hit-check";

export interface AttackResolutionRecord {
  id: EntityId;

  actionId: EntityId;

  attackerId: CombatantId;

  target: ActionTarget;

  attackMode: AttackMode;

  weaponInstanceId?: EquipmentInstanceId;

  distanceInMeters?: number;

  hitLocation?: HitLocation;

  attackCheck?: CheckResolutionRecord;

  defenseCheck?: CheckResolutionRecord;

  outcome: AttackResolutionOutcome;

  ammunitionConsumed: number;

  attackCapacityConsumed: number;

  damageResultIds: EntityId[];

  ruleReferences: RuleReference[];

  notes?: string;
}

// Armor interaction.

export interface ArmorInteractionRecord {
  armorInstanceId?: EquipmentInstanceId;

  hitLocation: HitLocation;

  stoppingPowerBefore: number;

  effectiveStoppingPower: number;

  stoppingPowerAfter: number;

  armorPenetrated: boolean;

  ablation: number;
}

// Critical injury resolution.

export interface CriticalInjuryResolutionRecord {
  triggered: boolean;

  injuryRolls: DiceRollRecord[];

  injuryDefinitionId?: InjuryDefinitionId;

  injuryInstanceId?: InjuryInstanceId;

  bonusHPDamage: number;
}

// Damage against a combatant.

export interface CombatantDamageRecord {
  id: EntityId;

  targetId: CombatantId;

  sourceActionId?: EntityId;

  damageRoll?: DiceRollRecord;

  rawDamage: number;

  modifiedDamage: number;

  armor: ArmorInteractionRecord | null;

  damageAfterArmor: number;

  criticalInjury:
    CriticalInjuryResolutionRecord | null;

  otherDirectHPDamage: number;

  totalHPDamage: number;

  hpBefore: number;

  hpAfter: number;

  ruleReferences: RuleReference[];
}

// Damage against destructible cover.

export interface CoverDamageRecord {
  id: EntityId;

  coverSectionId: CoverSectionId;

  sourceActionId?: EntityId;

  damageRoll?: DiceRollRecord;

  incomingDamage: number;

  hpBefore: number;

  hpAfter: number;

  destroyed: boolean;

  excessDamage: number;

  transferredDamage: number;

  ruleReferences: RuleReference[];
}

// Movement resolution.

export interface MovementResolutionRecord {
  id: EntityId;

  combatantId: CombatantId;

  origin: GridPosition;

  destination: GridPosition;

  path: GridPath;

  movementBudget:
    | "standard"
    | "run"
    | "forced"
    | "special";

  movementSpent: number;

  movementRemaining: number | null;

  ruleReferences: RuleReference[];
}

// General action resolution.

export type ActionResolutionStatus =
  | "resolved"
  | "rejected"
  | "cancelled"
  | "pending";

export interface ActionResolutionRecord {
  id: EntityId;

  intent: CombatActionIntent;

  status: ActionResolutionStatus;

  attack?: AttackResolutionRecord;

  movement?: MovementResolutionRecord;

  checks: CheckResolutionRecord[];

  combatantDamage: CombatantDamageRecord[];

  coverDamage: CoverDamageRecord[];

  ruleReferences: RuleReference[];

  notes?: string;
}
