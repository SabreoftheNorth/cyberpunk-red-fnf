
import {
  Crosshair,
  Paintbrush,
  Eraser,
} from "lucide-react";

import {
  WAREHOUSE_CONTENT,
} from "../../domain/fixtures";

import {
  useEditorStore,
} from "../../stores/editor-store";

import { useUIStore } from "../../stores/ui-store";

import type {
  TerrainEditorTool,
} from "./terrain-editor";

const TOOLS = [
  {
    id: "inspect" as const,
    label: "Inspect",
    icon: Crosshair,
  },
  {
    id: "paint" as const,
    label: "Paint",
    icon: Paintbrush,
  },
  {
    id: "erase" as const,
    label: "Erase",
    icon: Eraser,
  },
];

export function TerrainPalette() {
  const tool = useEditorStore(
    (state) => state.tool,
  );

  const terrainDefinitionId = useEditorStore(
    (state) => state.terrainDefinitionId,
  );

  const setTool = useEditorStore(
    (state) => state.setTool,
  );

  const selectTerrain = useEditorStore(
    (state) => state.selectTerrain,
  );

  const setViewportTool = useUIStore(
    (state) => state.setViewportTool,
  );

  function activateTool(next: TerrainEditorTool) {
    setTool(next);
    setViewportTool("inspect");
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Terrain editing tools"
        className="flex items-center gap-1"
      >
        {TOOLS.map((item) => {
          const Icon = item.icon;
          const active = tool === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => activateTool(item.id)}
              className={[
                "flex h-7 items-center gap-1",
                "rounded-tactical border px-2",
                "font-tactical text-xs font-bold uppercase",
                active
                  ? "border-fnf-friendly bg-fnf-friendly/10 text-fnf-friendly"
                  : "border-fnf-border text-fnf-muted hover:bg-fnf-hover",
              ].join(" ")}
            >
              <Icon size={13} />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="h-6 w-px bg-fnf-border" />

      <div
        role="group"
        aria-label="Terrain definitions"
        className="flex flex-wrap items-center gap-1"
      >
        {WAREHOUSE_CONTENT.terrain.map((terrain) => {
          const active =
            tool === "paint" &&
            terrainDefinitionId === terrain.id;

          return (
            <button
              key={terrain.id}
              type="button"
              aria-pressed={active}
              title={terrain.name}
              onClick={() => {
                selectTerrain(terrain.id);
                setViewportTool("inspect");
              }}
              className={[
                "flex h-7 items-center gap-1.5",
                "rounded-tactical border px-2",
                "font-data text-[10px]",
                active
                  ? "border-fnf-friendly text-fnf-friendly"
                  : "border-fnf-border text-fnf-muted hover:bg-fnf-hover",
              ].join(" ")}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-sm border border-fnf-border-strong"
                style={{
                  backgroundColor:
                    terrain.appearance.color,
                }}
              />

              {terrain.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
