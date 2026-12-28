
import type {
  GridPosition,
  GridPath,
} from "../models";

import {
  gridPositionKey,
  isWithinGrid,
  isAdjacentCell,
  isOrthogonallyAdjacent,
  sameGridPosition,
  getNeighboringCells,
} from "./distance";

import {
  getSpatialCell,
  isCellBlocked,
  isEdgeBlocked,
  isCellOccupied,
} from "./spatial-index";

import type {
  SpatialIndex,
} from "./spatial-index";

// ==================================================
// Public types
// ==================================================

export interface PathfindingOptions {
  ignoredCombatantId?: string;

  blockOccupiedCells?: boolean;

  allowOccupiedDestination?: boolean;

  preventCornerCutting?: boolean;

  maximumCost?: number;
}

export type PathfindingResult =
  | {
      found: true;
      path: GridPath;
      steps: number;
    }
  | {
      found: false;
      reason:
        | "invalid-endpoint"
        | "blocked-origin"
        | "blocked-destination"
        | "no-path";
    };

// ==================================================
// Movement checks
// ==================================================

function canEnterCell(
  index: SpatialIndex,
  position: GridPosition,
  options: PathfindingOptions,
): boolean {
  if (
    isCellBlocked(
      index,
      position,
      "blocksMovement",
    )
  ) {
    return false;
  }

  if (
    options.blockOccupiedCells !== false &&
    isCellOccupied(
      index,
      position,
      options.ignoredCombatantId,
    )
  ) {
    return false;
  }

  return true;
}

export function canTraverseStep(
  index: SpatialIndex,
  from: GridPosition,
  to: GridPosition,
  options: PathfindingOptions = {},
): boolean {
  if (
    !isWithinGrid(
      from,
      index.grid.dimensions,
    ) ||
    !isWithinGrid(
      to,
      index.grid.dimensions,
    ) ||
    !isAdjacentCell(from, to)
  ) {
    return false;
  }

  if (
    isCellBlocked(
      index,
      from,
      "blocksMovement",
    ) ||
    !canEnterCell(index, to, options)
  ) {
    return false;
  }

  if (isOrthogonallyAdjacent(from, to)) {
    return !isEdgeBlocked(
      index,
      from,
      to,
      "blocksMovement",
    );
  }

  if (
    index.grid.movementMode ===
    "four-directional"
  ) {
    return false;
  }

  // Diagonal traversal.

  const horizontal = {
    x: to.x,
    y: from.y,
  };

  const vertical = {
    x: from.x,
    y: to.y,
  };

  const horizontalClear =
    canEnterCell(
      index,
      horizontal,
      options,
    ) &&
    !isEdgeBlocked(
      index,
      from,
      horizontal,
      "blocksMovement",
    ) &&
    !isEdgeBlocked(
      index,
      horizontal,
      to,
      "blocksMovement",
    );

  const verticalClear =
    canEnterCell(
      index,
      vertical,
      options,
    ) &&
    !isEdgeBlocked(
      index,
      from,
      vertical,
      "blocksMovement",
    ) &&
    !isEdgeBlocked(
      index,
      vertical,
      to,
      "blocksMovement",
    );

  return options.preventCornerCutting !== false
    ? horizontalClear && verticalClear
    : horizontalClear || verticalClear;
}

// ==================================================
// Priority queue
// ==================================================

interface QueueEntry {
  position: GridPosition;
  cost: number;
}

class MinQueue {
  private entries: QueueEntry[] = [];

  get size(): number {
    return this.entries.length;
  }

  push(entry: QueueEntry): void {
    this.entries.push(entry);

    let index = this.entries.length - 1;

    while (index > 0) {
      const parent = Math.floor(
        (index - 1) / 2,
      );

      if (
        this.entries[parent].cost <=
        this.entries[index].cost
      ) {
        break;
      }

      [
        this.entries[parent],
        this.entries[index],
      ] = [
        this.entries[index],
        this.entries[parent],
      ];

      index = parent;
    }
  }

  pop(): QueueEntry | undefined {
    if (this.entries.length === 0) {
      return undefined;
    }

    const first = this.entries[0];

    const last = this.entries.pop()!;

    if (this.entries.length === 0) {
      return first;
    }

    this.entries[0] = last;

    let index = 0;

    while (true) {
      const left = index * 2 + 1;
      const right = index * 2 + 2;

      let smallest = index;

      if (
        left < this.entries.length &&
        this.entries[left].cost <
          this.entries[smallest].cost
      ) {
        smallest = left;
      }

      if (
        right < this.entries.length &&
        this.entries[right].cost <
          this.entries[smallest].cost
      ) {
        smallest = right;
      }

      if (smallest === index) {
        break;
      }

      [
        this.entries[index],
        this.entries[smallest],
      ] = [
        this.entries[smallest],
        this.entries[index],
      ];

      index = smallest;
    }

    return first;
  }
}

