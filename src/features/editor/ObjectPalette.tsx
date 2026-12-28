
import { Eraser } from "lucide-react";

import {
  WAREHOUSE_CONTENT,
} from "../../domain/fixtures";

import {
  useEditorStore,
} from "../../stores/editor-store";

import {
  useUIStore,
} from "../../stores/ui-store";

export function ObjectPalette() {
  const tool = useEditorStore(
    (state) => state.tool,
  );

  const objectDefinitionId = useEditorStore(
    (state) => state.objectDefinitionId,
  );

  const selectObject = useEditorStore(
    (state) => state.selectObject,
  );

  const setTool = useEditorStore(
    (state) => state.setTool,
  );

  const setViewportTool = useUIStore(
    (state) => state.setViewportTool,
  );

  return (
    <div
      role="group"
      aria-label="Battlefield objects"
      className="flex flex-wrap items-center gap-1"
    >
      {WAREHOUSE_CONTENT.battlefieldObjects.map(
        (definition) => {
          const active =
            tool === "place-object" &&
            objectDefinitionId === definition.id;

          const cover =
            WAREHOUSE_CONTENT.cover.find(
              (item) =>
                item.id ===
                definition.defaultCoverDefinitionId,
            );

          return (
            <button
              key={definition.id}
              type="button"
              aria-pressed={active}
              title={[
                definition.name,
                cover
                  ? `${cover.maximumHP} cover HP`
                  : "No cover HP",
                definition.movable
                  ? "Movable"
                  : "Fixed",
              ].join(" // ")}
              onClick={() => {
                selectObject(definition.id);
                setViewportTool("inspect");
              }}
              className={[
                "flex h-7 items-center gap-1.5",
                "rounded-tactical border px-2",
                "font-data text-[10px]",
                active
                  ? "border-fnf-friendly bg-fnf-friendly/10 text-fnf-friendly"
                  : "border-fnf-border text-fnf-muted hover:bg-fnf-hover",
              ].join(" ")}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-sm border border-fnf-border-strong"
                style={{
                  backgroundColor:
                    definition.appearance.color,
                }}
              />

              {definition.name}

              {cover && (
                <span className="text-fnf-primary">
                  {cover.maximumHP} HP
                </span>
              )}
            </button>
          );
        },
      )}

      <button
        type="button"
        aria-pressed={tool === "remove-object"}
        onClick={() => {
          setTool("remove-object");
          setViewportTool("inspect");
        }}
        className={[
          "flex h-7 items-center gap-1",
          "rounded-tactical border px-2",
          "font-tactical text-xs font-bold uppercase",
          tool === "remove-object"
            ? "border-fnf-danger bg-fnf-danger/10 text-fnf-danger"
            : "border-fnf-border text-fnf-muted hover:bg-fnf-hover",
        ].join(" ")}
      >
        <Eraser size={13} />
        Remove Object
      </button>
    </div>
  );
}
