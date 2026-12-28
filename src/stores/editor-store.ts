
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import {
  WAREHOUSE_FLOOR_ID,
  WAREHOUSE_WALL,
} from "../domain/fixtures/warehouse-content";

import type {
  TerrainEditorTool,
} from "../features/editor/terrain-editor";

export type EditorTool =
  | TerrainEditorTool
  | "place-object"
  | "remove-object"
  | "deploy-combatant";

export interface EditorState {
  tool: EditorTool;

  terrainDefinitionId: string;

  objectDefinitionId: string;

  deploymentCombatantId: string | null;
}

export interface EditorActions {
  setTool: (tool: EditorTool) => void;

  selectTerrain: (
    terrainDefinitionId: string,
  ) => void;

  selectObject: (
    objectDefinitionId: string,
  ) => void;

  selectDeploymentCombatant: (
    combatantId: string,
  ) => void;

  resetEditor: () => void;
}

export type EditorStore =
  EditorState & EditorActions;

function createInitialEditorState(): EditorState {
  return {
    tool: "inspect",

    terrainDefinitionId: WAREHOUSE_FLOOR_ID,

    objectDefinitionId: WAREHOUSE_WALL.id,

    deploymentCombatantId: null,
  };
}

export function createEditorStore() {
  return createStore<EditorStore>()((set) => ({
    ...createInitialEditorState(),

    setTool: (tool) => set({ tool }),

    selectTerrain: (terrainDefinitionId) =>
      set({
        terrainDefinitionId,
        tool: "paint",
      }),

    selectObject: (objectDefinitionId) =>
      set({
        objectDefinitionId,
        tool: "place-object",
      }),

    selectDeploymentCombatant: (combatantId) =>
      set({
        deploymentCombatantId: combatantId,
        tool: "deploy-combatant",
      }),

    resetEditor: () =>
      set(createInitialEditorState()),
  }));
}

export const editorStore = createEditorStore();

export function useEditorStore<T>(
  selector: (state: EditorStore) => T,
): T {
  return useStore(editorStore, selector);
}
