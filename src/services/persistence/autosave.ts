import { createStore } from "zustand/vanilla";
import type { createEncounterStore, EncounterState } from "../../stores/encounter-store";
import { decode, encode, type RecoveryRow, type RecoveryStorage, StorageConflict } from "./database";
import { captureRecovery, restoreRecovery } from "./recovery";

interface SaveStatus {
  phase: "loading" | "ready" | "restored" | "saving" | "saved" | "read-error" | "write-error" | "conflict";
  revision?: number;
  savedAt?: string;
  error?: string;
}

function message(error: unknown) {
  return error instanceof Error ? error.message : "Local storage unavailable.";
}

async function readWithTimeout(storage: RecoveryStorage) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([storage.read(), new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Storage is blocked or unavailable.")), 5000);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

export function createAutosave(store: ReturnType<typeof createEncounterStore>, storage: RecoveryStorage) {
  const status = createStore<SaveStatus>(() => ({ phase: "loading" }));
  const initial = store.getState();
  let last: RecoveryRow | undefined;
  let highWater = -1;
  let tail = Promise.resolve();
  let unsubscribe: (() => void) | undefined;

  // Capture only completed store publishes. Queue immutable state references,
  // without retaining the undo stack, previous snapshots or current draft.
  function enqueue(state: EncounterState, retry = false) {
    if (state.editorHistory.transaction || state.revision < highWater ||
        (!retry && state.revision === highWater) || status.getState().phase === "conflict") return;
    const snapshot = captureRecovery(state);
    if (!snapshot) return;
    const { revision } = snapshot;
    highWater = revision;
    status.setState({ phase: "saving", error: undefined });
    tail = tail.then(async () => {
      if (status.getState().phase === "conflict") return;
      try {
        const data = JSON.stringify(snapshot);
        // Validate the exact serialized representation before replacing a good save.
        restoreRecovery(JSON.parse(data));
        const next = await encode(data, revision);
        await storage.replace(last, next);
        last = next;
        status.setState({ revision, savedAt: next.savedAt, phase: highWater === revision ? "saved" : "saving" });
      } catch (error) {
        if (error instanceof StorageConflict || highWater === revision) {
          status.setState({ phase: error instanceof StorageConflict ? "conflict" : "write-error", error: message(error) });
        }
      }
    });
  }

  async function start() {
    status.setState({ phase: "loading", error: undefined });
    try {
      const row = await readWithTimeout(storage);
      if (row !== undefined) {
        const state = restoreRecovery(await decode(row));
        if (store.getState() !== initial) throw new StorageConflict();
        last = row;
        highWater = state.revision;
        store.setState({ ...state, mode: state.session ? "combat" : "edit" });
        status.setState({ phase: "restored", revision: row.revision, savedAt: row.savedAt });
      } else {
        status.setState({ phase: "ready" });
        if (store.getState() !== initial) enqueue(store.getState());
      }
      unsubscribe = store.subscribe(state => enqueue(state));
    } catch (error) {
      // No writes before a successful read. Never overwrite unreadable or
      // future-version data with the development fixture or a later edit.
      status.setState({ phase: error instanceof StorageConflict ? "conflict" : "read-error", error: message(error) });
    }
  }
  return {
    status, start,
    async retry() {
      if (status.getState().phase === "read-error") await start();
      else if (status.getState().phase === "write-error") enqueue(store.getState(), true);
      await tail;
    },
    idle: () => tail,
    stop: () => unsubscribe?.(),
  };
}