// ==================================================
// Path reconstruction
// ==================================================

function reconstructPath(
  destination: GridPosition,
  previous: ReadonlyMap<string, GridPosition>,
): GridPosition[] {
  const positions: GridPosition[] = [];

  let current: GridPosition | undefined =
    destination;

  while (current !== undefined) {
    positions.push({ ...current });

    current = previous.get(
      gridPositionKey(current),
    );
  }

  return positions.reverse();
}

// ==================================================
// Lowest-cost path
// ==================================================

export function findMovementPath(
  index: SpatialIndex,
  origin: GridPosition,
  destination: GridPosition,
  options: PathfindingOptions = {},
): PathfindingResult {
  const maximumCost =
    options.maximumCost ?? Infinity;

  if (
    Number.isNaN(maximumCost) ||
    maximumCost < 0
  ) {
    throw new RangeError(
      "Maximum movement cost must be non-negative.",
    );
  }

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
    return {
      found: false,
      reason: "invalid-endpoint",
    };
  }

  if (
    isCellBlocked(
      index,
      origin,
      "blocksMovement",
    )
  ) {
    return {
      found: false,
      reason: "blocked-origin",
    };
  }

  if (sameGridPosition(origin, destination)) {
    return {
      found: true,

      path: {
        positions: [{ ...origin }],
        movementCost: 0,
      },

      steps: 0,
    };
  }

  const destinationOptions =
    options.allowOccupiedDestination
      ? {
          ...options,
          blockOccupiedCells: false,
        }
      : options;

  if (
    !canEnterCell(
      index,
      destination,
      destinationOptions,
    )
  ) {
    return {
      found: false,
      reason: "blocked-destination",
    };
  }

  const queue = new MinQueue();

  const costs = new Map<string, number>();

  const previous =
    new Map<string, GridPosition>();

  const originKey = gridPositionKey(origin);

  costs.set(originKey, 0);

  queue.push({
    position: { ...origin },
    cost: 0,
  });

  while (queue.size > 0) {
    const current = queue.pop()!;

    const currentKey = gridPositionKey(
      current.position,
    );

    if (
      current.cost !== costs.get(currentKey)
    ) {
      continue;
    }

    if (
      sameGridPosition(
        current.position,
        destination,
      )
    ) {
      const positions = reconstructPath(
        destination,
        previous,
      );

      return {
        found: true,

        path: {
          positions,
          movementCost: current.cost,
        },

        steps: positions.length - 1,
      };
    }

    const neighbors = getNeighboringCells(
      current.position,
      index.grid.dimensions,
    );

    for (const neighbor of neighbors) {
      const isDestination =
        sameGridPosition(
          neighbor,
          destination,
        );

      const stepOptions =
        isDestination &&
        options.allowOccupiedDestination
          ? {
              ...options,
              blockOccupiedCells: false,
            }
          : options;

      // Occupied destination permission applies
      // only to the destination, not side cells.

      if (
        isDestination &&
        options.allowOccupiedDestination &&
        options.blockOccupiedCells !== false &&
        !isOrthogonallyAdjacent(
          current.position,
          neighbor,
        )
      ) {
        const horizontal = {
          x: neighbor.x,
          y: current.position.y,
        };

        const vertical = {
          x: current.position.x,
          y: neighbor.y,
        };

        const horizontalClear =
          canEnterCell(
            index,
            horizontal,
            options,
          ) &&
          !isEdgeBlocked(
            index,
            current.position,
            horizontal,
            "blocksMovement",
          ) &&
          !isEdgeBlocked(
            index,
            horizontal,
            neighbor,
            "blocksMovement",
          );

        const verticalClear =
          canEnterCell(
            index,
            vertical,
            options,
          ) &&
          !isEdgeBlocked(
            index,
            current.position,
            vertical,
            "blocksMovement",
          ) &&
          !isEdgeBlocked(
            index,
            vertical,
            neighbor,
            "blocksMovement",
          );

        const clear =
          options.preventCornerCutting !== false
            ? horizontalClear && verticalClear
            : horizontalClear || verticalClear;

        if (!clear) {
          continue;
        }
      }

      if (
        !canTraverseStep(
          index,
          current.position,
          neighbor,
          stepOptions,
        )
      ) {
        continue;
      }

      const cell = getSpatialCell(
        index,
        neighbor,
      );

      if (!cell) {
        continue;
      }

      const nextCost =
        current.cost + cell.movementCost;

      if (nextCost > maximumCost) {
        continue;
      }

      const key = gridPositionKey(neighbor);

      const existingCost =
        costs.get(key) ?? Infinity;

      if (nextCost >= existingCost) {
        continue;
      }

      costs.set(key, nextCost);

      previous.set(
        key,
        { ...current.position },
      );

      queue.push({
        position: { ...neighbor },
        cost: nextCost,
      });
    }
  }

  return {
    found: false,
    reason: "no-path",
  };
}
