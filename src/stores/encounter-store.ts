
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type {
  Encounter,
  GridPosition,
  CombatantTemplate,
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

import {
  placeObjectAtCell,
  removeObjectAtCell,
} from "../features/editor/object-editor";

import {
  addReserveCombatant,
  deployCombatantAtCell,
  returnCombatantToReserve,
} from "../features/editor/deployment-editor";

// ==================================================
// Workspace modes
// ==================================================

export type WorkspaceMode = "edit" | "combat";

// ==================================================
// Editor stroke types
// ==================================================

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

export type ObjectStroke =
  | {
      tool: "place-object";
      objectDefinitionId: string;
      positions: readonly GridPosition[];
    }
  | {
      tool: "remove-object";
      positions: readonly GridPosition[];
    };

// ==================================================
// Encounter state
// ==================================================

export interface EncounterState {
  encounter: Encounter;

  mode: WorkspaceMode;
}

// ==================================================
// Encounter actions
// ==================================================

export interface EncounterActions {
  // Workspace management

  setMode: (mode: WorkspaceMode) => void;

  loadEncounter: (encounter: Encounter) => void;

  resetDevelopmentEncounter: () => void;

  // Battlefield creation

  createBattlefield: (
    input: NewBattlefieldInput,
  ) => void;

  // Terrain editing

  applyTerrainStroke: (
    stroke: TerrainStroke,
  ) => void;

  // Object editing

  applyObjectStroke: (
    stroke: ObjectStroke,
  ) => void;

  // Combatant deployment

  addCombatant: (
    template: CombatantTemplate,
    factionId?: string | null,
  ) => void;

  deployCombatant: (
    combatantId: string,
    position: GridPosition,
  ) => void;

  reserveCombatant: (
    combatantId: string,
  ) => void;
}

export type EncounterStore =
  EncounterState & EncounterActions;

// ==================================================
// Store factory
// ==================================================

export function createEncounterStore(
  initialEncounter: Encounter =
    createCombatStateFixture().encounter,
) {
  return createStore<EncounterStore>()((set, get) => ({
    // ----------------------------------------------
    // Initial state
    // ----------------------------------------------

    encounter: structuredClone(initialEncounter),

    mode: "combat",

    // ----------------------------------------------
    // Workspace management
    // ----------------------------------------------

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

    // ----------------------------------------------
    // Battlefield creation
    // ----------------------------------------------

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

    // ----------------------------------------------
    // Terrain editing
    // ----------------------------------------------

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

    // ----------------------------------------------
    // Object editing
    // ----------------------------------------------

    applyObjectStroke: (stroke) => {
      const state = get();

      if (state.mode !== "edit") {
        throw new Error(
          "Object editing requires Edit mode.",
        );
      }

      let encounter = state.encounter;

      for (const position of stroke.positions) {
        encounter =
          stroke.tool === "place-object"
            ? placeObjectAtCell(
                encounter,
                position,
                stroke.objectDefinitionId,
                WAREHOUSE_CONTENT,
              )
            : removeObjectAtCell(
                encounter,
                position,
              );
      }

      if (encounter !== state.encounter) {
        set({ encounter });
      }
    },

    // ----------------------------------------------
    // Combatant creation
    // ----------------------------------------------

    addCombatant: (
      template,
      factionId = null,
    ) => {
      const state = get();

      if (state.mode !== "edit") {
        throw new Error(
          "Adding combatants requires Edit mode.",
        );
      }

      const encounter = addReserveCombatant(
        state.encounter,
        template,
        factionId,
      );

      set({ encounter });
    },

    // ----------------------------------------------
    // Combatant deployment and repositioning
    // ----------------------------------------------

    deployCombatant: (
      combatantId,
      position,
    ) => {
      const state = get();

      if (state.mode !== "edit") {
        throw new Error(
          "Deployment requires Edit mode.",
        );
      }

      const encounter = deployCombatantAtCell(
        state.encounter,
        combatantId,
        position,
        WAREHOUSE_CONTENT,
      );

      if (encounter !== state.encounter) {
        set({ encounter });
      }
    },

    // ----------------------------------------------
    // Return combatant to reserve
    // ----------------------------------------------

    reserveCombatant: (combatantId) => {
      const state = get();

      if (state.mode !== "edit") {
        throw new Error(
          "Returning combatants to reserve requires Edit mode.",
        );
      }

      const encounter = returnCombatantToReserve(
        state.encounter,
        combatantId,
      );

      if (encounter !== state.encounter) {
        set({ encounter });
      }
    },
  }));
}

// ==================================================
// Global encounter store
// ==================================================

export const encounterStore =
  createEncounterStore();

// ==================================================
// React subscription hook
// ==================================================

export function useEncounterStore<T>(
  selector: (state: EncounterStore) => T,
): T {
  return useStore(encounterStore, selector);
}
