
import { X } from "lucide-react";

import type { GridPosition } from "../../domain/models";

import type {
  MeasurementResult,
  MeasurementTool,
} from "./measurement";

interface MeasurementPanelProps {
  tool: MeasurementTool;
  origin: GridPosition | null;
  destination: GridPosition | null;
  result: MeasurementResult | null;
  locked: boolean;
  error: string | null;
  onClear: () => void;
}

const TOOL_LABELS: Record<MeasurementTool, string> = {
  distance: "Distance",
  path: "Movement Path",
  "line-of-sight": "Line of Sight",
};

const PATH_FAILURE_LABELS = {
  "invalid-endpoint": "Invalid endpoint",
  "blocked-origin": "Origin is obstructed",
  "blocked-destination": "Destination is obstructed or occupied",
  "no-path": "No traversable route",
};

function formatPosition(position: GridPosition | null) {
  return position
    ? `(${position.x}, ${position.y})`
    : "—";
}

function formatNumber(value: number) {
  return Number(value.toFixed(2)).toString();
}

export function MeasurementPanel({
  tool,
  origin,
  destination,
  result,
  locked,
  error,
  onClear,
}: MeasurementPanelProps) {
  const instruction = !origin
    ? "Click a square to set the origin."
    : locked
      ? "Click to start again. Esc to clear."
      : "Hover to preview. Click to lock.";

  return (
    <section
      aria-label="Tactical measurement"
      className="shrink-0 border-t border-fnf-border bg-fnf-surface px-3 py-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-tactical text-sm font-semibold uppercase text-fnf-friendly">
            {TOOL_LABELS[tool]}
          </span>

          <span className="font-data text-[9px] uppercase text-fnf-muted">
            {locked ? "Locked" : "Preview"} · Read-only
          </span>
        </div>

        <button
          type="button"
          title="Clear measurement"
          aria-label="Clear measurement"
          onClick={onClear}
          disabled={!origin}
          className="flex size-6 items-center justify-center rounded-tactical border border-fnf-border text-fnf-muted hover:text-fnf-text disabled:opacity-40"
        >
          <X size={13} />
        </button>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-data text-[10px] text-fnf-muted">
        <span>Origin: {formatPosition(origin)}</span>
        <span>Destination: {formatPosition(destination)}</span>
        <span>{instruction}</span>
      </div>

      {error && (
        <div role="alert" className="mt-2 text-xs text-fnf-danger">
          {error}
        </div>
      )}

      {result?.type === "distance" && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          <div>
            <div className="text-[10px] text-fnf-muted">
              Grid distance
            </div>
            <div className="font-data text-sm text-fnf-primary">
              {result.squares} squares
            </div>
          </div>

          <div>
            <div className="text-[10px] text-fnf-muted">
              Grid equivalent
            </div>
            <div className="font-data text-sm text-fnf-text">
              {formatNumber(result.gridDistance)} m/yd
            </div>
          </div>

          <div>
            <div className="text-[10px] text-fnf-muted">
              Straight line
            </div>
            <div className="font-data text-sm text-fnf-text">
              {formatNumber(result.straightLineDistance)} m/yd
            </div>
          </div>
        </div>
      )}

      {result?.type === "path" && (
        result.result.found ? (
          <div className="mt-2 grid grid-cols-3 gap-2">
            <div>
              <div className="text-[10px] text-fnf-muted">
                Route length
              </div>
              <div className="font-data text-sm text-fnf-friendly">
                {result.result.steps} squares
              </div>
            </div>

            <div>
              <div className="text-[10px] text-fnf-muted">
                Movement cost
              </div>
              <div className="font-data text-sm text-fnf-text">
                {formatNumber(result.result.path.movementCost)}
              </div>
            </div>

            <div>
              <div className="text-[10px] text-fnf-muted">
                Route status
              </div>
              <div className="font-data text-sm text-fnf-success">
                Traversable
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-2 text-xs text-fnf-danger">
            {PATH_FAILURE_LABELS[result.result.reason]}
          </div>
        )
      )}

      {result?.type === "line-of-sight" && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <div className="text-[10px] text-fnf-muted">
              Visibility
            </div>

            <div className={
              result.visibility.blocked
                ? "font-data text-sm text-fnf-danger"
                : "font-data text-sm text-fnf-success"
            }>
              {result.visibility.blocked ? "Obstructed" : "Clear"}
            </div>

            {result.visibility.firstObstruction && (
              <div className="text-[10px] text-fnf-muted">
                {result.visibility.firstObstruction.obstructions
                  .map((item) => item.name)
                  .join(", ")}
              </div>
            )}
          </div>

          <div>
            <div className="text-[10px] text-fnf-muted">
              Direct attack line
            </div>

            <div className={
              result.attack.blocked
                ? "font-data text-sm text-fnf-danger"
                : "font-data text-sm text-fnf-success"
            }>
              {result.attack.blocked ? "Obstructed" : "Clear"}
            </div>

            {result.attack.firstObstruction && (
              <div className="text-[10px] text-fnf-muted">
                {result.attack.firstObstruction.obstructions
                  .map((item) =>
                    item.coverHP === undefined
                      ? item.name
                      : `${item.name} (${item.coverHP} HP)`
                  )
                  .join(", ")}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-1 text-[9px] text-fnf-muted">
        Geometric preview only. No combat action is executed.
      </div>
    </section>
  );
}
