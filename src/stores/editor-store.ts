
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import {
  WAREHOUSE_FLOOR_ID,
} from "../domain/fixtures/warehouse-content";

import type {
  TerrainEditorTool,
} from "../features/editor/terrain-editor";

export interface EditorState {
  tool: TerrainEditorTool;
  terrainDefinitionId: string;
}

export interface EditorActions {
  setTool: (tool: TerrainEditorTool) => void;

  selectTerrain: (
    terrainDefinitionId: string,
  ) => void;

  resetEditor: () => void;
}

export type EditorStore =
  EditorState & EditorActions;

export function createEditorStore() {
  return createStore<EditorStore>()((set) => ({
    tool: "inspect",

    terrainDefinitionId: WAREHOUSE_FLOOR_ID,

    setTool: (tool) => set({ tool }),

    selectTerrain: (terrainDefinitionId) =>
      set({
        terrainDefinitionId,
        tool: "paint",
      }),

    resetEditor: () =>
      set({
        tool: "inspect",
        terrainDefinitionId: WAREHOUSE_FLOOR_ID,
      }),
  }));
}

export const editorStore = createEditorStore();

export function useEditorStore<T>(
  selector: (state: EditorStore) => T,
): T {
  return useStore(editorStore, selector);
}
