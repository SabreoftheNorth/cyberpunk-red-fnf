
import { useEffect, useRef, useState } from "react";
import { Group, Layer, Stage } from "react-konva";

import type { KonvaEventObject } from "konva/lib/Node";

import type {
  GridConfiguration,
  GridPosition,
} from "../../domain/models";

import { uiStore, useUIStore } from "../../stores/ui-store";

import {
  BASE_CELL_PIXELS,
  DEFAULT_CAMERA,
  ZOOM_FACTOR,
  fitCameraToBattlefield,
  getViewportCenter,
  screenToGrid,
} from "./camera";

import type {
  Point,
  ViewportSize,
} from "./camera";

import { useViewportSize } from "./useViewportSize";
import { BattlefieldGrid } from "./BattlefieldGrid";
import { BattlefieldToolbar } from "./BattlefieldToolbar";

interface BattlefieldViewportProps {
  grid: GridConfiguration;
}

export function BattlefieldViewport({
  grid,
}: BattlefieldViewportProps) {
  const { dimensions } = grid;

  const { containerRef, size } = useViewportSize();

  // Shared UI state

  const camera = useUIStore(
    (state) => state.battlefield.camera,
  );

  const tool = useUIStore(
    (state) => state.battlefield.viewportTool,
  );

  const showGrid = useUIStore(
    (state) => state.battlefield.showGrid,
  );

  const showCoordinates = useUIStore(
    (state) => state.battlefield.showCoordinates,
  );

  const setCamera = useUIStore(
    (state) => state.setCamera,
  );

  const panCamera = useUIStore(
    (state) => state.panCamera,
  );

  const zoomCamera = useUIStore(
    (state) => state.zoomCamera,
  );

  const setViewportTool = useUIStore(
    (state) => state.setViewportTool,
  );

  const toggleGrid = useUIStore(
    (state) => state.toggleGrid,
  );

  const toggleCoordinates = useUIStore(
    (state) => state.toggleCoordinates,
  );

  // Temporary local interaction state

  const [hoveredCell, setHoveredCell] =
    useState<GridPosition | null>(null);

  const [isPanning, setIsPanning] =
    useState(false);

  const dragPosition = useRef<Point | null>(null);

  const initialized = useRef(false);

  const previousSize = useRef<ViewportSize>({
    width: 0,
    height: 0,
  });

  // Initial fitting and viewport resizing

  useEffect(() => {
    if (size.width <= 0 || size.height <= 0) {
      return;
    }

    if (!initialized.current) {
      setCamera(
        fitCameraToBattlefield(size, dimensions),
      );

      initialized.current = true;
      previousSize.current = size;

      return;
    }

    const previous = previousSize.current;

    const delta = {
      x: (size.width - previous.width) / 2,
      y: (size.height - previous.height) / 2,
    };

    if (delta.x !== 0 || delta.y !== 0) {
      panCamera(delta);
    }

    previousSize.current = size;
  }, [size, dimensions, setCamera, panCamera]);

  // Camera controls

  function handleFit() {
    setCamera(
      fitCameraToBattlefield(size, dimensions),
    );

    setHoveredCell(null);
  }

  function handleReset() {
    const center = getViewportCenter(size);

    setCamera({
      ...DEFAULT_CAMERA,

      x:
        center.x -
        (dimensions.columns * BASE_CELL_PIXELS) / 2,

      y:
        center.y -
        (dimensions.rows * BASE_CELL_PIXELS) / 2,
    });

    setHoveredCell(null);
  }

  function handleZoomIn() {
    const currentCamera =
      uiStore.getState().battlefield.camera;

    zoomCamera(
      getViewportCenter(size),
      currentCamera.zoom * ZOOM_FACTOR,
    );

    setHoveredCell(null);
  }

  function handleZoomOut() {
    const currentCamera =
      uiStore.getState().battlefield.camera;

    zoomCamera(
      getViewportCenter(size),
      currentCamera.zoom / ZOOM_FACTOR,
    );

    setHoveredCell(null);
  }

  function handleWheel(
    event: KonvaEventObject<WheelEvent>,
  ) {
    event.evt.preventDefault();

    const pointer =
      event.target.getStage()?.getPointerPosition();

    if (!pointer || event.evt.deltaY === 0) {
      return;
    }

    const currentCamera =
      uiStore.getState().battlefield.camera;

    const requestedZoom =
      event.evt.deltaY < 0
        ? currentCamera.zoom * ZOOM_FACTOR
        : currentCamera.zoom / ZOOM_FACTOR;

    zoomCamera(pointer, requestedZoom);

    setHoveredCell(
      screenToGrid(
        pointer,
        uiStore.getState().battlefield.camera,
        dimensions,
      ),
    );
  }

  // Pointer interactions

  function handleMouseDown(
    event: KonvaEventObject<MouseEvent>,
  ) {
    const middleButton = event.evt.button === 1;

    const panTool =
      tool === "pan" && event.evt.button === 0;

    if (!middleButton && !panTool) {
      return;
    }

    event.evt.preventDefault();

    const pointer =
      event.target.getStage()?.getPointerPosition();

    if (!pointer) {
      return;
    }

    dragPosition.current = pointer;

    setIsPanning(true);
    setHoveredCell(null);
  }

  function handleMouseMove(
    event: KonvaEventObject<MouseEvent>,
  ) {
    const pointer =
      event.target.getStage()?.getPointerPosition();

    if (!pointer) {
      return;
    }

    if (dragPosition.current) {
      panCamera({
        x: pointer.x - dragPosition.current.x,
        y: pointer.y - dragPosition.current.y,
      });

      dragPosition.current = pointer;

      return;
    }

    setHoveredCell(
      screenToGrid(
        pointer,
        uiStore.getState().battlefield.camera,
        dimensions,
      ),
    );
  }

  function stopPanning() {
    dragPosition.current = null;
    setIsPanning(false);
  }

  function handleMouseLeave() {
    stopPanning();
    setHoveredCell(null);
  }

  const cursor = isPanning
    ? "grabbing"
    : tool === "pan"
      ? "grab"
      : "crosshair";

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">

      <BattlefieldToolbar
        camera={camera}
        tool={tool}
        showGrid={showGrid}
        showCoordinates={showCoordinates}
        onToolChange={setViewportTool}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFit={handleFit}
        onReset={handleReset}
        onToggleGrid={toggleGrid}
        onToggleCoordinates={toggleCoordinates}
      />

      <div
        ref={containerRef}
        className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-fnf-background"
        style={{ cursor }}
      >
        {size.width > 0 && size.height > 0 && (
          <Stage
            width={size.width}
            height={size.height}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={stopPanning}
            onMouseLeave={handleMouseLeave}
          >
            <Layer listening={false}>
              <Group
                x={camera.x}
                y={camera.y}
                scaleX={camera.zoom}
                scaleY={camera.zoom}
              >
                <BattlefieldGrid
                  dimensions={dimensions}
                  hoveredCell={hoveredCell}
                  zoom={camera.zoom}
                  showGrid={showGrid}
                  showCoordinates={showCoordinates}
                />
              </Group>
            </Layer>
          </Stage>
        )}

        <div className="pointer-events-none absolute right-2 top-2 border border-fnf-border bg-fnf-inset/90 px-2 py-1 font-data text-[10px] text-fnf-muted">
          {dimensions.columns} × {dimensions.rows}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-fnf-border bg-fnf-inset px-2 py-1 font-data text-[10px] text-fnf-muted">
        <span className="uppercase">
          {tool} mode
        </span>

        <span>
          Cell:{" "}
          {hoveredCell
            ? `${hoveredCell.x}, ${hoveredCell.y}`
            : "—"}
        </span>

        <span>
          {grid.cellSize} m/yd ·{" "}
          {Math.round(BASE_CELL_PIXELS * camera.zoom)} px
        </span>
      </div>
    </div>
  );
}
