
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  StatBlock,
  WeaponDefinition,
  ArmorDefinition,
} from "../../../src/domain/models";

import {
  createMetadata,
  createStatState,
  createHealthState,
  createEmptyInventory,
  createWeaponInstance,
  createArmorInstance,
  createCombatantTemplate,
  createCombatantInstance,
  createBattlefield,
  createEncounter,
  createInitialCombatState,
  createEncounterSnapshot,
  createEncounterHistory,
  createCombatLogState,
} from "../../../src/domain/factories";

import type {
  FactoryContext,
} from "../../../src/domain/factories";

function createTestContext(): FactoryContext {
  let sequence = 0;

  return {
    generateId: () => `test-${++sequence}`,
    now: () => "2045-01-01T00:00:00.000Z",
  };
}

const TEST_STATS: StatBlock = {
  INT: 5,
  REF: 5,
  DEX: 5,
  TECH: 5,
  COOL: 5,
  WILL: 5,
  LUCK: 5,
  MOVE: 5,
  BODY: 5,
  EMP: 5,
};

const TEST_WEAPON: WeaponDefinition = {
  id: "test-weapon",
  name: "Test Weapon",
  category: "weapon",

  source: {
    origin: "custom",
    packId: "test",
  },

  tags: [],

  weaponCategory: "ranged",
  weaponTypeId: "test-pistol",

  defaultQuality: "standard",

  handsRequired: 1,
  concealable: true,
  exotic: false,

  ammunitionFeed: {
    type: "magazine",
    capacity: 8,
    compatibleAmmoTypeIds: ["test-ammo"],
  },

  attackProfiles: [],

  attachmentSlots: 0,
};

const TEST_ARMOR: ArmorDefinition = {
  id: "test-armor",
  name: "Test Armor",
  category: "armor",

  source: {
    origin: "custom",
    packId: "test",
  },

  tags: [],

  stoppingPower: 11,
  armorPenalty: 0,

  supportedLocations: ["body"],

  sourceType: "worn",
};

function makeTemplate(
  context: FactoryContext,
) {
  return createCombatantTemplate(
    {
      identity: {
        name: "Test Guard",
      },

      stats: TEST_STATS,
      maximumHP: 35,
    },
    context,
  );
}

function makeEncounter(
  context: FactoryContext,
) {
  return createEncounter(
    {
      name: "Test Encounter",

      defaultTerrainDefinitionId:
        "test-floor",
    },
    context,
  );
}

describe("Identity and character state", () => {
  it("creates deterministic metadata", () => {
    const metadata = createMetadata(
      createTestContext(),
    );

    expect(metadata.createdAt).toBe(
      "2045-01-01T00:00:00.000Z",
    );

    expect(metadata.updatedAt).toBe(
      metadata.createdAt,
    );

    expect(metadata.schemaVersion).toBe(1);
  });

  it("copies the supplied STAT block", () => {
    const state = createStatState(TEST_STATS);

    state.base.REF = 8;

    expect(TEST_STATS.REF).toBe(5);
  });

  it("initializes a healthy combatant", () => {
    const health = createHealthState(35);

    expect(health.hitPoints.current).toBe(35);
    expect(health.hitPoints.maximum).toBe(35);

    expect(health.lifeState).toBe("alive");
    expect(health.consciousness).toBe("conscious");

    expect(
      health.deathSave.accumulatedPenalty,
    ).toBe(0);
  });

  it("rejects invalid maximum HP", () => {
    expect(
      () => createHealthState(0),
    ).toThrow(RangeError);

    expect(
      () => createHealthState(12.5),
    ).toThrow(RangeError);
  });

  it("creates independent inventories", () => {
    const first = createEmptyInventory();
    const second = createEmptyInventory();

    first.weapons.push(
      createWeaponInstance(
        TEST_WEAPON,
        createTestContext(),
      ),
    );

    expect(second.weapons).toHaveLength(0);
  });
});

describe("Equipment factories", () => {
  it("creates an unloaded functional weapon", () => {
    const weapon = createWeaponInstance(
      TEST_WEAPON,
      createTestContext(),
    );

    expect(weapon.loadedAmmo).toHaveLength(0);

    expect(weapon.condition).toBe("functional");

    expect(weapon.definitionId).toBe(
      TEST_WEAPON.id,
    );
  });

  it("initializes armor at full stopping power", () => {
    const armor = createArmorInstance(
      TEST_ARMOR,
      "body",
      createTestContext(),
    );

    expect(armor.currentSP).toBe(11);
    expect(armor.maximumSP).toBe(11);
    expect(armor.equipped).toBe(false);
  });

  it("rejects unsupported armor locations", () => {
    expect(
      () => createArmorInstance(
        TEST_ARMOR,
        "head",
        createTestContext(),
      ),
    ).toThrow();
  });
});

