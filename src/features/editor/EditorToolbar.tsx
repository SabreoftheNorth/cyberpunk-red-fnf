
import { useState } from "react";

import {
  Plus,
  RotateCcw,
} from "lucide-react";

import { Button } from "../../components/ui";

import {
  useEncounterStore,
} from "../../stores/encounter-store";

import {
  editorStore,
  useEditorStore,
} from "../../stores/editor-store";

import { uiStore } from "../../stores/ui-store";

import {
  NewBattlefieldDialog,
} from "./NewBattlefieldDialog";

import { TerrainPalette } from "./TerrainPalette";

export function EditorToolbar() {
  const encounter = useEncounterStore(
    (state) => state.encounter,
  );

  const resetDevelopmentEncounter = useEncounterStore(
    (state) => state.resetDevelopmentEncounter,
  );

  const tool = useEditorStore(
    (state) => state.tool,
  );

  const [showNewDialog, setShowNewDialog] =
    useState(false);

  const { columns, rows } =
    encounter.battlefield.grid.dimensions;

  function handleResetWarehouse() {
    const confirmed = window.confirm(
      "Replace the current encounter with the development Warehouse? Unsaved encounter data will be lost.",
    );

    if (!confirmed) {
      return;
    }

    resetDevelopmentEncounter();

    editorStore.getState().resetEditor();

    uiStore.getState().resetEncounterUI(null);
  }

  return (
    <section className="flex min-h-0 flex-col justify-center gap-1 overflow-y-auto rounded-panel border border-fnf-friendly/40 bg-fnf-surface px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-tactical text-sm font-bold uppercase tracking-wider text-fnf-friendly">
          Battlefield Editor
        </span>

        <span className="font-data text-[10px] uppercase text-fnf-muted">
          {columns} × {rows} //{" "}
          {encounter.battlefield.terrain.tiles.length} terrain overrides
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="friendly"
          size="sm"
          icon={<Plus size={14} />}
          onClick={() => setShowNewDialog(true)}
        >
          New Battlefield
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={<RotateCcw size={13} />}
          onClick={handleResetWarehouse}
        >
          Load Warehouse
        </Button>

        <div className="h-6 w-px bg-fnf-border" />

        <TerrainPalette />
      </div>

      <span className="font-data text-[10px] text-fnf-muted">
        {tool === "paint"
          ? "Left-click or drag to paint terrain."
          : tool === "erase"
            ? "Left-click or drag to restore default terrain."
            : "Inspect combatants and navigate the battlefield."}
        {" // Middle mouse to pan"}
      </span>

      {showNewDialog && (
        <NewBattlefieldDialog
          onClose={() => setShowNewDialog(false)}
        />
      )}
    </section>
  );
}
