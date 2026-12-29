
import {
  Crosshair,
  PencilRuler,
} from "lucide-react";

import {
  useEncounterStore,
} from "../../stores/encounter-store";

import type {
  WorkspaceMode,
} from "../../stores/encounter-store";

export function WorkspaceModeSelector() {
  const mode = useEncounterStore(
    (state) => state.mode,
  );

  const setMode = useEncounterStore(
    (state) => state.setMode,
  );

  const locked = useEncounterStore(state => !!state.session);
  const options = [
    {
      id: "edit" as const,
      label: "Edit Mode",
      icon: PencilRuler,
    },
    {
      id: "combat" as const,
      label: "Combat Mode",
      icon: Crosshair,
    },
  ];

  function changeMode(nextMode: WorkspaceMode) {
    setMode(nextMode);
  }

  return (
    <div
      role="group"
      aria-label="Workspace mode"
      className="flex shrink-0 items-center gap-1"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = mode === option.id;

        return (
          <button
            key={option.id}
            type="button"
            disabled={locked && !active}
            title={locked && !active ? "Editor locked for this combat session" : undefined}
            aria-pressed={active}
            onClick={() => changeMode(option.id)}
            className={[
              "flex h-7 items-center gap-1.5 disabled:opacity-40",
              "rounded-tactical border px-2",
              "font-tactical text-xs font-bold uppercase",
              active
                ? option.id === "edit"
                  ? "border-fnf-friendly bg-fnf-friendly/10 text-fnf-friendly"
                  : "border-fnf-primary bg-fnf-primary/10 text-fnf-primary"
                : "border-fnf-border text-fnf-muted hover:bg-fnf-hover",
            ].join(" ")}
          >
            <Icon size={13} />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
