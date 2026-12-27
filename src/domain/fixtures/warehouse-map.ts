
import type {
  BattlefieldInstance,
  FactionState,
  GridPosition,
} from "../models";

import {
  createBattlefieldObject,
} from "../factories";

import type {
  FactoryContext,
} from "../factories";

import {
  WAREHOUSE_LOADING_AREA,
  WAREHOUSE_WALL,
  WAREHOUSE_CRATE,
  WAREHOUSE_CONCRETE_COVER,
  WAREHOUSE_WOOD_COVER,
} from "./warehouse-content";

// ----------------------------------------
// FACTIONS
// ----------------------------------------

export const WAREHOUSE_EDGERUNNERS_ID =
  "fixture-faction-edgerunners";

export const WAREHOUSE_SECURITY_ID =
  "fixture-faction-security";

export function createWarehouseFactions():
  FactionState {
  return {
    factions: [
      {
        id: WAREHOUSE_EDGERUNNERS_ID,
        name: "Edgerunners",
        color: "#0891b2",
      },

      {
        id: WAREHOUSE_SECURITY_ID,
        name: "Warehouse Security",
        color: "#dc2626",
      },
    ],

    relationships: [
      {
        fromFactionId:
          WAREHOUSE_EDGERUNNERS_ID,

        toFactionId:
          WAREHOUSE_SECURITY_ID,

        disposition: "hostile",
      },

      {
        fromFactionId:
          WAREHOUSE_SECURITY_ID,

        toFactionId:
          WAREHOUSE_EDGERUNNERS_ID,

        disposition: "hostile",
      },
    ],
  };
}

// ----------------------------------------
// MAP COORDINATES
// ----------------------------------------

const WALL_POSITIONS: GridPosition[] = [
  { x: 5, y: 0 },
  { x: 5, y: 1 },
  { x: 5, y: 2 },
  { x: 5, y: 3 },

  { x: 6, y: 3 },
  { x: 7, y: 3 },

  { x: 10, y: 8 },
  { x: 10, y: 9 },
  { x: 10, y: 10 },
  { x: 10, y: 11 },
];

const CRATE_POSITIONS: GridPosition[] = [
  { x: 6, y: 5 },
  { x: 7, y: 5 },
  { x: 6, y: 6 },
  { x: 7, y: 6 },

  { x: 12, y: 1 },
  { x: 13, y: 1 },
];

const LOADING_AREA_POSITIONS: GridPosition[] = [
  { x: 1, y: 1 },
  { x: 2, y: 1 },
  { x: 3, y: 1 },

  { x: 1, y: 2 },
  { x: 2, y: 2 },
  { x: 3, y: 2 },
];

// ----------------------------------------
// BATTLEFIELD POPULATION
// ----------------------------------------

export function populateWarehouseMap(
  battlefield: BattlefieldInstance,
  context: FactoryContext,
): void {
  battlefield.terrain.tiles =
    LOADING_AREA_POSITIONS.map(
      (position) => ({
        position: { ...position },

        terrainDefinitionId:
          WAREHOUSE_LOADING_AREA.id,

        elevation: 0,
      }),
    );

  const walls = WALL_POSITIONS.map(
    (position, index) =>
      createBattlefieldObject(
        {
          definition: WAREHOUSE_WALL,

          anchor: position,

          placements: [
            {
              type: "cell",
              position,
            },
          ],

          coverDefinition:
            WAREHOUSE_CONCRETE_COVER,

          label: `Wall ${index + 1}`,
        },
        context,
      ),
  );

  const crates = CRATE_POSITIONS.map(
    (position, index) =>
      createBattlefieldObject(
        {
          definition: WAREHOUSE_CRATE,

          anchor: position,

          placements: [
            {
              type: "cell",
              position,
            },
          ],

          coverDefinition:
            WAREHOUSE_WOOD_COVER,

          label: `Crate ${index + 1}`,
        },
        context,
      ),
  );

  battlefield.objectLayer.objects = [
    ...walls,
    ...crates,
  ];
}
