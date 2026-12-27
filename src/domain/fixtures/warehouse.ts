
import type {
  Encounter,
  CombatantInstance,
  CombatantClassification,
  GridPosition,
  FactionId,
  EncounterSnapshot,
  EncounterHistoryState,
  CombatLogState,
} from "../models";

import {
  createEncounter,
  createCombatantTemplate,
  createCombatantInstance,
  createWeaponInstance,
  createArmorInstance,
  createAmmunitionStack,
  createEmptyInventory,
  createEncounterSnapshot,
  createEncounterHistory,
  createCombatLogState,
  DEFAULT_FACTORY_CONTEXT,
} from "../factories";

import type {
  FactoryContext,
} from "../factories";

import {
  WAREHOUSE_STATS,
  WAREHOUSE_FLOOR_ID,
  WAREHOUSE_PISTOL,
  WAREHOUSE_ARMOR,
  WAREHOUSE_AMMUNITION,
} from "./warehouse-content";

import {
  WAREHOUSE_EDGERUNNERS_ID,
  WAREHOUSE_SECURITY_ID,
  createWarehouseFactions,
  populateWarehouseMap,
} from "./warehouse-map";

export interface WarehouseFixture {
  encounter: Encounter;

  initialSnapshot: EncounterSnapshot;

  history: EncounterHistoryState;

  log: CombatLogState;
}

function createWarehouseCombatant(
  encounter: Encounter,
  name: string,
  classification: CombatantClassification,
  factionId: FactionId,
  position: GridPosition,
  context: FactoryContext,
): CombatantInstance {
  const inventory = createEmptyInventory();

  const weapon = createWeaponInstance(
    WAREHOUSE_PISTOL,
    context,
  );

  const armor = createArmorInstance(
    WAREHOUSE_ARMOR,
    "body",
    context,
  );

  const reserveAmmo = createAmmunitionStack(
    WAREHOUSE_AMMUNITION,
    16,
    context,
  );

  // Initial fixture equipment state.
  // This is not a reload action.

  weapon.loadedAmmo = [
    {
      ammunitionDefinitionId:
        WAREHOUSE_AMMUNITION.id,

      quantity: 8,
    },
  ];

  armor.equipped = true;

  inventory.weapons.push(weapon);
  inventory.armor.push(armor);
  inventory.ammunition.push(reserveAmmo);

  const template = createCombatantTemplate(
    {
      identity: { name },

      stats: { ...WAREHOUSE_STATS },

      maximumHP: 35,

      classification,

      inventory,

      defaultFactionId: factionId,

      loadout: {
        hands: [
          {
            hand: "right",
            equipmentInstanceId: weapon.id,
          },
        ],

        activeWeaponId: weapon.id,
      },

      source: {
        origin: "custom",
        packId: "warehouse-fixture",
      },

      tags: ["fixture"],
    },
    context,
  );

  return createCombatantInstance(
    template,
    {
      encounterId: encounter.id,

      factionId,

      position,

      controlMode: "manual",
    },
    context,
  );
}

export function createWarehouseFixture(
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): WarehouseFixture {
  const encounter = createEncounter(
    {
      name: "The Warehouse Test",

      battlefieldName: "Training Warehouse",

      dimensions: {
        columns: 15,
        rows: 12,
      },

      defaultTerrainDefinitionId:
        WAREHOUSE_FLOOR_ID,

      factions: createWarehouseFactions(),

      narrative: {
        description:
          "Synthetic development encounter.",

        objectives: [
          "Test combatant deployment.",
          "Test faction relationships.",
          "Test terrain and cover state.",
          "Test ammunition ownership.",
          "Test encounter serialization.",
        ],
      },

      tags: [
        "fixture",
        "development",
        "warehouse",
      ],
    },
    context,
  );

  populateWarehouseMap(
    encounter.battlefield,
    context,
  );

  encounter.combatants.push(
    createWarehouseCombatant(
      encounter,
      "Vilde Østenstad",
      "player-character",
      WAREHOUSE_EDGERUNNERS_ID,
      { x: 1, y: 8 },
      context,
    ),

    createWarehouseCombatant(
      encounter,
      "Luna Zamora",
      "non-player-character",
      WAREHOUSE_EDGERUNNERS_ID,
      { x: 3, y: 10 },
      context,
    ),

    createWarehouseCombatant(
      encounter,
      "Guard A",
      "non-player-character",
      WAREHOUSE_SECURITY_ID,
      { x: 11, y: 4 },
      context,
    ),

    createWarehouseCombatant(
      encounter,
      "Guard B",
      "non-player-character",
      WAREHOUSE_SECURITY_ID,
      { x: 13, y: 6 },
      context,
    ),
  );

  // Snapshot only after the entire encounter
  // has been populated.

  const initialSnapshot =
    createEncounterSnapshot(
      encounter,
      0,
      context,
    );

  return {
    encounter,

    initialSnapshot,

    history:
      createEncounterHistory(initialSnapshot),

    log:
      createCombatLogState(encounter),
  };
}
