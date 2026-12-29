import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../content/catalog";
import { executeCombat, type CombatState, type CommandReceipt, type CombatServices } from "../domain/combat/commands";
import { isLive } from "../domain/combat/initiative";
import type { CombatCommand } from "../domain/combat/contracts";
import { DiceEngine } from "../domain/dice";
import { DEFAULT_FACTORY_CONTEXT } from "../domain/factories";

import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { applyRosterEdit, rosterLabels, type RosterEdit } from "../features/editor/roster-editor";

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

import {
  createEditorHistory,
  clearEditorHistory,
  recordEditorChange,
  beginEditorTransaction,
  commitEditorTransaction,
  cancelEditorTransaction,
  undoEditorHistory,
  redoEditorHistory,
} from "../features/editor/editor-history";

import type {
  EditorHistory,
} from "../features/editor/editor-history";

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

export interface EncounterState extends CombatState {
  mode: WorkspaceMode;
  editorHistory: EditorHistory;
}

// ==================================================
// Encounter actions
// ==================================================

export interface EncounterActions {
  dispatchCombat: (expectedRevision: number, command: CombatCommand) => CommandReceipt;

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

  editRoster: (expected: Encounter, change: RosterEdit) => void;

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

  // Editor history

  beginEditTransaction: (
    label: string,
  ) => void;

  commitEditTransaction: () => void;

  cancelEditTransaction: () => void;

  undoEdit: () => void;

  redoEdit: () => void;

  clearEditHistory: () => void;
}

export type EncounterStore =
  EncounterState & EncounterActions;

// ==================================================
// Store factory
// ==================================================

