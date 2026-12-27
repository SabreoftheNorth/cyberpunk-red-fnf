
import type {
  Encounter,
  CombatantInstance,
  CombatantClassification,
  GridPosition,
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
} from "./warehouse-content";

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

  armor.equipped = true;

  inventory.weapons.push(weapon);
  inventory.armor.push(armor);

  const template = createCombatantTemplate(
    {
      identity: { name },

      stats: { ...WAREHOUSE_STATS },

      maximumHP: 35,

      classification,

      inventory,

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

      narrative: {
        description:
          "Synthetic development encounter.",

        objectives: [
          "Test combatant deployment.",
          "Test equipment state isolation.",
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

  encounter.combatants.push(
    createWarehouseCombatant(
      encounter,
      "Vilde Østenstad",
      "player-character",
      { x: 1, y: 8 },
      context,
    ),

    createWarehouseCombatant(
      encounter,
      "Luna Zamora",
      "non-player-character",
      { x: 3, y: 10 },
      context,
    ),

    createWarehouseCombatant(
      encounter,
      "Guard A",
      "non-player-character",
      { x: 11, y: 4 },
      context,
    ),

    createWarehouseCombatant(
      encounter,
      "Guard B",
      "non-player-character",
      { x: 13, y: 6 },
      context,
    ),
  );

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
