
import {
  canUndoEditorHistory,
  canRedoEditorHistory,
} from "./editor-history";

import type {
  EditorHistory,
} from "./editor-history";

export type HistoryCommand = "undo" | "redo";

export interface HistoryShortcutInput {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented?: boolean;
  isComposing?: boolean;
}

export interface EditorHistoryPresentation {
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  redoLabel: string | null;
  pastCount: number;
  futureCount: number;
  limit: number;
  transactionActive: boolean;
}

export function getHistoryShortcut(
  event: HistoryShortcutInput,
): HistoryCommand | null {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    (!event.ctrlKey && !event.metaKey)
  ) {
    return null;
  }

  const key = event.key.toLowerCase();

  if (key === "z") {
    return event.shiftKey
      ? "redo"
      : "undo";
  }

  if (key === "y" && !event.shiftKey) {
    return "redo";
  }

  return null;
}

export function getEditorHistoryPresentation(
  history: EditorHistory,
): EditorHistoryPresentation {
  const undoEntry =
    history.past[history.past.length - 1];

  const redoEntry =
    history.future[history.future.length - 1];

  return {
    canUndo: canUndoEditorHistory(history),
    canRedo: canRedoEditorHistory(history),

    undoLabel: undoEntry?.label ?? null,
    redoLabel: redoEntry?.label ?? null,

    pastCount: history.past.length,
    futureCount: history.future.length,

    limit: history.limit,

    transactionActive:
      history.transaction !== null,
  };
}

export function resolveHistorySelection(
  selectedId: string | null,
  availableIds: readonly string[],
): string | null {
  if (
    selectedId !== null &&
    availableIds.includes(selectedId)
  ) {
    return selectedId;
  }

  return null;
}