describe("Combatant factories", () => {
  it("creates a reusable combatant template", () => {
    const template = makeTemplate(
      createTestContext(),
    );

    expect(template.identity.name).toBe(
      "Test Guard",
    );

    expect(template.creationMode).toBe("quick");

    expect(template.health.hitPoints.current)
      .toBe(35);
  });

  it("deploys combatants with independent health", () => {
    const context = createTestContext();
    const template = makeTemplate(context);

    const first = createCombatantInstance(
      template,
      { encounterId: "encounter-1" },
      context,
    );

    const second = createCombatantInstance(
      template,
      { encounterId: "encounter-1" },
      context,
    );

    first.health.hitPoints.current = 10;

    expect(second.health.hitPoints.current)
      .toBe(35);

    expect(template.health.hitPoints.current)
      .toBe(35);

    expect(first.id).not.toBe(second.id);
  });

  it("regenerates equipment instance IDs", () => {
    const context = createTestContext();
    const template = makeTemplate(context);

    const weapon = createWeaponInstance(
      TEST_WEAPON,
      context,
    );

    template.inventory.weapons.push(weapon);

    const instance = createCombatantInstance(
      template,
      { encounterId: "encounter-1" },
      context,
    );

    const deployedWeapon =
      instance.inventory.weapons[0];

    expect(deployedWeapon?.id).not.toBe(
      weapon.id,
    );

    expect(deployedWeapon?.definitionId).toBe(
      weapon.definitionId,
    );
  });

  it("remaps loadout equipment references", () => {
    const context = createTestContext();
    const template = makeTemplate(context);

    const weapon = createWeaponInstance(
      TEST_WEAPON,
      context,
    );

    template.inventory.weapons.push(weapon);

    template.loadout.activeWeaponId = weapon.id;

    template.loadout.hands.push({
      hand: "right",
      equipmentInstanceId: weapon.id,
    });

    const instance = createCombatantInstance(
      template,
      { encounterId: "encounter-1" },
      context,
    );

    const deployedId =
      instance.inventory.weapons[0]?.id;

    expect(instance.loadout.activeWeaponId)
      .toBe(deployedId);

    expect(
      instance.loadout.hands[0]?.equipmentInstanceId,
    ).toBe(deployedId);
  });

  it("deploys positioned combatants manually", () => {
    const context = createTestContext();

    const instance = createCombatantInstance(
      makeTemplate(context),
      {
        encounterId: "encounter-1",
        position: { x: 2, y: 3 },
      },
      context,
    );

    expect(instance.participation).toBe("deployed");
    expect(instance.controlMode).toBe("manual");
    expect(instance.posture).toBe("standing");

    expect(instance.position).toEqual({
      x: 2,
      y: 3,
    });
  });
});

describe("Battlefield factories", () => {
  it("creates the default battlefield grid", () => {
    const battlefield = createBattlefield(
      {
        encounterId: "encounter-1",
        name: "Test Map",
        defaultTerrainDefinitionId: "test-floor",
      },
      createTestContext(),
    );

    expect(battlefield.grid.dimensions).toEqual({
      columns: 30,
      rows: 20,
    });

    expect(battlefield.grid.cellSize).toBe(2);

    expect(battlefield.grid.movementMode)
      .toBe("eight-directional");
  });

  it("rejects invalid battlefield dimensions", () => {
    expect(
      () => createBattlefield(
        {
          encounterId: "encounter-1",
          name: "Invalid Map",

          dimensions: {
            columns: 0,
            rows: 20,
          },

          defaultTerrainDefinitionId: "test-floor",
        },
        createTestContext(),
      ),
    ).toThrow(RangeError);
  });
});

describe("Encounter and history factories", () => {
  it("initializes pre-combat state", () => {
    const combat = createInitialCombatState();

    expect(combat.clock.roundNumber).toBe(0);

    expect(combat.initiative.status)
      .toBe("uninitialized");

    expect(combat.currentTurn).toBeNull();

    expect(combat.heldActions).toHaveLength(0);
  });

  it("creates an encounter with linked battlefield", () => {
    const encounter = makeEncounter(
      createTestContext(),
    );

    expect(encounter.status).toBe("preparation");

    expect(encounter.battlefield.encounterId)
      .toBe(encounter.id);

    expect(encounter.combatants).toHaveLength(0);
  });

  it("isolates snapshots from live encounter state", () => {
    const context = createTestContext();

    const encounter = makeEncounter(context);

    const snapshot = createEncounterSnapshot(
      encounter,
      0,
      context,
    );

    encounter.name = "Modified Encounter";

    encounter.battlefield.grid.dimensions.columns = 50;

    expect(snapshot.state.name)
      .toBe("Test Encounter");

    expect(
      snapshot.state.battlefield.grid.dimensions.columns,
    ).toBe(30);
  });

  it("initializes empty encounter history", () => {
    const context = createTestContext();

    const snapshot = createEncounterSnapshot(
      makeEncounter(context),
      0,
      context,
    );

    const history = createEncounterHistory(snapshot);

    expect(history.initialSnapshotId)
      .toBe(snapshot.id);

    expect(history.currentSnapshotId)
      .toBe(snapshot.id);

    expect(history.transactions).toHaveLength(0);
    expect(history.cursor).toBe(0);
  });

  it("initializes an empty combat log", () => {
    const encounter = makeEncounter(
      createTestContext(),
    );

    const log = createCombatLogState(encounter);

    expect(log.encounterId).toBe(encounter.id);
    expect(log.entries).toHaveLength(0);
  });
});
