
import type {
  CombatantId,
  CombatantTemplateId,
  EncounterId,
  FactionId,
  EntityMetadata,
  ContentSource,
  GridPosition,
} from "./common";

import type {
  StatState,
  LuckState,
  HumanityState,
} from "./stats";

import type {
  SkillBlock,
  SkillModifier,
} from "./skills";

import type { RoleState } from "./roles";

import type {
  Inventory,
  EquipmentLoadout,
} from "./inventory";

import type { HealthState } from "./health";

import type {
  CriticalInjuryInstance,
} from "./injuries";

import type {
  StatusEffectInstance,
  CheckModifier,
} from "./status-effects";

import type {
  CyberwareState,
} from "./cyberware";

// Character creation preferences

export type CombatantCreationMode =
  | "quick"
  | "advanced";

export type CombatantClassification =
  | "player-character"
  | "non-player-character";

// Battlefield participation

export type CombatantControlMode =
  | "manual"
  | "automated";

export type CombatantPosture =
  | "standing"
  | "prone";

export type CombatantParticipation =
  | "reserve"
  | "deployed"
  | "removed";

// Character identity

export interface CombatantIdentity {
  name: string;

  handle?: string;
  description?: string;

  age?: number;
  gender?: string;
  origin?: string;

  portraitAssetId?: string;
  tokenAssetId?: string;

  notes?: string;
}

// Shared character information

export interface CombatantData {
  identity: CombatantIdentity;

  creationMode: CombatantCreationMode;
  classification: CombatantClassification;

  stats: StatState;

  skills: SkillBlock;
  skillModifiers: SkillModifier[];
  checkModifiers: CheckModifier[];

  roles: RoleState;

  luck: LuckState;
  humanity: HumanityState | null;

  health: HealthState;

  injuries: CriticalInjuryInstance[];

  inventory: Inventory;
  loadout: EquipmentLoadout;

  cyberware: CyberwareState;
}

// Reusable character library entry

export interface CombatantTemplate
  extends CombatantData {
  id: CombatantTemplateId;

  defaultFactionId: FactionId | null;

  source: ContentSource;

  metadata: EntityMetadata;

  tags: string[];
}

// Encounter-specific character

export interface CombatantInstance
  extends CombatantData {
  id: CombatantId;

  templateId: CombatantTemplateId | null;
  encounterId: EncounterId;

  factionId: FactionId | null;

  position: GridPosition | null;

  posture: CombatantPosture;

  participation: CombatantParticipation;
  controlMode: CombatantControlMode;

  statusEffects: StatusEffectInstance[];

  joinedAtRound: number;

  notes?: string;
}
