
import type {
  Encounter,
  GridPosition,
  GridEdge,
  GridConfiguration,
  TerrainDefinition,
  TerrainMovementType,
  BattlefieldObjectDefinition,
  BattlefieldObject,
  BattlefieldObjectSection,
  SpatialBlockingProperties,
} from "../models";

import {
  gridPositionKey,
  isWithinGrid,
  isOrthogonallyAdjacent,
} from "./distance";

// ==================================================
// Public types
// ==================================================

export interface SpatialCatalog {
  terrain: readonly TerrainDefinition[];

  battlefieldObjects:
    readonly BattlefieldObjectDefinition[];
}

export type SpatialChannel =
  keyof SpatialBlockingProperties;

export interface SpatialObstruction {
  source: "terrain" | "object";

  definitionId: string;

  name: string;

  blocking: SpatialBlockingProperties;

  objectId?: string;

  sectionId?: string;

  coverHP?: number;
}

export interface SpatialCell {
  position: GridPosition;

  terrainDefinitionId: string;

  movementType: TerrainMovementType;

  movementCost: number;

  elevation: number;

  blocking: SpatialBlockingProperties;

  obstructions: SpatialObstruction[];

  occupantIds: string[];
}

export interface SpatialEdge {
  edge: GridEdge;

  blocking: SpatialBlockingProperties;

  obstructions: SpatialObstruction[];
}

export interface SpatialIndex {
  grid: GridConfiguration;

  cells: ReadonlyMap<string, SpatialCell>;

  edges: ReadonlyMap<string, SpatialEdge>;
}

// ==================================================
// Blocking helpers
// ==================================================

export function createNonBlocking():
  SpatialBlockingProperties {
  return {
    blocksMovement: false,
    blocksVision: false,
    blocksAttacks: false,
  };
}

export function mergeBlocking(
  first: SpatialBlockingProperties,
  second: SpatialBlockingProperties,
): SpatialBlockingProperties {
  return {
    blocksMovement:
      first.blocksMovement ||
      second.blocksMovement,

    blocksVision:
      first.blocksVision ||
      second.blocksVision,

    blocksAttacks:
      first.blocksAttacks ||
      second.blocksAttacks,
  };
}

export function hasBlocking(
  blocking: SpatialBlockingProperties,
): boolean {
  return (
    blocking.blocksMovement ||
    blocking.blocksVision ||
    blocking.blocksAttacks
  );
}

// ==================================================
// Edge identity
// ==================================================

export function gridEdgeKey(
  edge: GridEdge,
): string {
  if (
    !isOrthogonallyAdjacent(
      edge.from,
      edge.to,
    )
  ) {
    throw new RangeError(
      "Grid edges must connect orthogonally adjacent cells.",
    );
  }

  const first = gridPositionKey(edge.from);
  const second = gridPositionKey(edge.to);

  return first < second
    ? `${first}|${second}`
    : `${second}|${first}`;
}

// ==================================================
// Object section blocking
// ==================================================

export function resolveSectionBlocking(
  object: BattlefieldObject,
  section: BattlefieldObjectSection,
  definition: BattlefieldObjectDefinition,
): SpatialBlockingProperties {
  // A destroyed cover section no longer
  // provides its original obstruction.

  if (
    section.cover !== null &&
    section.cover.hitPoints.current <= 0
  ) {
    return createNonBlocking();
  }

  // An open door does not obstruct its
  // original doorway.

  if (
    definition.category === "door" &&
    object.state.door?.position === "open"
  ) {
    return createNonBlocking();
  }

  return {
    ...definition.blocking,
    ...section.blockingOverride,
  };
}

// ==================================================
// Spatial index construction
// ==================================================

