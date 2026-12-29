import { resolveSectionBlocking } from "../geometry/spatial-index";
import type {
  Encounter, GridPosition, TerrainDefinition, BattlefieldObjectDefinition,
} from "../models";

// Shared Phase 1 deployment rules. Recheck after terrain editing before
// initiative, even when the original deployment was legal.
export interface DeploymentCatalog {
  terrain: readonly TerrainDefinition[];

  battlefieldObjects:
    readonly BattlefieldObjectDefinition[];
}

export type DeploymentValidation =
  | { valid: true }
  | { valid: false; reason: string };

export function samePosition(
  first: GridPosition,
  second: GridPosition,
): boolean {
  return (
    first.x === second.x &&
    first.y === second.y
  );
}

export function validateDeploymentPosition(
  encounter: Encounter,
  position: GridPosition,
  catalog: DeploymentCatalog,
  ignoredCombatantId?: string,
): DeploymentValidation {
  const { columns, rows } =
    encounter.battlefield.grid.dimensions;

  if (
    !Number.isSafeInteger(position.x) ||
    !Number.isSafeInteger(position.y) ||
    position.x < 0 ||
    position.y < 0 ||
    position.x >= columns ||
    position.y >= rows
  ) {
    return {
      valid: false,
      reason: "Position is outside the battlefield.",
    };
  }

  const terrainLayer =
    encounter.battlefield.terrain;

  const tile = terrainLayer.tiles.find(
    (item) =>
      samePosition(item.position, position),
  );

  const terrainDefinitionId =
    tile?.terrainDefinitionId ??
    terrainLayer.defaultTerrainDefinitionId;

  const terrain = catalog.terrain.find(
    (item) => item.id === terrainDefinitionId,
  );

  if (!terrain) {
    return {
      valid: false,
      reason: "Unknown terrain definition.",
    };
  }

  const terrainBlocksMovement =
    tile?.blockingOverride?.blocksMovement ??
    terrain.blocking.blocksMovement;

  if (
    terrainBlocksMovement ||
    terrain.movement.type === "impassable"
  ) {
    return {
      valid: false,
      reason: "Terrain blocks deployment.",
    };
  }

  for (
    const object of
    encounter.battlefield.objectLayer.objects
  ) {
    for (const section of object.sections) {
      if (
        section.placement.type !== "cell" ||
        !samePosition(
          section.placement.position,
          position,
        )
      ) {
        continue;
      }

      const definition =
        catalog.battlefieldObjects.find(
          (item) =>
            item.id === object.definitionId,
        );

      if (!definition) {
        return {
          valid: false,
          reason: "Unknown battlefield object.",
        };
      }

      // Use the same live section state as pathfinding (Core p. 182).
      if (resolveSectionBlocking(object, section, definition).blocksMovement) {
        return {
          valid: false,
          reason: `${definition.name} blocks deployment.`,
        };
      }
    }
  }

  const occupied = encounter.combatants.some(
    (combatant) =>
      combatant.id !== ignoredCombatantId &&
      combatant.participation === "deployed" &&
      combatant.position !== null &&
      samePosition(
        combatant.position,
        position,
      ),
  );

  if (occupied) {
    return {
      valid: false,
      reason: "Another combatant occupies this square.",
    };
  }

  return { valid: true };
}
