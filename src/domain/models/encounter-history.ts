
import type {
  EntityId,
  EncounterId,
  CombatantId,
} from "./common";

import type { Encounter } from "./encounters";

import type {
  CombatEvent,
} from "./combat-events";

export type EncounterTransactionKind =
  | "setup"
  | "initiative"
  | "movement"
  | "action"
  | "turn-progression"
  | "round-progression"
  | "equipment-change"
  | "battlefield-edit"
  | "manual-adjustment"
  | "encounter-lifecycle"
  | "custom";

export interface EncounterSnapshot {
  id: EntityId;

  encounterId: EncounterId;

  revision: number;

  schemaVersion: number;

  state: Encounter;

  createdAt: string;
}

export interface EncounterTransaction {
  id: EntityId;

  encounterId: EncounterId;

  kind: EncounterTransactionKind;

  description: string;

  actorId?: CombatantId;

  beforeSnapshotId: EntityId;

  afterSnapshotId: EntityId;

  events: CombatEvent[];

  createdAt: string;
}

export type EncounterCheckpointKind =
  | "manual"
  | "automatic"
  | "pre-combat"
  | "round-start"
  | "milestone";

export interface EncounterCheckpoint {
  id: EntityId;

  encounterId: EncounterId;

  snapshotId: EntityId;

  transactionId: EntityId | null;

  name: string;

  kind: EncounterCheckpointKind;

  description?: string;

  createdAt: string;
}

export interface EncounterHistoryState {
  encounterId: EncounterId;

  initialSnapshotId: EntityId;

  currentSnapshotId: EntityId;

  transactions: EncounterTransaction[];

  cursor: number;

  checkpoints: EncounterCheckpoint[];
}

export interface EncounterHistorySettings {
  maximumUndoTransactions: number;

  automaticCheckpoints: boolean;

  checkpointAtRoundStart: boolean;

  checkpointBeforeCombat: boolean;
}

export const DEFAULT_ENCOUNTER_HISTORY_SETTINGS:
  Readonly<EncounterHistorySettings> = {
    maximumUndoTransactions: 100,

    automaticCheckpoints: true,

    checkpointAtRoundStart: true,

    checkpointBeforeCombat: true,
  };
