
import { useEffect, useRef, useState } from "react";

import type { FormEvent } from "react";

import { Grid3X3, X } from "lucide-react";

import { Button } from "../../components/ui";

import {
  useEncounterStore,
} from "../../stores/encounter-store";

import { uiStore } from "../../stores/ui-store";

import { editorStore } from "../../stores/editor-store";

import {
  validateNewBattlefield,
  MIN_BATTLEFIELD_DIMENSION,
  MAX_BATTLEFIELD_DIMENSION,
  MAX_BATTLEFIELD_NAME_LENGTH,
} from "./battlefield-editor";

interface NewBattlefieldDialogProps {
  onClose: () => void;
}

const INPUT_CLASS = [
  "w-full rounded-tactical",
  "border border-fnf-border",
  "bg-fnf-inset px-3 py-2",
  "font-data text-sm text-fnf-text",
  "focus:border-fnf-friendly focus:outline-none",
].join(" ");

export function NewBattlefieldDialog({
  onClose,
}: NewBattlefieldDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const createBattlefield = useEncounterStore(
    (state) => state.createBattlefield,
  );

  const [name, setName] = useState("New Battlefield");
  const [columns, setColumns] = useState("20");
  const [rows, setRows] = useState("15");

  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const input = {
    name,
    columns: Number(columns),
    rows: Number(rows),
  };

  const validationErrors =
    validateNewBattlefield(input);

  const valid = validationErrors.length === 0;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!valid || !confirmed) {
      return;
    }

    try {
      createBattlefield(input);

      editorStore.getState().resetEditor();

      uiStore.getState().resetEncounterUI(null);

      onClose();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to create battlefield.",
      );
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-battlefield-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={[
        "fixed inset-0 m-auto",
        "w-[460px] max-w-[calc(100vw-2rem)]",
        "max-h-[calc(100dvh-2rem)] overflow-y-auto",
        "rounded-panel border border-fnf-border-strong",
        "bg-fnf-surface p-0 text-fnf-text",
        "backdrop:bg-black/75",
      ].join(" ")}
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col"
      >
        <header className="flex items-center justify-between border-b border-fnf-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Grid3X3
              size={18}
              className="text-fnf-friendly"
            />

            <h2
              id="new-battlefield-title"
              className="font-tactical text-lg font-bold uppercase tracking-wider text-fnf-friendly"
            >
              New Battlefield
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="text-fnf-muted hover:text-fnf-text"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex flex-col gap-4 p-4">
          <label className="flex flex-col gap-1">
            <span className="font-tactical text-xs font-bold uppercase text-fnf-muted">
              Battlefield Name
            </span>

            <input
              className={INPUT_CLASS}
              value={name}
              maxLength={MAX_BATTLEFIELD_NAME_LENGTH}
              onChange={(event) =>
                setName(event.target.value)
              }
              required
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-tactical text-xs font-bold uppercase text-fnf-muted">
                Columns
              </span>

              <input
                type="number"
                className={INPUT_CLASS}
                min={MIN_BATTLEFIELD_DIMENSION}
                max={MAX_BATTLEFIELD_DIMENSION}
                step={1}
                value={columns}
                onChange={(event) =>
                  setColumns(event.target.value)
                }
                required
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-tactical text-xs font-bold uppercase text-fnf-muted">
                Rows
              </span>

              <input
                type="number"
                className={INPUT_CLASS}
                min={MIN_BATTLEFIELD_DIMENSION}
                max={MAX_BATTLEFIELD_DIMENSION}
                step={1}
                value={rows}
                onChange={(event) =>
                  setRows(event.target.value)
                }
                required
              />
            </label>
          </div>

          <div className="flex flex-col gap-2 rounded-tactical border border-fnf-border bg-fnf-inset p-3 font-data text-xs">
            <div className="flex justify-between">
              <span className="text-fnf-muted">
                Grid scale
              </span>

              <span className="text-fnf-primary">
                2 m/yd per square
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-fnf-muted">
                Total squares
              </span>

              <span>
                {valid
                  ? input.columns * input.rows
                  : "—"}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-fnf-muted">
                Physical dimensions
              </span>

              <span>
                {valid
                  ? `${input.columns * 2} × ${input.rows * 2} m/yd`
                  : "—"}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-fnf-muted">
                Initial terrain
              </span>

              <span>Default floor</span>
            </div>

            <div className="flex justify-between">
              <span className="text-fnf-muted">
                Initial combatants
              </span>

              <span>0</span>
            </div>
          </div>

          {!valid && (
            <div
              role="alert"
              className="text-xs text-fnf-danger"
            >
              {validationErrors.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="text-xs text-fnf-danger"
            >
              {error}
            </p>
          )}

          <label className="flex items-start gap-2 rounded-tactical border border-fnf-warning/40 bg-fnf-warning/5 p-3">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) =>
                setConfirmed(event.target.checked)
              }
              className="mt-0.5 accent-fnf-primary"
            />

            <span className="text-xs text-fnf-warning">
              Replace the current encounter, including
              its battlefield, combatants and local recovery save.
              Unsaved encounter data will be lost.
            </span>
          </label>
        </div>

        <footer className="flex justify-end gap-2 border-t border-fnf-border px-4 py-3">
          <Button
            variant="secondary"
            onClick={onClose}
          >
            Cancel
          </Button>

          <button
            type="submit"
            disabled={!valid || !confirmed}
            className={[
              "rounded-tactical border",
              "border-fnf-friendly bg-fnf-friendly/10",
              "px-3 py-2 font-tactical text-sm",
              "font-bold uppercase text-fnf-friendly",
              "hover:bg-fnf-friendly/20",
              "disabled:cursor-not-allowed disabled:opacity-40",
            ].join(" ")}
          >
            Create Battlefield
          </button>
        </footer>
      </form>
    </dialog>
  );
}
