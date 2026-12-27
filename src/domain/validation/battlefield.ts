
import type {
  BattlefieldInstance,
  GridPosition,
} from "../models";

import type { CatalogIndex } from "./catalog";

import { ValidationCollector } from "./collector";

import { isPositionWithinGrid } from "./combatant";

import type {
  ValidationOptions,
  ValidationResult,
} from "./types";

export function validateBattlefield(
  battlefield: BattlefieldInstance,
  catalog?: CatalogIndex,
  factionIds?: ReadonlySet<string>,
  options: ValidationOptions = {},
): ValidationResult {
  const collector =
    new ValidationCollector(options);

  const dimensions = battlefield.grid.dimensions;

  // GRID CONFIGURATION

  if (
    !Number.isSafeInteger(dimensions.columns) ||
    dimensions.columns <= 0 ||
    !Number.isSafeInteger(dimensions.rows) ||
    dimensions.rows <= 0
  ) {
    collector.error(
      "BATTLEFIELD_INVALID_DIMENSIONS",
      "battlefield.grid.dimensions",
      "Grid dimensions must be positive integers.",
    );
  }

  if (
    !Number.isFinite(battlefield.grid.cellSize) ||
    battlefield.grid.cellSize <= 0
  ) {
    collector.error(
      "BATTLEFIELD_INVALID_CELL_SIZE",
      "battlefield.grid.cellSize",
      "Cell size must be a positive number.",
    );
  }

  function checkPosition(
    position: GridPosition,
    path: string,
  ): void {
    if (!isPositionWithinGrid(position, dimensions)) {
      collector.error(
        "BATTLEFIELD_POSITION_OUT_OF_BOUNDS",
        path,
        "Position is outside battlefield bounds.",
      );
    }
  }

  // TERRAIN DEFINITIONS

  if (
    catalog &&
    !catalog.terrain.has(
      battlefield.terrain.defaultTerrainDefinitionId,
    )
  ) {
    collector.error(
      "TERRAIN_UNKNOWN_DEFAULT_DEFINITION",
      "battlefield.terrain.defaultTerrainDefinitionId",
      "Default terrain definition does not exist.",
    );
  }

  const terrainPositions = new Set<string>();

  battlefield.terrain.tiles.forEach((tile, index) => {
    const path = `battlefield.terrain.tiles[${index}]`;

    checkPosition(tile.position, `${path}.position`);

    const key =
      `${tile.position.x},${tile.position.y}`;

    if (terrainPositions.has(key)) {
      collector.error(
        "TERRAIN_DUPLICATE_POSITION",
        `${path}.position`,
        "Multiple terrain overrides occupy this cell.",
      );
    }

    terrainPositions.add(key);

    if (
      catalog &&
      !catalog.terrain.has(tile.terrainDefinitionId)
    ) {
      collector.error(
        "TERRAIN_UNKNOWN_DEFINITION",
        `${path}.terrainDefinitionId`,
        "Terrain definition does not exist.",
      );
    }

    if (!Number.isFinite(tile.elevation)) {
      collector.error(
        "TERRAIN_INVALID_ELEVATION",
        `${path}.elevation`,
        "Terrain elevation must be finite.",
      );
    }

    if (
      tile.movementCostOverride !== undefined &&
      (
        !Number.isFinite(tile.movementCostOverride) ||
        tile.movementCostOverride < 0
      )
    ) {
      collector.error(
        "TERRAIN_INVALID_MOVEMENT_COST",
        `${path}.movementCostOverride`,
        "Movement cost override is invalid.",
      );
    }
  });

  // BATTLEFIELD OBJECTS

  const objectIds = new Set<string>();
  const sectionIds = new Set<string>();
  const coverIds = new Set<string>();

  function checkId(
    id: string,
    ids: Set<string>,
    path: string,
  ): void {
    if (id.trim().length === 0) {
      collector.error(
        "BATTLEFIELD_EMPTY_ID",
        path,
        "Battlefield entity ID cannot be empty.",
      );
    }

    if (ids.has(id)) {
      collector.error(
        "BATTLEFIELD_DUPLICATE_ID",
        path,
        "Battlefield entity ID is duplicated.",
      );
    }

    ids.add(id);
  }

  battlefield.objectLayer.objects.forEach(
    (object, index) => {
      const path =
        `battlefield.objectLayer.objects[${index}]`;

      checkId(object.id, objectIds, `${path}.id`);

      checkPosition(object.anchor, `${path}.anchor`);

      if (
        catalog &&
        !catalog.battlefieldObjects.has(
          object.definitionId,
        )
      ) {
        collector.error(
          "OBJECT_UNKNOWN_DEFINITION",
          `${path}.definitionId`,
          "Battlefield object definition does not exist.",
        );
      }

      if (object.sections.length === 0) {
        collector.error(
          "OBJECT_MISSING_SECTIONS",
          `${path}.sections`,
          "Battlefield object has no sections.",
        );
      }

      object.sections.forEach((section, sectionIndex) => {
        const sectionPath =
          `${path}.sections[${sectionIndex}]`;

        checkId(
          section.id,
          sectionIds,
          `${sectionPath}.id`,
        );

        const placement = section.placement;

        if (placement.type === "cell") {
          checkPosition(
            placement.position,
            `${sectionPath}.placement.position`,
          );
        } else {
          const { from, to } = placement.edge;

          checkPosition(
            from,
            `${sectionPath}.placement.edge.from`,
          );

          checkPosition(
            to,
            `${sectionPath}.placement.edge.to`,
          );

          const distance =
            Math.abs(from.x - to.x) +
            Math.abs(from.y - to.y);

          if (distance !== 1) {
            collector.error(
              "OBJECT_INVALID_EDGE",
              `${sectionPath}.placement.edge`,
              "Edge must connect orthogonally adjacent cells.",
            );
          }
        }

        if (section.cover !== null) {
          const cover = section.cover;
          const coverPath = `${sectionPath}.cover`;

          checkId(
            cover.id,
            coverIds,
            `${coverPath}.id`,
          );

          if (
            catalog &&
            !catalog.cover.has(cover.definitionId)
          ) {
            collector.error(
              "COVER_UNKNOWN_DEFINITION",
              `${coverPath}.definitionId`,
              "Cover definition does not exist.",
            );
          }

          const { maximum, current } = cover.hitPoints;

          if (
            !Number.isSafeInteger(maximum) ||
            maximum < 0 ||
            !Number.isSafeInteger(current) ||
            current < 0 ||
            current > maximum
          ) {
            collector.error(
              "COVER_INVALID_HP",
              `${coverPath}.hitPoints`,
              "Cover HP is inconsistent.",
            );
          }
        }
      });
    },
  );

  // DEPLOYMENT ZONES

  const zoneIds = new Set<string>();

  function checkFactions(
    allowedFactionIds: readonly string[],
    path: string,
  ): void {
    if (!factionIds) return;

    allowedFactionIds.forEach((id, index) => {
      if (!factionIds.has(id)) {
        collector.error(
          "DEPLOYMENT_UNKNOWN_FACTION",
          `${path}[${index}]`,
          "Deployment references an unknown faction.",
        );
      }
    });
  }

  battlefield.deployment.zones.forEach((zone, index) => {
    const path =
      `battlefield.deployment.zones[${index}]`;

    checkId(zone.id, zoneIds, `${path}.id`);

    zone.cells.forEach((cell, cellIndex) => {
      checkPosition(cell, `${path}.cells[${cellIndex}]`);
    });

    checkFactions(
      zone.allowedFactionIds,
      `${path}.allowedFactionIds`,
    );
  });

  // SPAWN POINTS

  const spawnIds = new Set<string>();

  battlefield.deployment.spawnPoints.forEach(
    (spawn, index) => {
      const path =
        `battlefield.deployment.spawnPoints[${index}]`;

      checkId(spawn.id, spawnIds, `${path}.id`);

      checkPosition(spawn.position, `${path}.position`);

      checkFactions(
        spawn.allowedFactionIds,
        `${path}.allowedFactionIds`,
      );

      if (
        spawn.deploymentZoneId !== undefined &&
        !zoneIds.has(spawn.deploymentZoneId)
      ) {
        collector.error(
          "SPAWN_UNKNOWN_DEPLOYMENT_ZONE",
          `${path}.deploymentZoneId`,
          "Spawn point references an unknown zone.",
        );
      }
    },
  );

  return collector.result();
}
