
import type {
  EncounterId,
  EntityMetadata,
  RuleMode,
} from "./common";

import type {
  CombatantInstance,
} from "./combatants";

import type {
  BattlefieldInstance,
} from "./battlefield";

import type {
  FactionState,
} from "./factions";

import type {
  InitiativeState,
} from "./initiative";

import type {
  CombatClock,
  CombatTurnState,
} from "./turns";

import type {
  HeldActionState,
  HeldActionResolutionContext,
} from "./held-actions";

import type {
  GrapplingState,
} from "./grappling";

import type {
  OngoingCombatTask,
} from "./actions";

// Encounter lifecycle.

export type EncounterStatus =
  | "preparation"
  | "initiative"
  | "active"
  | "paused"
  | "completed"
  | "abandoned";

// Application-level rule enforcement.

export type EncounterRuleMode = RuleMode;

export type EncounterDiceMode =
  | "automatic"
  | "manual"
  | "mixed";

export interface EncounterSettings {
  ruleMode: EncounterRuleMode;

  diceMode: EncounterDiceMode;

  allowHomebrew: boolean;
}

// Optional narrative information.

export interface EncounterNarrative {
  campaignName?: string;

  missionName?: string;

  location?: string;

  description?: string;

  objectives: string[];

  notes?: string;
}

// Combat progression.

export interface EncounterCombatState {
  rangedPending?: import("./ranged").RangedPending;
  clock: CombatClock;

  initiative: InitiativeState;

  currentTurn: CombatTurnState | null;

  heldActions: HeldActionState[];

  pendingHeldAction:
    HeldActionResolutionContext | null;

  grappling: GrapplingState;

  ongoingTasks: OngoingCombatTask[];
}

// Optional encounter conclusion.

export interface EncounterConclusion {
  outcome:
    | "victory"
    | "defeat"
    | "retreat"
    | "negotiated"
    | "custom";

  summary?: string;

  concludedAt: string;
}

// Complete encounter snapshot.

export interface Encounter {
  id: EncounterId;

  schemaVersion: number;

  name: string;

  status: EncounterStatus;

  settings: EncounterSettings;

  narrative: EncounterNarrative;

  battlefield: BattlefieldInstance;

  combatants: CombatantInstance[];

  factions: FactionState;

  combat: EncounterCombatState;

  conclusion: EncounterConclusion | null;

  metadata: EntityMetadata;

  tags: string[];
}

export const DEFAULT_ENCOUNTER_SETTINGS:
  Readonly<EncounterSettings> = {
    ruleMode: "assisted",

    diceMode: "mixed",

    allowHomebrew: false,
  };
