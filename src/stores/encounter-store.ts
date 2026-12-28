
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type { Encounter } from "../domain/models";

import {
  createCombatStateFixture,
} from "../domain/fixtures";

import {
  createBlankEncounter,
} from "../features/editor/battlefield-editor";

import type {
  NewBattlefieldInput,
} from "../features/editor/battlefield-editor";

export type WorkspaceMode = "edit" | "combat";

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
  }));
}

export const encounterStore = createEncounterStore();

export function useEncounterStore<T>(
  selector: (state: EncounterStore) => T,
): T {
  return useStore(encounterStore, selector);
}
