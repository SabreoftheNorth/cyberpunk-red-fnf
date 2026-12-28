
import type {
  BattlefieldInstance,
  BattlefieldObjectDefinition,
  TerrainDefinition,
  CombatantInstance,
  CombatantId,
  GridPosition,
} from "../../domain/models";

import {
  getCombatantInitials,
  resolveFactionPresentation,
} from "../combatants/presentation";

import type {
  FactionPresentationMap,
} from "../combatants/presentation";

export interface BattlefieldCatalog {
  terrain: readonly TerrainDefinition[];
  battlefieldObjects: readonly BattlefieldObjectDefinition[];
}

export interface TerrainCellPresentation {
  position: GridPosition;
  name: string;
  color: string;
}

export interface ObjectCellPresentation {
  id: string;
  position: GridPosition;
  name: string;
  category: string;
  color: string;
  currentHP: number | null;
  maximumHP: number | null;
  destroyed: boolean;
}

export interface TokenPresentation {
  id: CombatantId;
  position: GridPosition;
  name: string;
  initials: string;
  color: string;
  selected: boolean;
  active: boolean;
  dead: boolean;
  prone: boolean;
  currentHP: number;
  maximumHP: number;
}

const TOKEN_COLORS = {
  friendly: "#39c6d6",
  hostile: "#e56b65",
  neutral: "#8295a5",
} as const;

export function getTerrainCells(
  battlefield: BattlefieldInstance,
  catalog: BattlefieldCatalog,
): TerrainCellPresentation[] {
  const definitions = new Map(
    catalog.terrain.map((item) => [item.id, item]),
  );

  const overrides = new Map(
    battlefield.terrain.tiles.map((tile) => [
      `${tile.position.x},${tile.position.y}`,
      tile.terrainDefinitionId,
    ]),
  );

  const cells: TerrainCellPresentation[] = [];

  const { columns, rows } =
    battlefield.grid.dimensions;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const definitionId =
        overrides.get(`${x},${y}`) ??
        battlefield.terrain.defaultTerrainDefinitionId;

      const definition = definitions.get(definitionId);

      cells.push({
        position: { x, y },
        name: definition?.name ?? definitionId,
        color: definition?.appearance.color ?? "#293b48",
      });
    }
  }

  return cells;
}

export function getObjectCells(
  battlefield: BattlefieldInstance,
  catalog: BattlefieldCatalog,
): ObjectCellPresentation[] {
  const definitions = new Map(
    catalog.battlefieldObjects.map((item) => [
      item.id,
      item,
    ]),
  );

  const cells: ObjectCellPresentation[] = [];

  for (const object of battlefield.objectLayer.objects) {
    const definition = definitions.get(
      object.definitionId,
    );

    for (const section of object.sections) {
      if (section.placement.type !== "cell") {
        continue;
      }

      const currentHP =
        section.cover?.hitPoints.current ?? null;

      const maximumHP =
        section.cover?.hitPoints.maximum ?? null;

      cells.push({
        id: section.id,
        position: { ...section.placement.position },

        name:
          object.label ??
          definition?.name ??
          object.definitionId,

        category: definition?.category ?? "custom",

        color:
          definition?.appearance.color ?? "#8295a5",

        currentHP,
        maximumHP,

        destroyed:
          currentHP !== null && currentHP <= 0,
      });
    }
  }

  return cells;
}

export function getCombatantTokens(
  combatants: readonly CombatantInstance[],
  factions: FactionPresentationMap,
  selectedCombatantId: CombatantId | null,
  activeCombatantId: CombatantId | null,
): TokenPresentation[] {
  const tokens: TokenPresentation[] = [];

  for (const combatant of combatants) {
    if (
      combatant.participation !== "deployed" ||
      combatant.position === null
    ) {
      continue;
    }

    const faction = resolveFactionPresentation(
      combatant.factionId,
      factions,
    );

    tokens.push({
      id: combatant.id,
      position: { ...combatant.position },
      name: combatant.identity.name,

      initials: getCombatantInitials(
        combatant.identity.name,
      ),

      color: TOKEN_COLORS[faction.tone],

      selected:
        combatant.id === selectedCombatantId,

      active:
        combatant.id === activeCombatantId,

      dead:
        combatant.health.lifeState === "dead",

      prone:
        combatant.posture === "prone",

      currentHP:
        combatant.health.hitPoints.current,

      maximumHP:
        combatant.health.hitPoints.maximum,
    });
  }

  return tokens;
}
