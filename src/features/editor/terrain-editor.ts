
import type {
  Encounter,
  GridPosition,
  TerrainDefinition,
  TerrainTile,
} from "../../domain/models";

export type TerrainEditorTool =
  | "inspect"
  | "paint"
  | "erase";

export function isEditableCell(
  encounter: Encounter,
  position: GridPosition,
): boolean {
  const { columns, rows } =
    encounter.battlefield.grid.dimensions;

  return (
    Number.isInteger(position.x) &&
    Number.isInteger(position.y) &&
    position.x >= 0 &&
    position.y >= 0 &&
    position.x < columns &&
    position.y < rows
  );
}

function samePosition(
  first: GridPosition,
  second: GridPosition,
): boolean {
  return (
    first.x === second.x &&
    first.y === second.y
  );
}

function replaceTerrainTiles(
  encounter: Encounter,
  tiles: TerrainTile[],
): Encounter {
  return {
    ...encounter,

    battlefield: {
      ...encounter.battlefield,

      terrain: {
        ...encounter.battlefield.terrain,
        tiles,
      },
    },
  };
}

export function eraseTerrainCell(
  encounter: Encounter,
  position: GridPosition,
): Encounter {
  if (!isEditableCell(encounter, position)) {
    throw new RangeError(
      "Terrain position is outside the battlefield.",
    );
  }

  const currentTiles =
    encounter.battlefield.terrain.tiles;

  const tiles = currentTiles.filter(
    (tile) => !samePosition(tile.position, position),
  );

  if (tiles.length === currentTiles.length) {
    return encounter;
  }

  return replaceTerrainTiles(encounter, tiles);
}

export function paintTerrainCell(
  encounter: Encounter,
  position: GridPosition,
  terrainDefinitionId: string,
  catalog: readonly TerrainDefinition[],
): Encounter {
  if (!isEditableCell(encounter, position)) {
    throw new RangeError(
      "Terrain position is outside the battlefield.",
    );
  }

  const definition = catalog.find(
    (item) => item.id === terrainDefinitionId,
  );

  if (!definition) {
    throw new Error(
      `Unknown terrain definition: ${terrainDefinitionId}`,
    );
  }

  const terrain = encounter.battlefield.terrain;

  const existing = terrain.tiles.find(
    (tile) => samePosition(tile.position, position),
  );

  if (
    existing?.terrainDefinitionId ===
    terrainDefinitionId
  ) {
    return encounter;
  }

  if (
    !existing &&
    terrainDefinitionId ===
      terrain.defaultTerrainDefinitionId
  ) {
    return encounter;
  }

  const replacement: TerrainTile = {
    ...existing,

    position: { ...position },

    terrainDefinitionId,

    elevation: existing?.elevation ?? 0,
  };

  const tiles = existing
    ? terrain.tiles.map((tile) =>
        samePosition(tile.position, position)
          ? replacement
          : tile,
      )
    : [...terrain.tiles, replacement];

  return replaceTerrainTiles(encounter, tiles);
}

export function getStrokeCells(
  start: GridPosition,
  end: GridPosition,
): GridPosition[] {
  const cells: GridPosition[] = [];

  let x = start.x;
  let y = start.y;

  const dx = Math.abs(end.x - start.x);
  const dy = -Math.abs(end.y - start.y);

  const sx = start.x < end.x ? 1 : -1;
  const sy = start.y < end.y ? 1 : -1;

  let error = dx + dy;

  while (true) {
    cells.push({ x, y });

    if (x === end.x && y === end.y) {
      break;
    }

    const doubledError = 2 * error;

    if (doubledError >= dy) {
      error += dy;
      x += sx;
    }

    if (doubledError <= dx) {
      error += dx;
      y += sy;
    }
  }

  return cells;
}
