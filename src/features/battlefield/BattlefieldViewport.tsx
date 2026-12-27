
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Group,
  Layer,
  Stage,
} from "react-konva";

import type {
  KonvaEventObject,
} from "konva/lib/Node";

import type {
  GridConfiguration,
  GridPosition,
} from "../../domain/models";

import {
  BASE_CELL_PIXELS,
  DEFAULT_CAMERA,
  ZOOM_FACTOR,
  fitCameraToBattlefield,
  getBattlefieldPixelSize,
  getViewportCenter,
  panCamera,
  screenToGrid,
  zoomCameraAt,
  type CameraState,
  type Point,
} from "./camera";

import {
  BattlefieldToolbar,
  type ViewportTool,
} from "./BattlefieldToolbar";

import {
  BattlefieldGrid,
} from "./BattlefieldGrid";

import {
  useViewportSize,
} from "./useViewportSize";

export interface BattlefieldViewportProps {
  grid: GridConfiguration;
}

export function BattlefieldViewport({
  grid,
}: BattlefieldViewportProps) {
  const { dimensions } = grid;

  const { containerRef, size } =
    useViewportSize();

  const [camera, setCamera] =
    useState<CameraState>({
      ...DEFAULT_CAMERA,
    });

  const [tool, setTool] =
    useState<ViewportTool>("inspect");

  const [showGrid, setShowGrid] =
    useState(true);

  const [
    showCoordinates,
    setShowCoordinates,
  ] = useState(true);

  const [hoveredCell, setHoveredCell] =
    useState<GridPosition | null>(null);

  const [isPanning, setIsPanning] =
    useState(false);

  const dragPosition =
    useRef<Point | null>(null);

  const initialized =
    useRef(false);

  const previousSize =
    useRef(size);

  // Initialize camera and preserve the
  // visible world center during resizing.

  useEffect(() => {
    if (
      size.width <= 0 ||
      size.height <= 0
    ) {
      return;
    }

    if (!initialized.current) {
      initialized.current = true;

      previousSize.current = size;

      setCamera(
        fitCameraToBattlefield(
          size,
          dimensions,
        ),
      );

      return;
    }

    const oldSize = previousSize.current;

    previousSize.current = size;

    const delta = {
      x: (size.width - oldSize.width) / 2,

      y: (size.height - oldSize.height) / 2,
    };

    if (delta.x !== 0 || delta.y !== 0) {
      setCamera((current) =>
        panCamera(current, delta),
      );
    }
  }, [size, dimensions]);

  function fitBattlefield() {
    setCamera(
      fitCameraToBattlefield(
        size,
        dimensions,
      ),
    );

    setHoveredCell(null);
  }

  function resetCamera() {
    const battlefield =
      getBattlefieldPixelSize(dimensions);

    setCamera({
      zoom: 1,

      x:
        (size.width -
          battlefield.width) /
        2,

      y:
        (size.height -
          battlefield.height) /
        2,
    });

    setHoveredCell(null);
  }

  function zoomFromCenter(
    multiplier: number,
  ) {
    const anchor =
      getViewportCenter(size);

    setCamera((current) =>
      zoomCameraAt(
        current,
        anchor,
        current.zoom * multiplier,
      ),
    );

    setHoveredCell(null);
  }

  function handleWheel(
    event: KonvaEventObject<WheelEvent>,
  ) {
    event.evt.preventDefault();

    const stage = event.target.getStage();

    const pointer =
      stage?.getPointerPosition();

    if (
      !pointer ||
      event.evt.deltaY === 0
    ) {
      return;
    }

    const multiplier =
      event.evt.deltaY < 0
        ? ZOOM_FACTOR
        : 1 / ZOOM_FACTOR;

    setCamera((current) =>
      zoomCameraAt(
        current,
        pointer,
        current.zoom * multiplier,
      ),
    );

    setHoveredCell(null);
  }

  function handleMouseDown(
    event: KonvaEventObject<MouseEvent>,
  ) {
    const middleMouse =
      event.evt.button === 1;

    const leftMouse =
      event.evt.button === 0;

    const shouldPan =
      middleMouse ||
      (leftMouse && tool === "pan");

    if (!shouldPan) {
      return;
    }

    event.evt.preventDefault();

    const pointer =
      event.target
        .getStage()
        ?.getPointerPosition();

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
      event.target
        .getStage()
        ?.getPointerPosition();

    if (!pointer) {
      return;
    }

    if (dragPosition.current !== null) {
      const previous =
        dragPosition.current;

      const delta = {
        x: pointer.x - previous.x,
        y: pointer.y - previous.y,
      };

      dragPosition.current = pointer;

      setCamera((current) =>
        panCamera(current, delta),
      );

      return;
    }

    if (tool === "inspect") {
      const cell = screenToGrid(
        pointer,
        camera,
        dimensions,
      );

      setHoveredCell((previous) => {
        if (
          previous?.x === cell?.x &&
          previous?.y === cell?.y
        ) {
          return previous;
        }

        return cell;
      });
    }
  }

  function stopPanning() {
    dragPosition.current = null;

    setIsPanning(false);
  }

  function handleMouseLeave() {
    stopPanning();

    setHoveredCell(null);
  }

  function handleToolChange(
    nextTool: ViewportTool,
  ) {
    stopPanning();

    setHoveredCell(null);

    setTool(nextTool);
  }

  const cursor =
    isPanning
      ? "grabbing"
      : tool === "pan"
        ? "grab"
        : "crosshair";

  const canRender =
    size.width > 0 &&
    size.height > 0;

  return (
    <div
      className={[
        "flex h-full min-h-0 min-w-0",

        "flex-col overflow-hidden",

        "bg-fnf-inset",
      ].join(" ")}
    >
      <BattlefieldToolbar
        camera={camera}
        tool={tool}
        showGrid={showGrid}
        showCoordinates={showCoordinates}
        onToolChange={handleToolChange}
        onZoomIn={() =>
          zoomFromCenter(ZOOM_FACTOR)
        }
        onZoomOut={() =>
          zoomFromCenter(1 / ZOOM_FACTOR)
        }
        onFit={fitBattlefield}
        onReset={resetCamera}
        onToggleGrid={() =>
          setShowGrid((current) => !current)
        }
        onToggleCoordinates={() =>
          setShowCoordinates(
            (current) => !current,
          )
        }
      />

      <div
        ref={containerRef}
        className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-[#090d12]"
        style={{ cursor }}
      >
        {canRender && (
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
                  showCoordinates={
                    showCoordinates
                  }
                />
              </Group>
            </Layer>
          </Stage>
        )}

        {!canRender && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-fnf-muted">
            Initializing viewport...
          </div>
        )}

        <div className="pointer-events-none absolute left-3 top-3 border border-fnf-border bg-[#090d12]/90 px-2 py-1">
          <span className="font-data text-[10px] uppercase text-fnf-muted">
            {dimensions.columns} × {dimensions.rows} grid
          </span>
        </div>
      </div>

      <div
        className={[
          "flex shrink-0 items-center",

          "gap-3 overflow-hidden",

          "border-t border-fnf-border",

          "bg-fnf-surface px-2 py-1.5",

          "font-data text-[10px]",
        ].join(" ")}
      >
        <span className="shrink-0 text-fnf-primary">
          {tool.toUpperCase()}
        </span>

        <span className="shrink-0 text-fnf-muted">
          CELL:{" "}
          <span className="text-fnf-text">
            {hoveredCell
              ? `${hoveredCell.x}, ${hoveredCell.y}`
              : "—"}
          </span>
        </span>

        <span className="shrink-0 text-fnf-muted">
          SCALE: {grid.cellSize} M/YD
        </span>

        <span className="ml-auto shrink-0 text-fnf-muted">
          {Math.round(
            BASE_CELL_PIXELS * camera.zoom,
          )}{" "}
          PX/CELL
        </span>
      </div>
    </div>
  );
}