export function createEncounterStore(
  initialEncounter: Encounter =
    createCombatStateFixture().encounter,
  dependencies: Partial<Pick<CombatServices, "context" | "engine">> = {},
) {
  const services = {
    catalog: WORKSPACE_CONTENT, index: WORKSPACE_INDEX,
    context: dependencies.context ?? DEFAULT_FACTORY_CONTEXT,
    engine: dependencies.engine ?? new DiceEngine(),
  };
  return createStore<EncounterStore>()((set, get) => {
    // ----------------------------------------------
    // Internal editor helpers
    // ----------------------------------------------

    function replacement() {
      const { session, encounter, revision } = get();
      if (session && isLive(encounter)) throw new Error("Finish or abandon combat before replacing it.");
      return { session: null, revision: revision + 1 };
    }

    function requireEditMode(message: string) {
      const state = get();

      if (state.mode !== "edit") {
        throw new Error(message);
      }

      return state;
    }

    function publishEditorChange(
      before: Encounter,
      after: Encounter,
      label: string,
    ) {
      if (before === after) {
        return;
      }

      const state = get();

      if (
        state.mode !== "edit" ||
        state.encounter !== before
      ) {
        throw new Error(
          "Cannot publish a stale editor change.",
        );
      }

      const editorHistory = recordEditorChange(
        state.editorHistory,
        before,
        after,
        label,
      );

      set({
        encounter: after,
        revision: state.revision + 1,
        editorHistory,
      });
    }

    function finishPendingTransaction() {
      const state = get();

      if (state.editorHistory.transaction === null) {
        return;
      }

      set({
        editorHistory: commitEditorTransaction(
          state.editorHistory,
          state.encounter,
        ),
      });
    }

    return {
      // --------------------------------------------
      // Initial state
      // --------------------------------------------

      encounter: structuredClone(initialEncounter),
      session: null,
      revision: 0,

      dispatchCombat(expectedRevision, command) {
        const state = get();
        if (state.mode !== "combat") return { accepted: false, message: "Switch to Combat mode." };
        let next;
        try {
          next = executeCombat(state, expectedRevision, command, services);
        } catch (error) {
          return { accepted: false, message: error instanceof Error ? error.message : "Command rejected." };
        }
        if (get() !== state) return { accepted: false, message: "The encounter changed." };
        set(next);
        return { accepted: true, revision: next.revision, transactionId: next.session.history.transactions.at(-1)!.id };
      },

      mode: "combat",

      editorHistory: createEditorHistory(),

      // --------------------------------------------
      // Workspace management
      // --------------------------------------------

      setMode: (mode) => {
        const state = get();

        if (state.mode === mode || state.session) return;
        set({
          mode,
          revision: state.revision + 1,
          editorHistory: clearEditorHistory(
            state.editorHistory,
          ),
        });
      },

      loadEncounter: (encounter) =>
        set({
          ...replacement(),
          encounter: structuredClone(encounter),
          mode: "combat",
          editorHistory: clearEditorHistory(
            get().editorHistory,
          ),
        }),

      resetDevelopmentEncounter: () =>
        set({
          ...replacement(),
          encounter: createCombatStateFixture().encounter,
          mode: "combat",
          editorHistory: clearEditorHistory(
            get().editorHistory,
          ),
        }),

      // --------------------------------------------
      // Battlefield creation
      // --------------------------------------------

      createBattlefield: (input) => {
        const state = get();
        if (!state.session) requireEditMode("Battlefield creation requires Edit mode.");

        const encounter = createBlankEncounter(input);

        set({
          ...replacement(),
          encounter,
          mode: "edit",
          editorHistory: clearEditorHistory(
            state.editorHistory,
          ),
        });
      },

      // --------------------------------------------
      // Terrain editing
      // --------------------------------------------

      applyTerrainStroke: (stroke) => {
        const state = requireEditMode(
          "Terrain editing requires Edit mode.",
        );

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

        publishEditorChange(
          state.encounter,
          encounter,
          stroke.tool === "paint"
            ? "Paint terrain"
            : "Erase terrain",
        );
      },

      // --------------------------------------------
      // Object editing
      // --------------------------------------------

      applyObjectStroke: (stroke) => {
        const state = requireEditMode(
          "Object editing requires Edit mode.",
        );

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

        publishEditorChange(
          state.encounter,
          encounter,
          stroke.tool === "place-object"
            ? "Place objects"
            : "Remove objects",
        );
      },

      // --------------------------------------------
      // Combatant creation
      // --------------------------------------------

      editRoster: (expected, change) => {
        const state = requireEditMode("Roster changes require Edit mode.");
        if (state.encounter !== expected || state.editorHistory.transaction !== null) {
          throw new Error("The editor changed. Reopen the sheet before saving.");
        }
        publishEditorChange(expected, applyRosterEdit(expected, change), rosterLabels[change.type]);
      },

      addCombatant: (
        template,
        factionId = null,
      ) => {
        requireEditMode(
          "Adding combatants requires Edit mode.",
        );

        finishPendingTransaction();

        const state = get();

        const encounter = addReserveCombatant(
          state.encounter,
          template,
          factionId,
        );

        publishEditorChange(
          state.encounter,
          encounter,
          "Add combatant",
        );
      },

      // --------------------------------------------
      // Combatant deployment and repositioning
      // --------------------------------------------

      deployCombatant: (
        combatantId,
        position,
      ) => {
        requireEditMode(
          "Deployment requires Edit mode.",
        );

        finishPendingTransaction();

        const state = get();

        const encounter = deployCombatantAtCell(
          state.encounter,
          combatantId,
          position,
          WAREHOUSE_CONTENT,
        );

        publishEditorChange(
          state.encounter,
          encounter,
          "Deploy or reposition combatant",
        );
      },

      // --------------------------------------------
      // Return combatant to reserve
      // --------------------------------------------

      reserveCombatant: (combatantId) => {
        requireEditMode(
          "Returning combatants to reserve requires Edit mode.",
        );

        finishPendingTransaction();

        const state = get();

        const encounter = returnCombatantToReserve(
          state.encounter,
          combatantId,
        );

        publishEditorChange(
          state.encounter,
          encounter,
          "Return combatant to reserve",
        );
      },

      // --------------------------------------------
      // Editor transactions
      // --------------------------------------------

      beginEditTransaction: (label) => {
        const state = requireEditMode(
          "Editor transactions require Edit mode.",
        );

        set({
          editorHistory: beginEditorTransaction(
            state.editorHistory,
            state.encounter,
            label,
          ),
        });
      },

      commitEditTransaction: () => {
        const state = get();

        if (
          state.mode !== "edit" ||
          state.editorHistory.transaction === null
        ) {
          return;
        }

        finishPendingTransaction();
      },

      cancelEditTransaction: () => {
        const state = get();

        if (
          state.mode !== "edit" ||
          state.editorHistory.transaction === null
        ) {
          return;
        }

        const result = cancelEditorTransaction(
          state.editorHistory,
          state.encounter,
        );

        set({
          encounter: result.encounter,
          revision: state.revision + 1,
          editorHistory: result.history,
        });
      },

      // --------------------------------------------
      // Undo and redo
      // --------------------------------------------

      undoEdit: () => {
        const state = get();

        if (state.mode !== "edit") {
          return;
        }

        const result = undoEditorHistory(
          state.editorHistory,
          state.encounter,
        );

        if (
          result.encounter === state.encounter &&
          result.history === state.editorHistory
        ) {
          return;
        }

        set({
          encounter: result.encounter,
          revision: state.revision + 1,
          editorHistory: result.history,
        });
      },

      redoEdit: () => {
        const state = get();

        if (state.mode !== "edit") {
          return;
        }

        const result = redoEditorHistory(
          state.editorHistory,
          state.encounter,
        );

        if (
          result.encounter === state.encounter &&
          result.history === state.editorHistory
        ) {
          return;
        }

        set({
          encounter: result.encounter,
          revision: state.revision + 1,
          editorHistory: result.history,
        });
      },

      clearEditHistory: () => {
        const state = get();

        if (state.mode !== "edit") {
          return;
        }

        set({
          editorHistory: clearEditorHistory(
            state.editorHistory,
          ),
        });
      },
    };
  });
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
