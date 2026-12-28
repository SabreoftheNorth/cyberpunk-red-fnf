
import type { GridPosition } from "../../domain/models";

import {
  getGridDistance,
  getOrthogonalDistance,
  getStraightLineDistance,
  squaresToMeters,
  isWithinGrid,
  findMovementPath,
  traceVisibility,
  traceAttackLine,
} from "../../domain/geometry";

import type {
  SpatialIndex,
  PathfindingResult,
  LineTraceResult,
} from "../../domain/geometry";

export type MeasurementTool =
  | "distance"
  | "path"
  | "line-of-sight";

export interface MeasurementState {
  origin: GridPosition | null;
  destination: GridPosition | null;
}

export type MeasurementResult =
  | {
      type: "distance";
      squares: number;
      gridDistance: number;
      straightLineDistance: number;
    }
  | {
      type: "path";
      result: PathfindingResult;
    }
  | {
      type: "line-of-sight";
      visibility: LineTraceResult;
      attack: LineTraceResult;
    };

export function isMeasurementTool(
  tool: string,
): tool is MeasurementTool {
  return (
    tool === "distance" ||
    tool === "path" ||
    tool === "line-of-sight"
  );
}

export function createEmptyMeasurement():
  MeasurementState {
  return {
    origin: null,
    destination: null,
  };
}

export function selectMeasurementCell(
  state: MeasurementState,
  cell: GridPosition,
): MeasurementState {
  if (
    state.origin === null ||
    state.destination !== null
  ) {
    return {
      origin: { ...cell },
      destination: null,
    };
  }

  return {
    origin: { ...state.origin },
    destination: { ...cell },
  };
}

export function getMeasurementDestination(
  state: MeasurementState,
  hoveredCell: GridPosition | null,
): GridPosition | null {
  if (state.origin === null) {
    return null;
  }

  return state.destination ?? hoveredCell;
}

export function calculateMeasurement(
  tool: MeasurementTool,
  index: SpatialIndex,
  origin: GridPosition,
  destination: GridPosition,
): MeasurementResult {
  const { grid } = index;

  if (
    !isWithinGrid(origin, grid.dimensions) ||
    !isWithinGrid(destination, grid.dimensions)
  ) {
    throw new RangeError(
      "Measurement endpoints must be inside the battlefield.",
    );
  }

  switch (tool) {
    case "distance": {
      const squares =
        grid.movementMode === "four-directional"
          ? getOrthogonalDistance(origin, destination)
          : getGridDistance(origin, destination);

      return {
        type: "distance",
        squares,
        gridDistance: squaresToMeters(
          squares,
          grid.cellSize,
        ),
        straightLineDistance: getStraightLineDistance(
          origin,
          destination,
          grid.cellSize,
        ),
      };
    }

    case "path":
      return {
        type: "path",
        result: findMovementPath(
          index,
          origin,
          destination,
        ),
      };

    case "line-of-sight":
      return {
        type: "line-of-sight",
        visibility: traceVisibility(
          index,
          origin,
          destination,
        ),
        attack: traceAttackLine(
          index,
          origin,
          destination,
        ),
      };
  }
}
