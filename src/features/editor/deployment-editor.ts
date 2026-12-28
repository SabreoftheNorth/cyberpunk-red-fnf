
import type {
  Encounter,
  GridPosition,
  CombatantInstance,
  CombatantTemplate,
  TerrainDefinition,
  BattlefieldObjectDefinition,
} from "../../domain/models";

import {
  createCombatantInstance,
} from "../../domain/factories";
import { evaluateContentPermission } from "../../domain/rules/enforcement-adapters";

export interface DeploymentCatalog {
  terrain: readonly TerrainDefinition[];

  battlefieldObjects:
    readonly BattlefieldObjectDefinition[];
}

export type DeploymentValidation =
  | { valid: true }
  | { valid: false; reason: string };

function samePosition(
  first: GridPosition,
  second: GridPosition,
): boolean {
  return (
    first.x === second.x &&
    first.y === second.y
  );
}

function requirePreparation(
  encounter: Encounter,
): void {
  if (encounter.status !== "preparation") {
    throw new Error(
      "Deployment editing requires a preparation encounter.",
    );
  }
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

      const blocksMovement =
        section.blockingOverride?.blocksMovement ??
        definition.blocking.blocksMovement;

      if (blocksMovement) {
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

function replaceCombatant(
  encounter: Encounter,
  combatant: CombatantInstance,
): Encounter {
  return {
    ...encounter,

    combatants: encounter.combatants.map(
      (item) =>
        item.id === combatant.id
          ? combatant
          : item,
    ),
  };
}

export function addReserveCombatant(
  encounter: Encounter,
  template: CombatantTemplate,
  factionId: string | null = null,
): Encounter {
  requirePreparation(encounter);
  const [blocked] = evaluateContentPermission(encounter.settings, template.source, template.id);
  if (blocked) throw new Error(blocked.message);

  if (
    factionId !== null &&
    !encounter.factions.factions.some(
      (faction) => faction.id === factionId,
    )
  ) {
    throw new Error("Unknown faction.");
  }

  const combatant = createCombatantInstance(
    template,
    {
      encounterId: encounter.id,
      factionId,
      position: null,
      controlMode: "manual",
    },
  );

  return {
    ...encounter,

    combatants: [
      ...encounter.combatants,
      combatant,
    ],
  };
}

export function deployCombatantAtCell(
  encounter: Encounter,
  combatantId: string,
  position: GridPosition,
  catalog: DeploymentCatalog,
): Encounter {
  requirePreparation(encounter);

  const combatant = encounter.combatants.find(
    (item) => item.id === combatantId,
  );

  if (!combatant) {
    throw new Error("Unknown combatant.");
  }

  if (combatant.participation === "removed") {
    throw new Error(
      "Removed combatants cannot be deployed.",
    );
  }

  const validation =
    validateDeploymentPosition(
      encounter,
      position,
      catalog,
      combatantId,
    );

  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  if (
    combatant.participation === "deployed" &&
    combatant.position !== null &&
    samePosition(combatant.position, position)
  ) {
    return encounter;
  }

  return replaceCombatant(
    encounter,
    {
      ...combatant,
      position: { ...position },
      participation: "deployed",
    },
  );
}

export function returnCombatantToReserve(
  encounter: Encounter,
  combatantId: string,
): Encounter {
  requirePreparation(encounter);

  const combatant = encounter.combatants.find(
    (item) => item.id === combatantId,
  );

  if (!combatant) {
    throw new Error("Unknown combatant.");
  }

  if (combatant.participation === "removed") {
    throw new Error(
      "Removed combatants cannot enter reserve.",
    );
  }

  if (combatant.participation === "reserve") {
    return encounter;
  }

  return replaceCombatant(
    encounter,
    {
      ...combatant,
      position: null,
      participation: "reserve",
    },
  );
}
