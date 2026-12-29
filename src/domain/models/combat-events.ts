import type { OngoingCombatTask } from "./actions";

import type {
  EntityId,
  EncounterId,
  CombatantId,
  RuleReference,
  RuleMode,
} from "./common";

import type {
  EquipmentInstanceId,
} from "./equipment";

import type {
  InjuryInstanceId,
  InjuryDefinitionId,
} from "./injuries";

import type {
  StatusEffectInstanceId,
  StatusEffectDefinitionId,
} from "./status-effects";

import type {
  BattlefieldObjectId,
  DoorState,
} from "./battlefield-objects";

import type {
  EncounterStatus,
} from "./encounters";

import type {
  InitiativeEntry,
} from "./initiative";

import type {
  CombatActionIntent,
} from "./actions";

import type {
  HeldActionStatus, HeldActionState,
} from "./held-actions";

import type {
  GrappleRelationship,
} from "./grappling";

import type {
  DiceRollRecord,
  CheckResolutionRecord,
} from "./roll-records";

import type {
  ActionResolutionRecord,
  AttackResolutionRecord,
  CombatantDamageRecord,
  CoverDamageRecord,
  MovementResolutionRecord,
} from "./combat-results";

export type CombatEventOrigin =
  | "player"
  | "rule-engine"
  | "system"
  | "manual-override";

export interface CombatEventContext {
  encounterId: EncounterId;

  roundNumber: number;

  turnId: EntityId | null;

  activeCombatantId: CombatantId | null;

  elapsedSeconds: number;
}

export interface CombatRuleOverrideRecord {
  ruleCode: string;

  description: string;

  reason: string;

  actionId?: EntityId;
  stateRevision?: number;
  mode?: RuleMode;
  authorization?: "explicit-override" | "sandbox-policy";
  violationId?: string;

  ruleReferences: RuleReference[];
}

export interface AttackDeclarationRecord {
  declarationId: EntityId;
  state: "locked" | "cancelled";
  choice: {
    weaponId: EquipmentInstanceId;
    profileId: string;
    target: { type: "combatant"; combatantId: string } | { type: "object"; objectId: string; sectionId: string };
    luck: number;
    defense: { type: "range" } | { type: "evasion"; luck: number };
  };
  weapon: string;
  targetName: string;
  distance: number;
  dv: number | null;
}

export interface CombatEventPayloadMap {
  "medical.resolved": import("./medical").MedicalRecord;
  "melee.strike": import("./ranged").RangedShot;
  "melee.damage": import("./ranged").BodyDamage;
  "cover.damage": import("./ranged").SectionDamage;
  "ranged.shot": import("./ranged").RangedShot;
  "ranged.damage": import("./ranged").BodyDamage;
  "attack.forgone": { turnId: string };
  "attack.declaration": AttackDeclarationRecord;
  "weapon.handled": import("./weapons").WeaponHandlingRecord;
  "task.changed": { task: OngoingCombatTask; decision: "progress" | "completed" | "retain" | "cancel" };
  "encounter.status-changed": {
    previous: EncounterStatus;
    current: EncounterStatus;
  };

  "initiative.rolled": {
    entry: InitiativeEntry;
  };

  "initiative.order-established": {
    combatantIds: CombatantId[];
  };

  "round.started": {
    roundNumber: number;
  };

  "round.ended": {
    roundNumber: number;
  };

  "turn.started": {
    combatantId: CombatantId;
    turnId: EntityId;
  };

  "turn.ended": {
    combatantId: CombatantId;
    turnId: EntityId;
  };

  "combatant.added": {
    combatantId: CombatantId;
  };

  "combatant.removed": {
    combatantId: CombatantId;
    reason?: string;
  };

  "action.declared": {
    intent: CombatActionIntent;
  };

  "action.resolved": {
    payment: "turn" | "held" | "installment";
    runGranted?: number;
    result: ActionResolutionRecord;
  };

  "action.rejected": {
    actionId: EntityId;
    reason: string;
    ruleCodes: string[];
  };

  "dice.rolled": {
    roll: DiceRollRecord;
  };

  "check.resolved": {
    result: CheckResolutionRecord;
    luck: { before: number; spent: number; after: number };
  };

  "movement.resolved": {
    result: MovementResolutionRecord;
  };

  "attack.resolved": {
    result: AttackResolutionRecord;
  };

  "damage.combatant": {
    result: CombatantDamageRecord;
  };

  "damage.cover": {
    result: CoverDamageRecord;
  };

  "health.changed": {
    combatantId: CombatantId;
    hpBefore: number;
    hpAfter: number;
    reason: string;
  };

  "armor.ablated": {
    combatantId: CombatantId;
    armorInstanceId?: EquipmentInstanceId;
    spBefore: number;
    spAfter: number;
  };

  "ammunition.changed": {
    combatantId: CombatantId;
    weaponInstanceId: EquipmentInstanceId;
    roundsBefore: number;
    roundsAfter: number;
    reason: string;
  };

  "equipment.changed": {
    combatantId: CombatantId;
    equipmentInstanceId: EquipmentInstanceId;
    description: string;
  };

  "injury.applied": {
    combatantId: CombatantId;
    injuryDefinitionId: InjuryDefinitionId;
    injuryInstanceId: InjuryInstanceId;
  };

  "injury.removed": {
    combatantId: CombatantId;
    injuryInstanceId: InjuryInstanceId;
    reason: string;
  };

  "status.applied": {
    combatantId: CombatantId;
    definitionId: StatusEffectDefinitionId;
    instanceId: StatusEffectInstanceId;
  };

  "status.removed": {
    combatantId: CombatantId;
    instanceId: StatusEffectInstanceId;
    reason: string;
  };

  "door.changed": {
    objectId: BattlefieldObjectId;
    previous: DoorState;
    current: DoorState;
  };

  "held-action.changed": {
    heldActionId: EntityId;
    hold: HeldActionState;
    previous: HeldActionStatus | null;
    current: HeldActionStatus;
  };

  "grapple.started": {
    relationship: GrappleRelationship;
  };

  "grapple.ended": {
    grappleId: EntityId;
    reason: string;
  };

  "rule.overridden": {
    override: CombatRuleOverrideRecord;
  };

  "system.note": {
    message: string;
  };

  "custom.event": {
    handlerId: string;
    description: string;
    data?: Record<
      string,
      string | number | boolean | null
    >;
  };
}

export type CombatEventType =
  keyof CombatEventPayloadMap;

export interface CombatEventEnvelope {
  id: EntityId;

  transactionId: EntityId;

  sequence: number;

  context: CombatEventContext;

  origin: CombatEventOrigin;

  actorId?: CombatantId;

  createdAt: string;

  ruleReferences: RuleReference[];
}

export type CombatEvent = {
  [K in CombatEventType]:
    CombatEventEnvelope & {
      type: K;
      payload: CombatEventPayloadMap[K];
    };
}[CombatEventType];
