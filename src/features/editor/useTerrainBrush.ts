
import { useEffect, useRef } from "react";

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

import type {
  EditorHistoryTransaction,
} from "./editor-history";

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
  transaction: EditorHistoryTransaction;
}

const STROKE_LABELS: Record<BrushTool, string> = {
  paint: "Paint terrain",
  erase: "Erase terrain",
  "place-object": "Place objects",
  "remove-object": "Remove objects",
};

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

  // ----------------------------------------------
  // Finish the current brush transaction
  // ----------------------------------------------

  function stop() {
    const context = strokeContext.current;

    painting.current = false;
    lastCell.current = null;
    strokeContext.current = null;

    if (!context) {
      return;
    }

    const state = encounterStore.getState();

    if (
      state.mode === "edit" &&
      state.encounter.id === context.encounterId &&
      state.editorHistory.transaction ===
        context.transaction
    ) {
      state.commitEditTransaction();
    }
  }

  // ----------------------------------------------
  // Cancel a failed brush transaction
  // ----------------------------------------------

  function cancel() {
    const context = strokeContext.current;

    painting.current = false;
    lastCell.current = null;
    strokeContext.current = null;

    if (!context) {
      return;
    }

    const state = encounterStore.getState();

    if (
      state.mode === "edit" &&
      state.encounter.id === context.encounterId &&
      state.editorHistory.transaction ===
        context.transaction
    ) {
      state.cancelEditTransaction();
    }
  }

  // ----------------------------------------------
  // Global interaction cleanup
  // ----------------------------------------------

  useEffect(() => {
    function handleMouseUp(event: MouseEvent) {
      if (event.button === 0) {
        stop();
      }
    }

    function handleBlur() {
      stop();
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        stop();
      }
    }

    const unsubscribeEditor = editorStore.subscribe(
      (state, previous) => {
        if (
          state.tool !== previous.tool ||
          state.terrainDefinitionId !==
            previous.terrainDefinitionId ||
          state.objectDefinitionId !==
            previous.objectDefinitionId ||
          state.deploymentCombatantId !==
            previous.deploymentCombatantId
        ) {
          stop();
        }
      },
    );

    const unsubscribeUI = uiStore.subscribe(
      (state, previous) => {
        if (
          state.battlefield.viewportTool !==
          previous.battlefield.viewportTool
        ) {
          stop();
        }
      },
    );

    const unsubscribeEncounter =
      encounterStore.subscribe((state) => {
        const context = strokeContext.current;

        if (
          context &&
          (
            state.mode !== "edit" ||
            state.encounter.id !==
              context.encounterId ||
            state.editorHistory.transaction !==
              context.transaction
          )
        ) {
          stop();
        }
      });

    window.addEventListener(
      "mouseup",
      handleMouseUp,
    );

    window.addEventListener(
      "blur",
      handleBlur,
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    return () => {
      unsubscribeEditor();
      unsubscribeUI();
      unsubscribeEncounter();

      window.removeEventListener(
        "mouseup",
        handleMouseUp,
      );

      window.removeEventListener(
        "blur",
        handleBlur,
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      stop();
    };
  }, []);

  // ----------------------------------------------
  // Apply a portion of the current stroke
  // ----------------------------------------------

  function apply(positions: GridPosition[]) {
    const state = encounterStore.getState();
    const editor = editorStore.getState();
    const context = strokeContext.current;

    if (
      !context ||
      state.mode !== "edit" ||
      state.encounter.id !== context.encounterId ||
      state.editorHistory.transaction !==
        context.transaction ||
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

    try {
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
    } catch (error) {
      cancel();

      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to apply editor stroke.",
      );
    }
  }

  // ----------------------------------------------
  // Begin an editor interaction
  // ----------------------------------------------

  function start(cell: GridPosition | null) {
    stop();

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

    // Deployment is a single operation,
    // not a continuous brush transaction.

    if (editor.tool === "deploy-combatant") {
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

    try {
      state.beginEditTransaction(
        STROKE_LABELS[editor.tool],
      );
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to begin editor stroke.",
      );

      return true;
    }

    const transaction =
      encounterStore.getState()
        .editorHistory.transaction;

    if (!transaction) {
      return true;
    }

    strokeContext.current = {
      encounterId: state.encounter.id,
      tool: editor.tool,
      terrainDefinitionId:
        editor.terrainDefinitionId,
      objectDefinitionId:
        editor.objectDefinitionId,
      transaction,
    };

    painting.current = true;
    lastCell.current = cell;

    apply([cell]);

    return true;
  }

  // ----------------------------------------------
  // Continue a brush stroke
  // ----------------------------------------------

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
