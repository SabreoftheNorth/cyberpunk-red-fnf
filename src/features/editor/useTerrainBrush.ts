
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

import type {
  EditorTool,
} from "../../stores/editor-store";

import { uiStore } from "../../stores/ui-store";

import { getStrokeCells } from "./terrain-editor";

type BrushTool = Exclude<
  EditorTool,
  "inspect" | "deploy-combatant"
>;

interface StrokeContext {
  encounterId: string;

  tool: BrushTool;

  terrainDefinitionId: string;

  objectDefinitionId: string;
}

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

  const strokeContext =
    useRef<StrokeContext | null>(null);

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
      editor.objectDefinitionId !==
        context.objectDefinitionId ||
      uiStore.getState().battlefield.viewportTool !==
        "inspect"
    ) {
      stop();
      return;
    }

    switch (context.tool) {
      case "paint":
        state.applyTerrainStroke({
          tool: "paint",

          terrainDefinitionId:
            context.terrainDefinitionId,

          positions,
        });

        break;

      case "erase":
        state.applyTerrainStroke({
          tool: "erase",
          positions,
        });

        break;

      case "place-object":
        state.applyObjectStroke({
          tool: "place-object",

          objectDefinitionId:
            context.objectDefinitionId,

          positions,
        });

        break;

      case "remove-object":
        state.applyObjectStroke({
          tool: "remove-object",
          positions,
        });

        break;
    }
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

    if (
      uiStore.getState().battlefield.viewportTool !==
      "inspect"
    ) {
      return false;
    }

    if (editor.tool === "deploy-combatant") {
      stop();

      if (!editor.deploymentCombatantId) {
        return true;
      }

      try {
        state.deployCombatant(
          editor.deploymentCombatantId,
          cell,
        );
      } catch (error) {
        window.alert(
          error instanceof Error
            ? error.message
            : "Invalid deployment position.",
        );
      }

      return true;
    }

    strokeContext.current = {
      encounterId: state.encounter.id,

      tool: editor.tool,

      terrainDefinitionId:
        editor.terrainDefinitionId,

      objectDefinitionId:
        editor.objectDefinitionId,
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

    const cells = previous
      ? getStrokeCells(previous, cell).slice(1)
      : [cell];

    apply(cells);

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