export function createSpatialIndex(
  encounter: Encounter,
  catalog: SpatialCatalog,
): SpatialIndex {
  const battlefield = encounter.battlefield;

  const grid = structuredClone(
    battlefield.grid,
  );

  const { columns, rows } = grid.dimensions;

  if (
    !Number.isSafeInteger(columns) ||
    !Number.isSafeInteger(rows) ||
    columns <= 0 ||
    rows <= 0
  ) {
    throw new RangeError(
      "Invalid battlefield dimensions.",
    );
  }

  // Protect against unexpectedly large
  // imported battlefields.

  if (columns * rows > 100_000) {
    throw new RangeError(
      "Battlefield exceeds spatial index capacity.",
    );
  }

  const terrainDefinitions = new Map(
    catalog.terrain.map((definition) => [
      definition.id,
      definition,
    ]),
  );

  const objectDefinitions = new Map(
    catalog.battlefieldObjects.map(
      (definition) => [
        definition.id,
        definition,
      ],
    ),
  );

  const terrainTiles = new Map(
    battlefield.terrain.tiles.map(
      (tile) => [
        gridPositionKey(tile.position),
        tile,
      ],
    ),
  );

  const cells = new Map<string, SpatialCell>();

  const edges = new Map<string, SpatialEdge>();

  // ----------------------------------------------
  // Terrain cells
  // ----------------------------------------------

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const position = { x, y };

      const key = gridPositionKey(position);

      const tile = terrainTiles.get(key);

      const definitionId =
        tile?.terrainDefinitionId ??
        battlefield.terrain
          .defaultTerrainDefinitionId;

      const definition =
        terrainDefinitions.get(definitionId);

      if (!definition) {
        throw new Error(
          `Unknown terrain definition: ${definitionId}`,
        );
      }

      const blocking: SpatialBlockingProperties = {
        ...definition.blocking,
        ...tile?.blockingOverride,
      };

      if (
        definition.movement.type ===
        "impassable"
      ) {
        blocking.blocksMovement = true;
      }

      const movementCost =
        tile?.movementCostOverride ??
        definition.movement
          .movementCostMultiplier;

      if (
        !Number.isFinite(movementCost) ||
        movementCost < 0
      ) {
        throw new RangeError(
          `Invalid movement cost at ${key}.`,
        );
      }

      const obstructions:
        SpatialObstruction[] = [];

      if (hasBlocking(blocking)) {
        obstructions.push({
          source: "terrain",

          definitionId,

          name: definition.name,

          blocking: { ...blocking },
        });
      }

      cells.set(key, {
        position,

        terrainDefinitionId: definitionId,

        movementType:
          definition.movement.type,

        movementCost,

        elevation: tile?.elevation ?? 0,

        blocking,

        obstructions,

        occupantIds: [],
      });
    }
  }

  // ----------------------------------------------
  // Battlefield objects
  // ----------------------------------------------

  for (
    const object of
    battlefield.objectLayer.objects
  ) {
    const definition =
      objectDefinitions.get(
        object.definitionId,
      );

    if (!definition) {
      throw new Error(
        `Unknown battlefield object: ${object.definitionId}`,
      );
    }

    for (const section of object.sections) {
      const blocking = resolveSectionBlocking(
        object,
        section,
        definition,
      );

      const obstruction: SpatialObstruction = {
        source: "object",

        definitionId: definition.id,

        name: object.label ?? definition.name,

        objectId: object.id,

        sectionId: section.id,

        blocking,

        ...(section.cover !== null
          ? {
              coverHP:
                section.cover.hitPoints.current,
            }
          : {}),
      };

      const placement = section.placement;

      if (placement.type === "cell") {
        const key = gridPositionKey(
          placement.position,
        );

        const cell = cells.get(key);

        if (!cell) {
          throw new RangeError(
            `Object section is outside the battlefield: ${key}`,
          );
        }

        if (!hasBlocking(blocking)) {
          continue;
        }

        cell.blocking = mergeBlocking(
          cell.blocking,
          blocking,
        );

        cell.obstructions.push(obstruction);

        continue;
      }

      // ------------------------------------------
      // Edge-based objects
      // ------------------------------------------

      const edge = placement.edge;

      if (
        !isWithinGrid(
          edge.from,
          grid.dimensions,
        ) ||
        !isWithinGrid(
          edge.to,
          grid.dimensions,
        )
      ) {
        throw new RangeError(
          "Object edge is outside the battlefield.",
        );
      }

      const key = gridEdgeKey(edge);

      if (!hasBlocking(blocking)) {
        continue;
      }

      const existing = edges.get(key);

      if (existing) {
        existing.blocking = mergeBlocking(
          existing.blocking,
          blocking,
        );

        existing.obstructions.push(
          obstruction,
        );
      } else {
        edges.set(key, {
          edge: structuredClone(edge),

          blocking: { ...blocking },

          obstructions: [obstruction],
        });
      }
    }
  }

  // ----------------------------------------------
  // Combatant occupancy
  // ----------------------------------------------

  for (
    const combatant of encounter.combatants
  ) {
    if (
      combatant.participation !== "deployed" ||
      combatant.position === null
    ) {
      continue;
    }

    const key = gridPositionKey(
      combatant.position,
    );

    const cell = cells.get(key);

    if (!cell) {
      throw new RangeError(
        `Combatant is outside the battlefield: ${combatant.id}`,
      );
    }

    cell.occupantIds.push(combatant.id);
  }

  return {
    grid,
    cells,
    edges,
  };
}

