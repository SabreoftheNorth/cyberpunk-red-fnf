
import { useState } from "react";

import {
  Plus,
  RotateCcw,
  Layers,
  Box,
  Users,
} from "lucide-react";

import {
  Button,
} from "../../components/ui";

import {
  useEncounterStore,
} from "../../stores/encounter-store";

import {
  editorStore,
  useEditorStore,
} from "../../stores/editor-store";

import {
  uiStore,
} from "../../stores/ui-store";

import {
  NewBattlefieldDialog,
} from "./NewBattlefieldDialog";

import {
  TerrainPalette,
} from "./TerrainPalette";

import {
  ObjectPalette,
} from "./ObjectPalette";

import {
  DeploymentPalette,
} from "./DeploymentPalette";

import {
  EditorHistoryControls,
} from "./EditorHistoryControls";

import {
  BattlefieldFileControls,
} from "./BattlefieldFileControls";

type PaletteTab =
  | "terrain"
  | "objects"
  | "deployment";

export function EditorToolbar() {
  const encounter = useEncounterStore(
    (state) => state.encounter,
  );

  const resetDevelopmentEncounter =
    useEncounterStore(
      (state) =>
        state.resetDevelopmentEncounter,
    );

  const tool = useEditorStore(
    (state) => state.tool,
  );

  const setTool = useEditorStore(
    (state) => state.setTool,
  );

  const [showNewDialog, setShowNewDialog] =
    useState(false);

  const [selectedTab, setTab] =
    useState<PaletteTab>(
      tool === "deploy-combatant"
        ? "deployment"
        : tool === "place-object" ||
            tool === "remove-object"
          ? "objects"
          : "terrain",
    );

  const tab = tool === "deploy-combatant" ? "deployment" : selectedTab;

  const { columns, rows } =
    encounter.battlefield.grid.dimensions;

  function handleTabChange(next: PaletteTab) {
    setTab(next);
    setTool("inspect");
  }

  function handleResetWarehouse() {
    const confirmed = window.confirm(
      "Replace the current encounter with the development Warehouse? Unsaved encounter data and editor history will be lost.",
    );

    if (!confirmed) {
      return;
    }

    resetDevelopmentEncounter();

    editorStore.getState()
      .resetEditor();

    uiStore.getState()
      .resetEncounterUI(null);
  }

  const instructions = {
    inspect:
      "Inspect combatants and navigate.",

    paint:
      "Left-click or drag to paint terrain.",

    erase:
      "Left-click or drag to restore default terrain.",

    "place-object":
      "Left-click or drag to place objects.",

    "remove-object":
      "Left-click or drag to remove objects.",

    "deploy-combatant":
      "Click a valid square to deploy the selected combatant.",
  }[tool];

  return (
    <section className="flex min-h-0 flex-col justify-start gap-1 overflow-y-auto rounded-panel border border-fnf-friendly/40 bg-fnf-surface px-3 py-1.5">

      {/* Editor header */}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-tactical text-sm font-bold uppercase tracking-wider text-fnf-friendly">
          Battlefield Editor
        </span>

        <span className="font-data text-[10px] uppercase text-fnf-muted">
          {columns} × {rows} //{" "}
          {encounter.battlefield.terrain.tiles.length} tiles //{" "}
          {encounter.battlefield.objectLayer.objects.length} objects
        </span>
      </div>

      {/* Battlefield management */}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="friendly"
          size="sm"
          icon={<Plus size={14} />}
          onClick={() =>
            setShowNewDialog(true)
          }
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

        <EditorHistoryControls />
      </div>

      {/* Import and export */}

      <BattlefieldFileControls />

      {/* Palette tabs */}

      <div className="flex flex-wrap items-center gap-2">
        {([
          {
            id: "terrain",
            label: "Terrain",
            icon: Layers,
          },
          {
            id: "objects",
            label: "Objects",
            icon: Box,
          },
          {
            id: "deployment",
            label: "Deployment",
            icon: Users,
          },
        ] as const).map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={tab === item.id}
              onClick={() =>
                handleTabChange(item.id)
              }
              className={[
                "flex h-7 items-center gap-1",
                "rounded-tactical border px-2",
                "font-tactical text-xs font-bold uppercase",
                tab === item.id
                  ? "border-fnf-friendly text-fnf-friendly"
                  : "border-fnf-border text-fnf-muted",
              ].join(" ")}
            >
              <Icon size={13} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Active palette */}

      <div className="flex flex-wrap items-center gap-2">
        {tab === "deployment" ? (
          <DeploymentPalette />
        ) : tab === "terrain" ? (
          <TerrainPalette />
        ) : (
          <>
            <button
              type="button"
              aria-pressed={tool === "inspect"}
              onClick={() => {
                setTool("inspect");

                uiStore.getState()
                  .setViewportTool("inspect");
              }}
              className={[
                "h-7 rounded-tactical border px-2",
                "font-tactical text-xs font-bold uppercase",
                tool === "inspect"
                  ? "border-fnf-friendly text-fnf-friendly"
                  : "border-fnf-border text-fnf-muted",
              ].join(" ")}
            >
              Inspect
            </button>

            <ObjectPalette />
          </>
        )}

        <span className="font-data text-[10px] text-fnf-muted">
          {instructions}
        </span>
      </div>

      {/* New battlefield dialog */}

      {showNewDialog && (
        <NewBattlefieldDialog
          onClose={() =>
            setShowNewDialog(false)
          }
        />
      )}
    </section>
  );
}
