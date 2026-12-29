import type { MovementPlan } from "../combat/useMovementPlan";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Group, Layer, Stage } from "react-konva";

import type {
  KonvaEventObject,
} from "konva/lib/Node";

import type {
  Encounter,
  GridPosition,
} from "../../domain/models";

import type {
  FactionPresentationMap,
} from "../combatants/presentation";

import type {
  BattlefieldCatalog,
} from "./battlefield-presentation";

import {
  uiStore,
  useUIStore,
} from "../../stores/ui-store";

import {
  useEditorStore,
} from "../../stores/editor-store";

import {
  useTerrainBrush,
} from "../editor/useTerrainBrush";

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
import { BattlefieldToolbar } from "./BattlefieldToolbar";
import { BattlefieldScene } from "./BattlefieldScene";

import { useMeasurement } from "./useMeasurement";
import { isMeasurementTool } from "./measurement";
import { MeasurementOverlay } from "./MeasurementOverlay";
import { MeasurementPanel } from "./MeasurementPanel";

interface BattlefieldViewportProps {
  movement?: MovementPlan;
  encounter: Encounter;
  catalog: BattlefieldCatalog;
  factions: FactionPresentationMap;
}

export function BattlefieldViewport({
  movement,
  encounter,
  catalog,
  factions,
}: BattlefieldViewportProps) {
  const grid = encounter.battlefield.grid;
  const { dimensions } = grid;

  const { containerRef, size } = useViewportSize();

  const brush = useTerrainBrush();

  const editorTool = useEditorStore(
    (state) => state.tool,
  );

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

  const [hoveredCell, setHoveredCell] =
    useState<GridPosition | null>(null);

  const [isPanning, setIsPanning] =
    useState(false);

  const measurement = useMeasurement(
    encounter,
    catalog,
    tool,
    hoveredCell,
  );

  const dragPosition = useRef<Point | null>(null);
  const initialized = useRef(false);

  const previousSize = useRef<ViewportSize>({
    width: 0,
    height: 0,
  });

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

  function getCell(pointer: Point) {
    return screenToGrid(
      pointer,
      uiStore.getState().battlefield.camera,
      dimensions,
    );
  }

  function updateHoveredCell(cell: GridPosition | null) {
    setHoveredCell((previous) => {
      if (previous === null && cell === null) {
        return previous;
      }

      if (
        previous !== null &&
        cell !== null &&
        previous.x === cell.x &&
        previous.y === cell.y
      ) {
        return previous;
      }

      return cell;
    });
  }

  function handleFit() {
    stopInteraction();

    setCamera(
      fitCameraToBattlefield(size, dimensions),
    );

    setHoveredCell(null);
  }

  function handleReset() {
    stopInteraction();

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
    stopInteraction();

    const current =
      uiStore.getState().battlefield.camera;

    zoomCamera(
      getViewportCenter(size),
      current.zoom * ZOOM_FACTOR,
    );

    setHoveredCell(null);
  }

  function handleZoomOut() {
    stopInteraction();

    const current =
      uiStore.getState().battlefield.camera;

    zoomCamera(
      getViewportCenter(size),
      current.zoom / ZOOM_FACTOR,
    );

    setHoveredCell(null);
  }

  function handleWheel(
    event: KonvaEventObject<WheelEvent>,
  ) {
    event.evt.preventDefault();

    stopInteraction();

    const pointer =
      event.target.getStage()?.getPointerPosition();

    if (!pointer || event.evt.deltaY === 0) {
      return;
    }

    const current =
      uiStore.getState().battlefield.camera;

    zoomCamera(
      pointer,
      event.evt.deltaY < 0
        ? current.zoom * ZOOM_FACTOR
        : current.zoom / ZOOM_FACTOR,
    );

    updateHoveredCell(getCell(pointer));
  }

  function handleMouseDown(
    event: KonvaEventObject<MouseEvent>,
  ) {
    const pointer =
      event.target.getStage()?.getPointerPosition();

    if (!pointer) {
      return;
    }

    const middleButton = event.evt.button === 1;

    const panTool =
      tool === "pan" && event.evt.button === 0;

    if (middleButton || panTool) {
      event.evt.preventDefault();

      brush.stop();

      dragPosition.current = pointer;

      setIsPanning(true);
      setHoveredCell(null);

      return;
    }

    if (event.evt.button !== 0) {
      return;
    }

    const cell = getCell(pointer);

    if (movement?.active) {
      if (cell) movement.choose(cell);
      return;
    }

    // Measurement takes priority over editing.
    if (measurement.enabled) {
      event.evt.preventDefault();

      brush.stop();

      measurement.selectCell(cell);

      updateHoveredCell(cell);

      return;
    }

    if (brush.enabled) {
      event.evt.preventDefault();

      brush.start(cell);

      updateHoveredCell(cell);
    }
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
      if (event.evt.buttons === 0) {
        stopInteraction();
        return;
      }

      panCamera({
        x: pointer.x - dragPosition.current.x,
        y: pointer.y - dragPosition.current.y,
      });

      dragPosition.current = pointer;

      return;
    }

    const cell = getCell(pointer);

    updateHoveredCell(cell);

    if (measurement.enabled) {
      brush.stop();
      return;
    }

    if ((event.evt.buttons & 1) !== 0) {
      brush.move(cell);
    } else {
      brush.stop();
    }
  }

  function stopInteraction() {
    dragPosition.current = null;

    setIsPanning(false);

    brush.stop();
  }

  function handleMouseLeave() {
    stopInteraction();

    setHoveredCell(null);
  }

  const cursor = isPanning
    ? "grabbing"
    : tool === "pan"
      ? "grab"
      : "crosshair";

  const modeLabel = movement?.active ? "Move" :
    tool === "pan"
      ? "pan"
      : measurement.enabled
        ? tool
        : brush.enabled
          ? editorTool
          : "inspect";

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <BattlefieldToolbar
        camera={camera}
        tool={tool}
        showGrid={showGrid}
        showCoordinates={showCoordinates}
        onToolChange={(next) => {
          stopInteraction();
          if (movement?.active && next !== "inspect") movement.cancel();

          if (next !== tool) {
            measurement.clear();
            setHoveredCell(null);
          }

          setViewportTool(next);
        }}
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
            onMouseUp={stopInteraction}
            onMouseLeave={handleMouseLeave}
          >
            <Layer>
              <BattlefieldScene
                encounter={encounter}
                catalog={catalog}
                factions={factions}
                moving={!!movement?.active}
                hoveredCell={hoveredCell}
              />
            </Layer>

            {movement?.route && (
              <Layer listening={false}>
                <Group x={camera.x} y={camera.y} scaleX={camera.zoom} scaleY={camera.zoom}>
                  <MeasurementOverlay origin={movement.route.origin} destination={movement.route.destination}
                    result={{ type: "path", result: movement.route.result }} locked />
                </Group>
              </Layer>
            )}

            {measurement.enabled && (
              <Layer listening={false}>
                <Group
                  x={camera.x}
                  y={camera.y}
                  scaleX={camera.zoom}
                  scaleY={camera.zoom}
                  listening={false}
                >
                  <MeasurementOverlay
                    origin={measurement.origin}
                    destination={measurement.destination}
                    result={measurement.result}
                    locked={measurement.locked}
                  />
                </Group>
              </Layer>
            )}
          </Stage>
        )}

        <div className="pointer-events-none absolute right-2 top-2 border border-fnf-border bg-fnf-inset/90 px-2 py-1 font-data text-[10px] text-fnf-muted">
          {dimensions.columns} × {dimensions.rows}
        </div>
      </div>

      {isMeasurementTool(tool) && (
        <MeasurementPanel
          tool={tool}
          origin={measurement.origin}
          destination={measurement.destination}
          result={measurement.result}
          locked={measurement.locked}
          error={measurement.error}
          onClear={measurement.clear}
        />
      )}

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-fnf-border bg-fnf-inset px-2 py-1 font-data text-[10px] text-fnf-muted">
        <span
          className={
            measurement.enabled ||
            (brush.enabled && tool === "inspect")
              ? "uppercase text-fnf-friendly"
              : "uppercase"
          }
        >
          {modeLabel} mode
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
