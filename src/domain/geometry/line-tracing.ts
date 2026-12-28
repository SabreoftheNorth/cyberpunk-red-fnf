
import type {
  GridPosition,
  GridEdge,
} from "../models";

import {
  assertGridPosition,
  isWithinGrid,
  gridPositionKey,
} from "./distance";

import {
  gridEdgeKey,
  getCellObstructions,
  getEdgeObstructions,
} from "./spatial-index";

import type {
  SpatialIndex,
  SpatialChannel,
  SpatialObstruction,
} from "./spatial-index";

// ==================================================
// Public types
// ==================================================

export type LineTraceElement =
  | {
      type: "cell";
      position: GridPosition;
    }
  | {
      type: "edge";
      edge: GridEdge;
    };

export interface LineObstruction {
  element: LineTraceElement;
  obstructions: SpatialObstruction[];
}

export interface LineTraceResult {
  origin: GridPosition;
  destination: GridPosition;
  elements: LineTraceElement[];
  blocked: boolean;
  hits: LineObstruction[];
  firstObstruction: LineObstruction | null;
}

export interface LineTraceOptions {
  includeOrigin?: boolean;
  includeDestination?: boolean;
}

// ==================================================
// Grid traversal
// ==================================================

export function traceGridLine(
  origin: GridPosition,
  destination: GridPosition,
): LineTraceElement[] {
  assertGridPosition(origin);
  assertGridPosition(destination);

  const elements: LineTraceElement[] = [];

  const visitedCells = new Set<string>();
  const visitedEdges = new Set<string>();

  function addCell(position: GridPosition): void {
    const key = gridPositionKey(position);

    if (visitedCells.has(key)) {
      return;
    }

    visitedCells.add(key);

    elements.push({
      type: "cell",
      position: { ...position },
    });
  }

  function addEdge(
    from: GridPosition,
    to: GridPosition,
  ): void {
    const edge = {
      from: { ...from },
      to: { ...to },
    };

    const key = gridEdgeKey(edge);

    if (visitedEdges.has(key)) {
      return;
    }

    visitedEdges.add(key);

    elements.push({
      type: "edge",
      edge,
    });
  }

  const dx = Math.abs(
    destination.x - origin.x,
  );

  const dy = Math.abs(
    destination.y - origin.y,
  );

  if (dx + dy > 100_000) {
    throw new RangeError(
      "Line exceeds traversal capacity.",
    );
  }

  const sx = Math.sign(
    destination.x - origin.x,
  );

  const sy = Math.sign(
    destination.y - origin.y,
  );

  let x = origin.x;
  let y = origin.y;

  let crossedX = 0;
  let crossedY = 0;

  addCell(origin);

  while (
    x !== destination.x ||
    y !== destination.y
  ) {
    const current = { x, y };

    // Integer comparisons avoid floating-point
    // ambiguity when crossing exact corners.

    const nextX =
      crossedX < dx
        ? (2 * crossedX + 1) * dy
        : Infinity;

    const nextY =
      crossedY < dy
        ? (2 * crossedY + 1) * dx
        : Infinity;

    if (nextX < nextY) {
      const next = {
        x: x + sx,
        y,
      };

      addEdge(current, next);
      addCell(next);

      x += sx;
      crossedX++;

      continue;
    }

    if (nextY < nextX) {
      const next = {
        x,
        y: y + sy,
      };

      addEdge(current, next);
      addCell(next);

      y += sy;
      crossedY++;

      continue;
    }

    // Exact corner crossing.
    // Include both touching side cells and
    // all four adjoining edges.

    const horizontal = {
      x: x + sx,
      y,
    };

    const vertical = {
      x,
      y: y + sy,
    };

    const diagonal = {
      x: x + sx,
      y: y + sy,
    };

    addEdge(current, horizontal);
    addEdge(current, vertical);

    addCell(horizontal);
    addCell(vertical);

    addEdge(horizontal, diagonal);
    addEdge(vertical, diagonal);

    addCell(diagonal);

    x += sx;
    y += sy;

    crossedX++;
    crossedY++;
  }

  return elements;
}

// ==================================================
// Obstruction tracing
// ==================================================

export function traceSpatialLine(
  index: SpatialIndex,
  origin: GridPosition,
  destination: GridPosition,
  channel: SpatialChannel,
  options: LineTraceOptions = {},
): LineTraceResult {
  if (
    !isWithinGrid(
      origin,
      index.grid.dimensions,
    ) ||
    !isWithinGrid(
      destination,
      index.grid.dimensions,
    )
  ) {
    throw new RangeError(
      "Line endpoints must be inside the battlefield.",
    );
  }

  const elements = traceGridLine(
    origin,
    destination,
  );

  const hits: LineObstruction[] = [];

  const originKey = gridPositionKey(origin);

  const destinationKey =
    gridPositionKey(destination);

  for (const element of elements) {
    let obstructions: SpatialObstruction[];

    if (element.type === "cell") {
      const key = gridPositionKey(
        element.position,
      );

      if (
        key === originKey &&
        !options.includeOrigin
      ) {
        continue;
      }

      if (
        key === destinationKey &&
        options.includeDestination === false
      ) {
        continue;
      }

      obstructions = getCellObstructions(
        index,
        element.position,
        channel,
      );
    } else {
      obstructions = getEdgeObstructions(
        index,
        element.edge.from,
        element.edge.to,
        channel,
      );
    }

    if (obstructions.length > 0) {
      hits.push({
        element,
        obstructions,
      });
    }
  }

  return {
    origin: { ...origin },

    destination: { ...destination },

    elements,

    blocked: hits.length > 0,

    hits,

    firstObstruction: hits[0] ?? null,
  };
}

// ==================================================
// Convenience queries
// ==================================================

export function traceVisibility(
  index: SpatialIndex,
  origin: GridPosition,
  destination: GridPosition,
): LineTraceResult {
  return traceSpatialLine(
    index,
    origin,
    destination,
    "blocksVision",
  );
}

export function traceAttackLine(
  index: SpatialIndex,
  origin: GridPosition,
  destination: GridPosition,
): LineTraceResult {
  return traceSpatialLine(
    index,
    origin,
    destination,
    "blocksAttacks",
  );
}
