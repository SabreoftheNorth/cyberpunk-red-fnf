import { useState } from "react";
import { useStore } from "zustand";
import { CommandDialog } from "../../features/combat/CommandDialog";
import { useEncounterStore } from "../../stores/encounter-store";
import { autosave } from "../../stores/recovery-store";
import { Button } from "../ui";

export function RecoveryStatus() {
  const [open, setOpen] = useState(false);
  const { phase, savedAt, revision, error } = useStore(autosave.status);
  const preview = useEncounterStore(s => !s.session && s.encounter.status !== "preparation");
  const draft = useEncounterStore(s => !!s.session?.pending || !!s.session?.pendingAttack || !!s.editorHistory.transaction);
  const label = {
    loading: "Checking storage…", ready: "Autosave ready", saving: "Saving…",
    saved: "Saved · r" + revision, restored: "Restored · r" + revision,
    "read-error": "Recovery unavailable · memory only",
    "write-error": "Save failed · memory only",
    conflict: "Save conflict · memory only",
  }[phase];
  return <>
    <button type="button" aria-haspopup="dialog" title="Local recovery details" onClick={() => setOpen(true)}
      className="rounded-tactical border border-fnf-border px-2 py-1 font-data text-xs hover:bg-fnf-hover">
      <span role={error ? "alert" : "status"} className={error ? "text-fnf-warning" : "text-fnf-muted"}>
        {error || phase === "loading" ? label : preview ? "Preview · unsaved" : draft ? "Draft · memory only" : label}
      </span>
    </button>
    {open && <CommandDialog title="Local recovery" close={() => setOpen(false)} error={error ?? ""}
      actions={(phase === "read-error" || phase === "write-error") &&
        <Button disabled={phase === "write-error" && (draft || preview)} onClick={() => void autosave.retry()}>
          {phase === "read-error" ? "Retry storage" : "Retry save"}
        </Button>}>
      <strong>{label}</strong>
      {savedAt && <p>Last local save · revision {revision} · {new Date(savedAt).toLocaleString()}</p>}
      {error && <p>Play can continue in memory. Unsaved progress will be lost on reload. Existing data is preserved.</p>}
      {preview && <p>The development preview is excluded. Create or import a battlefield to start saving.</p>}
      <p>This browser keeps one encounter for this site. Reload restores the last successful save.
        Wait for Saved before closing the tab. Creating or importing a battlefield replaces that save.</p>
      <p>Movement previews, unfinished editor strokes, unrolled checks, attack declarations and UI preferences stay in memory.
        Committed tasks and Held Actions resume where you left them.</p>
    </CommandDialog>}
  </>;
}
