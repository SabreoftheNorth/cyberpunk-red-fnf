
import type {
  Encounter,
  EncounterCombatState,
  EncounterSettings,
  EncounterNarrative,
  FactionState,
  GridDimensions,
  TerrainDefinitionId,
} from "../models";

import {
  DEFAULT_ENCOUNTER_SETTINGS,
} from "../models/encounters";

import {
  createEntityId,
  createMetadata,
  DOMAIN_SCHEMA_VERSION,
  DEFAULT_FACTORY_CONTEXT,
} from "./identity";

import type {
  FactoryContext,
} from "./identity";

import {
  createBattlefield,
} from "./battlefield";

export function createInitialCombatState():
  EncounterCombatState {
  return {
    clock: {
      roundNumber: 0,
      completedRounds: 0,
      totalTurnsCompleted: 0,
    },

    initiative: {
      status: "uninitialized",
      entries: [],
      activeCombatantId: null,
    },

    currentTurn: null,

    heldActions: [],
    pendingHeldAction: null,

    grappling: {
      activeGrapples: [],
    },

    ongoingTasks: [],
  };
}

export function createEmptyFactionState():
  FactionState {
  return {
    factions: [],
    relationships: [],
  };
}

export interface CreateEncounterInput {
  name: string;

  battlefieldName?: string;

  dimensions?: GridDimensions;

  defaultTerrainDefinitionId: TerrainDefinitionId;

  settings?: Partial<EncounterSettings>;

  narrative?: Partial<EncounterNarrative>;

  factions?: FactionState;

  tags?: string[];
}

export function createEncounter(
  input: CreateEncounterInput,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): Encounter {
  const encounterId = createEntityId(context);

  return {
    id: encounterId,

    schemaVersion: DOMAIN_SCHEMA_VERSION,

    name: input.name,

    status: "preparation",

    settings: {
      ...DEFAULT_ENCOUNTER_SETTINGS,
      ...input.settings,
    },

    narrative: {
      ...structuredClone(input.narrative ?? {}),

      objectives: [
        ...(input.narrative?.objectives ?? []),
      ],
    },

    battlefield: createBattlefield(
      {
        encounterId,

        name: input.battlefieldName ?? input.name,

        defaultTerrainDefinitionId:
          input.defaultTerrainDefinitionId,

        ...(input.dimensions !== undefined
          ? { dimensions: input.dimensions }
          : {}),
      },
      context,
    ),

    combatants: [],

    factions: structuredClone(
      input.factions ?? createEmptyFactionState(),
    ),

    combat: createInitialCombatState(),

    conclusion: null,

    metadata: createMetadata(context),

    tags: [...(input.tags ?? [])],
  };
}
