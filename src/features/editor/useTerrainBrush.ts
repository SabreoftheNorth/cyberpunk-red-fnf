
import { useRef } from "react";

import type {
  GridPosition,
} from "../../domain/models";

import {
  encounterStore,
  useEncounterStore,
} from "../../stores/encounter-store";

import {
  editorStore,
  useEditorStore,
} from "../../stores/editor-store";

import { uiStore } from "../../stores/ui-store";

import { getStrokeCells } from "./terrain-editor";

export function useTerrainBrush() {
  const mode = useEncounterStore(
    (state) => state.mode,
  );

  const tool = useEditorStore(
    (state) => state.tool,
  );

  const lastCell = useRef<GridPosition | null>(
    null,
  );

  const painting = useRef(false);

  const strokeContext = useRef<{
    encounterId: string;
    tool: "paint" | "erase";
    terrainDefinitionId: string;
  } | null>(null);

  const enabled =
    mode === "edit" && tool !== "inspect";

  function stop() {
    painting.current = false;
    lastCell.current = null;
    strokeContext.current = null;
  }

  function apply(positions: GridPosition[]) {
    const state = encounterStore.getState();
    const editor = editorStore.getState();
    const context = strokeContext.current;

    if (
      !context ||
      state.mode !== "edit" ||
      state.encounter.id !== context.encounterId ||
      editor.tool !== context.tool ||
      editor.terrainDefinitionId !==
        context.terrainDefinitionId ||
      uiStore.getState().battlefield.viewportTool !==
        "inspect"
    ) {
      stop();
      return;
    }

    state.applyTerrainStroke(
      context.tool === "paint"
        ? {
            tool: "paint",
            terrainDefinitionId:
              context.terrainDefinitionId,
            positions,
          }
        : {
            tool: "erase",
            positions,
          },
    );
  }

  function start(cell: GridPosition | null) {
    const state = encounterStore.getState();
    const editor = editorStore.getState();

    if (
      state.mode !== "edit" ||
      editor.tool === "inspect" ||
      !cell
    ) {
      return false;
    }

    strokeContext.current = {
      encounterId: state.encounter.id,
      tool: editor.tool,
      terrainDefinitionId:
        editor.terrainDefinitionId,
    };

    painting.current = true;
    lastCell.current = cell;

    apply([cell]);

    return true;
  }

  function move(cell: GridPosition | null) {
    if (!painting.current) {
      return false;
    }

    if (!cell) {
      lastCell.current = null;
      return true;
    }

    const previous = lastCell.current;

    if (
      previous?.x === cell.x &&
      previous?.y === cell.y
    ) {
      return true;
    }

    apply(
      previous
        ? getStrokeCells(previous, cell)
        : [cell],
    );

    if (painting.current) {
      lastCell.current = cell;
    }

    return true;
  }

  return {
    enabled,
    start,
    move,
    stop,
  };
}
