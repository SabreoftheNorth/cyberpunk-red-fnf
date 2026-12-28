import type { Encounter } from "../../domain/models";

export const DEFAULT_EDITOR_HISTORY_LIMIT = 50;

export interface EditorHistoryEntry {
  label: string;
  before: Encounter;
  after: Encounter;
}

export interface EditorHistoryTransaction {
  label: string;
  before: Encounter;
}

export interface EditorHistory {
  past: EditorHistoryEntry[];
  future: EditorHistoryEntry[];
  transaction: EditorHistoryTransaction | null;
  limit: number;
}

export interface EditorHistoryResult {
  history: EditorHistory;
  encounter: Encounter;
}

export function createEditorHistory(
  limit = DEFAULT_EDITOR_HISTORY_LIMIT,
): EditorHistory {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError(
      "History limit must be a positive integer.",
    );
  }

  return {
    past: [],
    future: [],
    transaction: null,
    limit,
  };
}

export function clearEditorHistory(
  history: EditorHistory,
): EditorHistory {
  return createEditorHistory(history.limit);
}

export function canUndoEditorHistory(
  history: EditorHistory,
): boolean {
  return (
    history.transaction === null &&
    history.past.length > 0
  );
}

export function canRedoEditorHistory(
  history: EditorHistory,
): boolean {
  return (
    history.transaction === null &&
    history.future.length > 0
  );
}

export function recordEditorChange(
  history: EditorHistory,
  before: Encounter,
  after: Encounter,
  label: string,
): EditorHistory {
  if (before.id !== after.id) {
    throw new Error(
      "Cannot record changes between different encounters.",
    );
  }

  if (before === after) {
    return history;
  }

  if (history.transaction !== null) {
    if (history.transaction.before.id !== before.id) {
      throw new Error(
        "Editor transaction belongs to another encounter.",
      );
    }

    return history;
  }

  const entry: EditorHistoryEntry = {
    label,
    before,
    after,
  };

  return {
    ...history,
    past: [...history.past, entry].slice(
      -history.limit,
    ),
    future: [],
  };
}

export function beginEditorTransaction(
  history: EditorHistory,
  encounter: Encounter,
  label: string,
): EditorHistory {
  if (history.transaction !== null) {
    throw new Error(
      "An editor transaction is already active.",
    );
  }

  return {
    ...history,
    transaction: {
      label,
      before: encounter,
    },
  };
}

export function commitEditorTransaction(
  history: EditorHistory,
  encounter: Encounter,
): EditorHistory {
  const transaction = history.transaction;

  if (transaction === null) {
    return history;
  }

  return recordEditorChange(
    {
      ...history,
      transaction: null,
    },
    transaction.before,
    encounter,
    transaction.label,
  );
}

export function cancelEditorTransaction(
  history: EditorHistory,
  encounter: Encounter,
): EditorHistoryResult {
  const transaction = history.transaction;

  if (transaction === null) {
    return { history, encounter };
  }

  if (transaction.before.id !== encounter.id) {
    throw new Error(
      "Cannot cancel a transaction in another encounter.",
    );
  }

  return {
    history: {
      ...history,
      transaction: null,
    },
    encounter: transaction.before,
  };
}

export function undoEditorHistory(
  history: EditorHistory,
  encounter: Encounter,
): EditorHistoryResult {
  if (!canUndoEditorHistory(history)) {
    return { history, encounter };
  }

  const entry = history.past[
    history.past.length - 1
  ];

  if (entry.after !== encounter) {
    throw new Error(
      "Current encounter does not match editor history.",
    );
  }

  return {
    history: {
      ...history,
      past: history.past.slice(0, -1),
      future: [...history.future, entry],
    },
    encounter: entry.before,
  };
}

export function redoEditorHistory(
  history: EditorHistory,
  encounter: Encounter,
): EditorHistoryResult {
  if (!canRedoEditorHistory(history)) {
    return { history, encounter };
  }

  const entry = history.future[
    history.future.length - 1
  ];

  if (entry.before !== encounter) {
    throw new Error(
      "Current encounter does not match editor history.",
    );
  }

  return {
    history: {
      ...history,
      past: [...history.past, entry].slice(
        -history.limit,
      ),
      future: history.future.slice(0, -1),
    },
    encounter: entry.after,
  };
}
