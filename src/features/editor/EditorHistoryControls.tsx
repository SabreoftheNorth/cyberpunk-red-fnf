
import { useEffect } from "react";

import {
  Undo2,
  Redo2,
} from "lucide-react";

import {
  encounterStore,
  useEncounterStore,
} from "../../stores/encounter-store";

import {
  editorStore,
} from "../../stores/editor-store";

import {
  uiStore,
} from "../../stores/ui-store";

import {
  getHistoryShortcut,
  getEditorHistoryPresentation,
  resolveHistorySelection,
} from "./history-presentation";

import type {
  HistoryCommand,
} from "./history-presentation";

// ==================================================
// Keyboard focus protection
// ==================================================

function isEditableTarget(
  target: EventTarget | null,
): boolean {
  if (!(target instanceof Element)) {
    return false;
  }

  if (
    target.closest(
      "input, textarea, select, [role='textbox']",
    )
  ) {
    return true;
  }

  return (
    target instanceof HTMLElement &&
    target.isContentEditable
  );
}

function hasOpenDialog(): boolean {
  return (
    document.querySelector("dialog[open]") !== null
  );
}

// ==================================================
// Selection synchronization
// ==================================================

function synchronizeSelection() {
  const encounter =
    encounterStore.getState().encounter;

  const availableIds = encounter.combatants
    .filter(
      (combatant) =>
        combatant.participation !== "removed",
    )
    .map((combatant) => combatant.id);

  const ui = uiStore.getState();

  const selectedId = resolveHistorySelection(
    ui.selection.selectedCombatantId,
    availableIds,
  );

  if (
    selectedId !==
    ui.selection.selectedCombatantId
  ) {
    ui.selectCombatant(selectedId);
    ui.selectAttackProfile(null);
  }

  const editor = editorStore.getState();

  if (
    editor.deploymentCombatantId !== null &&
    !availableIds.includes(
      editor.deploymentCombatantId,
    )
  ) {
    editorStore.setState({
      deploymentCombatantId: null,
      tool:
        editor.tool === "deploy-combatant"
          ? "inspect"
          : editor.tool,
    });
  }
}

// ==================================================
// Execute a history command
// ==================================================

function executeHistoryCommand(
  command: HistoryCommand,
): boolean {
  const state = encounterStore.getState();

  if (state.mode !== "edit") {
    return false;
  }

  const presentation =
    getEditorHistoryPresentation(
      state.editorHistory,
    );

  if (
    command === "undo" &&
    !presentation.canUndo
  ) {
    return false;
  }

  if (
    command === "redo" &&
    !presentation.canRedo
  ) {
    return false;
  }

  try {
    if (command === "undo") {
      state.undoEdit();
    } else {
      state.redoEdit();
    }

    synchronizeSelection();

    return true;
  } catch (error) {
    window.alert(
      error instanceof Error
        ? error.message
        : "Unable to restore editor history.",
    );

    return false;
  }
}

// ==================================================
// History controls
// ==================================================

export function EditorHistoryControls() {
  const history = useEncounterStore(
    (state) => state.editorHistory,
  );

  const mode = useEncounterStore(
    (state) => state.mode,
  );

  const presentation =
    getEditorHistoryPresentation(history);

  const undoEnabled =
    mode === "edit" && presentation.canUndo;

  const redoEnabled =
    mode === "edit" && presentation.canRedo;

  useEffect(() => {
    function handleKeyDown(
      event: KeyboardEvent,
    ) {
      if (
        encounterStore.getState().mode !==
          "edit" ||
        isEditableTarget(event.target) ||
        hasOpenDialog()
      ) {
        return;
      }

      const command =
        getHistoryShortcut(event);

      if (!command) {
        return;
      }

      event.preventDefault();

      if (event.repeat) {
        return;
      }

      executeHistoryCommand(command);
    }

    window.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, []);

  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label="Editor history"
    >
      <button
        type="button"
        disabled={!undoEnabled}
        aria-label="Undo editor change"
        title={
          presentation.undoLabel
            ? `Undo: ${presentation.undoLabel} (Ctrl+Z)`
            : "Nothing to undo (Ctrl+Z)"
        }
        onClick={() =>
          executeHistoryCommand("undo")
        }
        className={[
          "flex h-7 items-center gap-1",
          "rounded-tactical border px-2",
          "font-tactical text-xs font-bold uppercase",
          "border-fnf-border text-fnf-text",
          "hover:border-fnf-friendly",
          "hover:text-fnf-friendly",
          "disabled:cursor-not-allowed",
          "disabled:opacity-40",
          "disabled:hover:border-fnf-border",
          "disabled:hover:text-fnf-text",
        ].join(" ")}
      >
        <Undo2 size={13} />
        Undo
      </button>

      <button
        type="button"
        disabled={!redoEnabled}
        aria-label="Redo editor change"
        title={
          presentation.redoLabel
            ? `Redo: ${presentation.redoLabel} (Ctrl+Shift+Z)`
            : "Nothing to redo (Ctrl+Shift+Z)"
        }
        onClick={() =>
          executeHistoryCommand("redo")
        }
        className={[
          "flex h-7 items-center gap-1",
          "rounded-tactical border px-2",
          "font-tactical text-xs font-bold uppercase",
          "border-fnf-border text-fnf-text",
          "hover:border-fnf-friendly",
          "hover:text-fnf-friendly",
          "disabled:cursor-not-allowed",
          "disabled:opacity-40",
          "disabled:hover:border-fnf-border",
          "disabled:hover:text-fnf-text",
        ].join(" ")}
      >
        <Redo2 size={13} />
        Redo
      </button>

      <span
        className="font-data text-[10px] text-fnf-muted"
        aria-live="polite"
      >
        {presentation.transactionActive
          ? "Stroke in progress"
          : `History: ${presentation.pastCount}/${presentation.limit}`}
      </span>
    </div>
  );
}
