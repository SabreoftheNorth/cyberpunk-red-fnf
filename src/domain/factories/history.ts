
import type {
  Encounter,
  EncounterSnapshot,
  EncounterHistoryState,
  CombatLogState,
} from "../models";

import {
  createEntityId,
  DEFAULT_FACTORY_CONTEXT,
} from "./identity";

import type {
  FactoryContext,
} from "./identity";

export function createEncounterSnapshot(
  encounter: Encounter,
  revision = 0,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): EncounterSnapshot {
  return {
    id: createEntityId(context),

    encounterId: encounter.id,

    revision,

    schemaVersion: encounter.schemaVersion,

    state: structuredClone(encounter),

    createdAt: context.now(),
  };
}

export function createEncounterHistory(
  snapshot: EncounterSnapshot,
): EncounterHistoryState {
  return {
    encounterId: snapshot.encounterId,

    initialSnapshotId: snapshot.id,
    currentSnapshotId: snapshot.id,

    transactions: [],

    cursor: 0,

    checkpoints: [],
  };
}

export function createCombatLogState(
  encounter: Encounter,
): CombatLogState {
  return {
    encounterId: encounter.id,
    entries: [],
  };
}
