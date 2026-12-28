
import type { ReactNode } from "react";

import {
  Crosshair,
  Grid3X3,
  Hand,
  Maximize,
  Minus,
  Plus,
  RotateCcw,
  Hash,
  Ruler,
  Route,
  Eye,
} from "lucide-react";

import type { CameraState } from "./camera";
import type { MeasurementTool } from "./measurement";

import { MIN_ZOOM, MAX_ZOOM } from "./camera";

export type ViewportTool =
  | "inspect"
  | "pan"
  | MeasurementTool;

interface ToolbarButtonProps {
  label: string;
  icon: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolbarButton({
  label,
  icon,
  active,
  disabled = false,
  onClick,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={[
        "flex size-8 shrink-0",
        "items-center justify-center",
        "rounded-tactical border",
        "transition-colors",
        active
          ? "border-fnf-primary bg-fnf-primary-dim text-fnf-primary"
          : "border-fnf-border bg-fnf-elevated text-fnf-muted hover:text-fnf-text",
        "disabled:cursor-not-allowed",
        "disabled:opacity-40",
      ].join(" ")}
    >
      {icon}
    </button>
  );
}

export interface BattlefieldToolbarProps {
  camera: CameraState;
  tool: ViewportTool;
  showGrid: boolean;
  showCoordinates: boolean;
  onToolChange: (tool: ViewportTool) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onReset: () => void;
  onToggleGrid: () => void;
  onToggleCoordinates: () => void;
}

export function BattlefieldToolbar({
  camera,
  tool,
  showGrid,
  showCoordinates,
  onToolChange,
  onZoomIn,
  onZoomOut,
  onFit,
  onReset,
  onToggleGrid,
  onToggleCoordinates,
}: BattlefieldToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Battlefield viewport controls"
      className={[
        "flex shrink-0 items-center",
        "gap-1 overflow-x-auto",
        "border-b border-fnf-border",
        "bg-fnf-surface px-2 py-1.5",
      ].join(" ")}
    >
      <ToolbarButton
        label="Inspect grid"
        icon={<Crosshair size={15} />}
        active={tool === "inspect"}
        onClick={() => onToolChange("inspect")}
      />

      <ToolbarButton
        label="Pan camera"
        icon={<Hand size={15} />}
        active={tool === "pan"}
        onClick={() => onToolChange("pan")}
      />

      <div className="mx-1 h-5 w-px shrink-0 bg-fnf-border" />

      <ToolbarButton
        label="Measure distance"
        icon={<Ruler size={15} />}
        active={tool === "distance"}
        onClick={() => onToolChange("distance")}
      />

      <ToolbarButton
        label="Preview movement path"
        icon={<Route size={15} />}
        active={tool === "path"}
        onClick={() => onToolChange("path")}
      />

      <ToolbarButton
        label="Measure line of sight"
        icon={<Eye size={15} />}
        active={tool === "line-of-sight"}
        onClick={() => onToolChange("line-of-sight")}
      />

      <div className="mx-1 h-5 w-px shrink-0 bg-fnf-border" />

      <ToolbarButton
        label="Zoom out"
        icon={<Minus size={15} />}
        disabled={camera.zoom <= MIN_ZOOM}
        onClick={onZoomOut}
      />

      <span className="w-14 shrink-0 text-center font-data text-xs text-fnf-text">
        {Math.round(camera.zoom * 100)}%
      </span>

      <ToolbarButton
        label="Zoom in"
        icon={<Plus size={15} />}
        disabled={camera.zoom >= MAX_ZOOM}
        onClick={onZoomIn}
      />

      <ToolbarButton
        label="Fit battlefield"
        icon={<Maximize size={15} />}
        onClick={onFit}
      />

      <ToolbarButton
        label="Reset zoom to 100%"
        icon={<RotateCcw size={15} />}
        onClick={onReset}
      />

      <div className="mx-1 h-5 w-px shrink-0 bg-fnf-border" />

      <ToolbarButton
        label="Toggle grid"
        icon={<Grid3X3 size={15} />}
        active={showGrid}
        onClick={onToggleGrid}
      />

      <ToolbarButton
        label="Toggle coordinates"
        icon={<Hash size={15} />}
        active={showCoordinates}
        onClick={onToggleCoordinates}
      />

      <span className="ml-auto shrink-0 pl-3 font-data text-[9px] uppercase text-fnf-muted">
        Viewport
      </span>
    </div>
  );
}
