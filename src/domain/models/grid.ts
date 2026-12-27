
import type { GridPosition } from "./common";

// Official Cyberpunk RED grid scale.

export const RED_GRID_CELL_SIZE = 2 as const;

export type GridDirection =
  | "north"
  | "north-east"
  | "east"
  | "south-east"
  | "south"
  | "south-west"
  | "west"
  | "north-west";

export type GridMovementMode =
  | "four-directional"
  | "eight-directional";

export interface GridDimensions {
  columns: number;
  rows: number;
}

export interface GridConfiguration {
  dimensions: GridDimensions;

  cellSize: number;
  movementMode: GridMovementMode;
}

export interface GridOffset {
  x: number;
  y: number;
}

export interface GridRectangle {
  origin: GridPosition;

  width: number;
  height: number;
}

export interface GridFootprint {
  width: number;
  height: number;
}

export interface GridRegion {
  cells: GridPosition[];
}

export interface GridPath {
  positions: GridPosition[];

  movementCost: number;
}

export interface GridEdge {
  from: GridPosition;
  to: GridPosition;
}

export const GRID_DIRECTION_OFFSETS: Readonly<
  Record<GridDirection, Readonly<GridOffset>>
> = {
  north:      { x: 0,  y: -1 },
  "north-east": { x: 1,  y: -1 },
  east:       { x: 1,  y: 0 },
  "south-east": { x: 1,  y: 1 },
  south:      { x: 0,  y: 1 },
  "south-west": { x: -1, y: 1 },
  west:       { x: -1, y: 0 },
  "north-west": { x: -1, y: -1 },
};

export const DEFAULT_GRID_CONFIGURATION:
  Readonly<GridConfiguration> = {
    dimensions: {
      columns: 30,
      rows: 20,
    },

    cellSize: RED_GRID_CELL_SIZE,
    movementMode: "eight-directional",
  };
