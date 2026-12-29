
import {
  useRef,
  useState,
} from "react";

import type {
  ChangeEvent,
} from "react";

import {
  Download,
  Upload,
} from "lucide-react";

import {
  Button,
} from "../../components/ui";

import {
  encounterStore,
} from "../../stores/encounter-store";

import {
  editorStore,
} from "../../stores/editor-store";

import {
  uiStore,
} from "../../stores/ui-store";

import {
  MAX_BATTLEFIELD_FILE_BYTES,
} from "../../domain/serialization/battlefield-json";

import {
  exportBattlefieldFile,
  importBattlefieldFile,
} from "./battlefield-files";

// ==================================================
// Browser download
// ==================================================

function downloadJSON(
  filename: string,
  json: string,
) {
  const blob = new Blob(
    [json],
    {
      type: "application/json;charset=utf-8",
    },
  );

  const url = URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(anchor);

  try {
    anchor.click();
  } finally {
    anchor.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}

// ==================================================
// File controls
// ==================================================

export function BattlefieldFileControls() {
  const inputRef =
    useRef<HTMLInputElement | null>(null);

  const importingRef = useRef(false);

  const [busy, setBusy] = useState(false);

  const [message, setMessage] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  function handleExport() {
    setMessage(null);
    setError(null);

    try {
      const state =
        encounterStore.getState();

      if (state.mode !== "edit") {
        return;
      }

      if (
        state.editorHistory.transaction !== null
      ) {
        throw new Error(
          "Finish the current editor stroke before exporting.",
        );
      }

      const file = exportBattlefieldFile(
        state.encounter,
      );

      downloadJSON(
        file.filename,
        file.json,
      );

      setMessage(
        `Export requested: ${file.filename}`,
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to export battlefield.",
      );
    }
  }

  async function handleImport(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file =
      event.currentTarget.files?.[0];

    // Allow the same file to be selected again.

    event.currentTarget.value = "";

    if (!file || importingRef.current) {
      return;
    }

    importingRef.current = true;

    setBusy(true);
    setMessage(null);
    setError(null);

    const initialState =
      encounterStore.getState();

    try {
      if (initialState.mode !== "edit") {
        throw new Error(
          "Battlefield import requires Edit mode.",
        );
      }

      if (
        initialState.editorHistory.transaction
          !== null
      ) {
        throw new Error(
          "Finish the current editor stroke before importing.",
        );
      }

      if (
        file.size >
        MAX_BATTLEFIELD_FILE_BYTES
      ) {
        throw new Error(
          "Battlefield file exceeds the 10 MiB limit.",
        );
      }

      const json = await file.text();

      const imported =
        importBattlefieldFile(json);

      const currentState =
        encounterStore.getState();

      // Prevent an asynchronous file read
      // from replacing a different encounter
      // or overwriting newer editor changes.

      if (
        currentState.mode !== "edit" ||
        currentState.encounter !==
          initialState.encounter ||
        currentState.editorHistory !==
          initialState.editorHistory
      ) {
        throw new Error(
          "The editor changed during import. Please select the file again.",
        );
      }

      const warningText =
        imported.warnings.length > 0
          ? "\n\nWarnings:\n" +
            imported.warnings.join("\n")
          : "";

      const confirmed = window.confirm(
        `Import "${imported.templateName}"?\n\n` +
        "This will replace the current encounter, " +
        "including combatants, editor history and the local recovery save." +
        warningText,
      );

      if (!confirmed) {
        return;
      }

      // Use the existing store actions so
      // history is reset consistently.

      currentState.loadEncounter(
        imported.encounter,
      );

      encounterStore.getState()
        .setMode("edit");

      editorStore.getState()
        .resetEditor();

      uiStore.getState()
        .resetEncounterUI(null);

      setMessage(
        `Imported: ${imported.templateName}`,
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to import battlefield.",
      );
    } finally {
      importingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        aria-label="Select battlefield JSON file"
        onChange={handleImport}
      />

      <Button
        variant="secondary"
        size="sm"
        icon={<Upload size={13} />}
        disabled={busy}
        onClick={() =>
          inputRef.current?.click()
        }
      >
        {busy
          ? "Importing..."
          : "Import Battlefield"}
      </Button>

      <Button
        variant="secondary"
        size="sm"
        icon={<Download size={13} />}
        disabled={busy}
        onClick={handleExport}
      >
        Export Battlefield
      </Button>

      {message && (
        <span
          role="status"
          className="font-data text-[10px] text-fnf-success"
        >
          {message}
        </span>
      )}

      {error && (
        <div
          role="alert"
          className="max-h-24 w-full overflow-auto whitespace-pre-wrap break-words font-data text-[10px] text-fnf-danger"
        >
          {error}
        </div>
      )}
    </div>
  );
}
