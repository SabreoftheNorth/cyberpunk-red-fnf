
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type {
  Encounter,
  GridPosition,
} from "../domain/models";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../domain/fixtures";

import {
  createBlankEncounter,
} from "../features/editor/battlefield-editor";

import type {
  NewBattlefieldInput,
} from "../features/editor/battlefield-editor";

import {
  paintTerrainCell,
  eraseTerrainCell,
} from "../features/editor/terrain-editor";

export type WorkspaceMode = "edit" | "combat";

export type TerrainStroke =
  | {
      tool: "paint";
      terrainDefinitionId: string;
      positions: readonly GridPosition[];
    }
  | {
      tool: "erase";
      positions: readonly GridPosition[];
    };

export interface EncounterState {
  encounter: Encounter;
  mode: WorkspaceMode;
}

export interface EncounterActions {
  setMode: (mode: WorkspaceMode) => void;

  loadEncounter: (encounter: Encounter) => void;

  resetDevelopmentEncounter: () => void;

  createBattlefield: (
    input: NewBattlefieldInput,
  ) => void;

  applyTerrainStroke: (
    stroke: TerrainStroke,
  ) => void;
}

export type EncounterStore =
  EncounterState & EncounterActions;

export function createEncounterStore(
  initialEncounter: Encounter =
    createCombatStateFixture().encounter,
) {
  return createStore<EncounterStore>()((set, get) => ({
    encounter: structuredClone(initialEncounter),

    mode: "combat",

    setMode: (mode) => set({ mode }),

    loadEncounter: (encounter) =>
      set({
        encounter: structuredClone(encounter),
        mode: "combat",
      }),

    resetDevelopmentEncounter: () =>
      set({
        encounter: createCombatStateFixture().encounter,
        mode: "combat",
      }),

    createBattlefield: (input) => {
      if (get().mode !== "edit") {
        throw new Error(
          "Battlefield creation requires Edit mode.",
        );
      }

      const encounter = createBlankEncounter(input);

      set({
        encounter,
        mode: "edit",
      });
    },

    applyTerrainStroke: (stroke) => {
      const state = get();

      if (state.mode !== "edit") {
        throw new Error(
          "Terrain editing requires Edit mode.",
        );
      }

      let encounter = state.encounter;

      for (const position of stroke.positions) {
        encounter =
          stroke.tool === "paint"
            ? paintTerrainCell(
                encounter,
                position,
                stroke.terrainDefinitionId,
                WAREHOUSE_CONTENT.terrain,
              )
            : eraseTerrainCell(
                encounter,
                position,
              );
      }

      if (encounter !== state.encounter) {
        set({ encounter });
      }
    },
  }));
}

export const encounterStore = createEncounterStore();

export function useEncounterStore<T>(
  selector: (state: EncounterStore) => T,
): T {
  return useStore(encounterStore, selector);
}
