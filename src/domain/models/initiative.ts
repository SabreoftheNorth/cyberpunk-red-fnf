
import type {
  CombatantId,
} from "./common";

export type InitiativeRollMode =
  | "automatic"
  | "manual";

export interface InitiativeModifier {
  source: string;

  value: number;
}

export interface InitiativeRollRecord {
  reflex: number;

  dieResult: number;

  modifiers: InitiativeModifier[];

  total: number;

  mode: InitiativeRollMode;
}

export interface InitiativeEntry {
  combatantId: CombatantId;

  initialRoll: InitiativeRollRecord | null;

  initiativeValue: number;

  tieBreakRolls: InitiativeRollRecord[];

  joinedAtRound: number;

  enabled: boolean;

  overrideReason?: string;
}

export type InitiativeQueueStatus =
  | "uninitialized"
  | "rolling"
  | "resolving-ties"
  | "ready";

export interface InitiativeState {
  status: InitiativeQueueStatus;

  entries: InitiativeEntry[];

  activeCombatantId: CombatantId | null;
}