// ==================================================
// Spatial queries
// ==================================================

export function getSpatialCell(
  index: SpatialIndex,
  position: GridPosition,
): SpatialCell | null {
  if (
    !isWithinGrid(
      position,
      index.grid.dimensions,
    )
  ) {
    return null;
  }

  return (
    index.cells.get(
      gridPositionKey(position),
    ) ?? null
  );
}

export function getSpatialEdge(
  index: SpatialIndex,
  from: GridPosition,
  to: GridPosition,
): SpatialEdge | null {
  if (
    !isWithinGrid(
      from,
      index.grid.dimensions,
    ) ||
    !isWithinGrid(
      to,
      index.grid.dimensions,
    ) ||
    !isOrthogonallyAdjacent(from, to)
  ) {
    return null;
  }

  return (
    index.edges.get(
      gridEdgeKey({ from, to }),
    ) ?? null
  );
}

export function isCellBlocked(
  index: SpatialIndex,
  position: GridPosition,
  channel: SpatialChannel,
): boolean {
  const cell = getSpatialCell(
    index,
    position,
  );

  return cell === null ||
    cell.blocking[channel];
}

export function isEdgeBlocked(
  index: SpatialIndex,
  from: GridPosition,
  to: GridPosition,
  channel: SpatialChannel,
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
    !isOrthogonallyAdjacent(from, to)
  ) {
    return true;
  }

  const edge = getSpatialEdge(
    index,
    from,
    to,
  );

  return edge?.blocking[channel] ?? false;
}

export function isCellOccupied(
  index: SpatialIndex,
  position: GridPosition,
  ignoredCombatantId?: string,
): boolean {
  const cell = getSpatialCell(
    index,
    position,
  );

  return cell?.occupantIds.some(
    (id) => id !== ignoredCombatantId,
  ) ?? false;
}

export function getCellObstructions(
  index: SpatialIndex,
  position: GridPosition,
  channel: SpatialChannel,
): SpatialObstruction[] {
  return (
    getSpatialCell(index, position)
      ?.obstructions.filter(
        (item) => item.blocking[channel],
      ) ?? []
  );
}

export function getEdgeObstructions(
  index: SpatialIndex,
  from: GridPosition,
  to: GridPosition,
  channel: SpatialChannel,
): SpatialObstruction[] {
  return (
    getSpatialEdge(index, from, to)
      ?.obstructions.filter(
        (item) => item.blocking[channel],
      ) ?? []
  );
}

