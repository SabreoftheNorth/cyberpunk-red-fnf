
import type {
  GridPosition,
  GridDimensions,
} from "../models";

export function isValidGridPosition(
  position: GridPosition,
): boolean {
  return (
    Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y)
  );
}

export function assertGridPosition(
  position: GridPosition,
): void {
  if (!isValidGridPosition(position)) {
    throw new RangeError(
      "Grid coordinates must be safe integers.",
    );
  }
}

export function isWithinGrid(
  position: GridPosition,
  dimensions: GridDimensions,
): boolean {
  return (
    isValidGridPosition(position) &&
    position.x >= 0 &&
    position.y >= 0 &&
    position.x < dimensions.columns &&
    position.y < dimensions.rows
  );
}

export function sameGridPosition(
  first: GridPosition,
  second: GridPosition,
): boolean {
  return (
    first.x === second.x &&
    first.y === second.y
  );
}

export function gridPositionKey(
  position: GridPosition,
): string {
  assertGridPosition(position);

  return `${position.x},${position.y}`;
}

// Normal RED movement on an eight-directional grid.
// Diagonal movement costs one square.

export function getGridDistance(
  origin: GridPosition,
  destination: GridPosition,
): number {
  assertGridPosition(origin);
  assertGridPosition(destination);

  return Math.max(
    Math.abs(destination.x - origin.x),
    Math.abs(destination.y - origin.y),
  );
}

// Orthogonal distance, useful for identifying
// shared cell edges and cardinal adjacency.

export function getOrthogonalDistance(
  origin: GridPosition,
  destination: GridPosition,
): number {
  assertGridPosition(origin);
  assertGridPosition(destination);

  return (
    Math.abs(destination.x - origin.x) +
    Math.abs(destination.y - origin.y)
  );
}

export function isAdjacentCell(
  origin: GridPosition,
  destination: GridPosition,
): boolean {
  return getGridDistance(
    origin,
    destination,
  ) === 1;
}

export function isOrthogonallyAdjacent(
  origin: GridPosition,
  destination: GridPosition,
): boolean {
  return getOrthogonalDistance(
    origin,
    destination,
  ) === 1;
}

export function squaresToMeters(
  squares: number,
  cellSize = 2,
): number {
  if (
    !Number.isFinite(squares) ||
    squares < 0
  ) {
    throw new RangeError(
      "Square distance must be finite and non-negative.",
    );
  }

  if (
    !Number.isFinite(cellSize) ||
    cellSize <= 0
  ) {
    throw new RangeError(
      "Cell size must be finite and positive.",
    );
  }

  return squares * cellSize;
}

// Physical center-to-center distance.
// This is a geometric measurement, not a
// complete ranged attack resolution rule.

export function getStraightLineDistance(
  origin: GridPosition,
  destination: GridPosition,
  cellSize = 2,
): number {
  assertGridPosition(origin);
  assertGridPosition(destination);

  const distance = Math.hypot(
    destination.x - origin.x,
    destination.y - origin.y,
  );

  return squaresToMeters(
    distance,
    cellSize,
  );
}

export function getNeighboringCells(
  position: GridPosition,
  dimensions: GridDimensions,
): GridPosition[] {
  assertGridPosition(position);

  if (!isWithinGrid(position, dimensions)) {
    return [];
  }

  const offsets = [
    { x: 0, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
    { x: -1, y: 1 },
    { x: -1, y: 0 },
    { x: -1, y: -1 },
  ];

  return offsets
    .map((offset) => ({
      x: position.x + offset.x,
      y: position.y + offset.y,
    }))
    .filter((neighbor) =>
      isWithinGrid(neighbor, dimensions),
    );
}
