
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  FactoryContext,
} from "../../../src/domain/factories";

import {
  createCoverSection,
  createBattlefieldObject,
} from "../../../src/domain/factories";

import {
  createWarehouseFixture,
  WAREHOUSE_CONTENT,
  WAREHOUSE_PISTOL,
  WAREHOUSE_AMMUNITION,
  WAREHOUSE_CONCRETE_COVER,
  WAREHOUSE_WOOD_COVER,
  WAREHOUSE_WALL,
  WAREHOUSE_CRATE,
  WAREHOUSE_EDGERUNNERS_ID,
  WAREHOUSE_SECURITY_ID,
} from "../../../src/domain/fixtures";

import {
  serializeEncounter,
  inspectEncounterExport,
} from "../../../src/domain/serialization";

function createTestContext(): FactoryContext {
  let sequence = 0;

  return {
    generateId: () => `content-${++sequence}`,

    now: () => "2045-01-01T00:00:00.000Z",
  };
}

function makeFixture() {
  return createWarehouseFixture(
    createTestContext(),
  );
}

describe("Warehouse factions", () => {
  it("creates two factions", () => {
    const { encounter } = makeFixture();

    expect(
      encounter.factions.factions,
    ).toHaveLength(2);
  });

  it("assigns two combatants to each faction", () => {
    const { encounter } = makeFixture();

    const edgerunners =
      encounter.combatants.filter(
        (combatant) =>
          combatant.factionId ===
          WAREHOUSE_EDGERUNNERS_ID,
      );

    const security =
      encounter.combatants.filter(
        (combatant) =>
          combatant.factionId ===
          WAREHOUSE_SECURITY_ID,
      );

    expect(edgerunners).toHaveLength(2);
    expect(security).toHaveLength(2);
  });

  it("establishes mutual hostility", () => {
    const { encounter } = makeFixture();

    expect(
      encounter.factions.relationships,
    ).toEqual(
      expect.arrayContaining([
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
      ]),
    );
  });
});

describe("Warehouse terrain", () => {
  it("resolves the default terrain definition", () => {
    const { encounter } = makeFixture();

    const definition =
      WAREHOUSE_CONTENT.terrain.find(
        (terrain) =>
          terrain.id ===
          encounter.battlefield.terrain
            .defaultTerrainDefinitionId,
      );

    expect(definition).toBeDefined();
  });

  it("creates six sparse terrain overrides", () => {
    const { encounter } = makeFixture();

    expect(
      encounter.battlefield.terrain.tiles,
    ).toHaveLength(6);
  });

  it("resolves every terrain override", () => {
    const { encounter } = makeFixture();

    const terrainIds = new Set(
      WAREHOUSE_CONTENT.terrain.map(
        (terrain) => terrain.id,
      ),
    );

    for (
      const tile of
      encounter.battlefield.terrain.tiles
    ) {
      expect(
        terrainIds.has(
          tile.terrainDefinitionId,
        ),
      ).toBe(true);
    }
  });
});

describe("Warehouse battlefield objects", () => {
  it("creates ten walls and six crates", () => {
    const { encounter } = makeFixture();

    const objects =
      encounter.battlefield.objectLayer.objects;

    expect(objects).toHaveLength(16);

    expect(
      objects.filter(
        (object) =>
          object.definitionId ===
          WAREHOUSE_WALL.id,
      ),
    ).toHaveLength(10);

    expect(
      objects.filter(
        (object) =>
          object.definitionId ===
          WAREHOUSE_CRATE.id,
      ),
    ).toHaveLength(6);
  });

  it("initializes correct cover HP", () => {
    const { encounter } = makeFixture();

    for (
      const object of
      encounter.battlefield.objectLayer.objects
    ) {
      const expectedHP =
        object.definitionId === WAREHOUSE_WALL.id
          ? 25
          : 5;

      expect(object.sections).toHaveLength(1);

      expect(
        object.sections[0]?.cover?.hitPoints,
      ).toEqual({
        maximum: expectedHP,
        current: expectedHP,
      });
    }
  });

  it("keeps cover HP independent", () => {
    const { encounter } = makeFixture();

    const objects =
      encounter.battlefield.objectLayer.objects;

    const first = objects[0]!.sections[0]!.cover!;
    const second = objects[1]!.sections[0]!.cover!;

    first.hitPoints.current = 10;

    expect(second.hitPoints.current).toBe(25);

    expect(
      WAREHOUSE_CONCRETE_COVER.maximumHP,
    ).toBe(25);
  });

  it("assigns unique object and section IDs", () => {
    const { encounter } = makeFixture();

    const ids =
      encounter.battlefield.objectLayer.objects
        .flatMap((object) => [
          object.id,

          ...object.sections.flatMap(
            (section) => [
              section.id,

              ...(section.cover
                ? [section.cover.id]
                : []),
            ],
          ),
        ]);

    expect(ids).toHaveLength(48);
    expect(new Set(ids).size).toBe(48);
  });

  it("places objects inside battlefield bounds", () => {
    const { encounter } = makeFixture();

    const { columns, rows } =
      encounter.battlefield.grid.dimensions;

    for (
      const object of
      encounter.battlefield.objectLayer.objects
    ) {
      for (const section of object.sections) {
        expect(section.placement.type)
          .toBe("cell");

        if (section.placement.type === "cell") {
          const { x, y } =
            section.placement.position;

          expect(x).toBeGreaterThanOrEqual(0);
          expect(y).toBeGreaterThanOrEqual(0);

          expect(x).toBeLessThan(columns);
          expect(y).toBeLessThan(rows);
        }
      }
    }
  });

  it("does not place combatants inside objects", () => {
    const { encounter } = makeFixture();

    const occupiedCells = new Set(
      encounter.battlefield.objectLayer.objects
        .flatMap((object) =>
          object.sections.flatMap((section) =>
            section.placement.type === "cell"
              ? [
                  `${section.placement.position.x},${section.placement.position.y}`,
                ]
              : [],
          ),
        ),
    );

    for (const combatant of encounter.combatants) {
      const position = combatant.position!;

      expect(
        occupiedCells.has(
          `${position.x},${position.y}`,
        ),
      ).toBe(false);
    }
  });
});

describe("Battlefield object factories", () => {
  it("rejects negative cover HP", () => {
    expect(
      () => createCoverSection(
        {
          ...WAREHOUSE_WOOD_COVER,
          maximumHP: -1,
        },
        createTestContext(),
      ),
    ).toThrow(RangeError);
  });

  it("rejects mismatched cover definitions", () => {
    expect(
      () => createBattlefieldObject(
        {
          definition: WAREHOUSE_WALL,

          anchor: { x: 0, y: 0 },

          placements: [
            {
              type: "cell",
              position: { x: 0, y: 0 },
            },
          ],

          coverDefinition:
            WAREHOUSE_WOOD_COVER,
        },
        createTestContext(),
      ),
    ).toThrow("cover definition mismatch");
  });

  it("rejects objects without sections", () => {
    expect(
      () => createBattlefieldObject(
        {
          definition: WAREHOUSE_WALL,

          anchor: { x: 0, y: 0 },

          placements: [],

          coverDefinition:
            WAREHOUSE_CONCRETE_COVER,
        },
        createTestContext(),
      ),
    ).toThrow("at least one section");
  });
});

describe("Warehouse ammunition", () => {
  it("loads eight rounds into every pistol", () => {
    const { encounter } = makeFixture();

    for (const combatant of encounter.combatants) {
      const weapon =
        combatant.inventory.weapons[0]!;

      expect(weapon.loadedAmmo).toEqual([
        {
          ammunitionDefinitionId:
            WAREHOUSE_AMMUNITION.id,

          quantity: 8,
        },
      ]);
    }
  });

  it("provides sixteen reserve rounds per combatant", () => {
    const { encounter } = makeFixture();

    for (const combatant of encounter.combatants) {
      expect(
        combatant.inventory.ammunition[0]
          ?.quantity,
      ).toBe(16);
    }
  });

  it("uses compatible ammunition", () => {
    const feed =
      WAREHOUSE_PISTOL.ammunitionFeed;

    expect(feed.type).toBe("magazine");

    if (feed.type !== "magazine") {
      throw new Error("Expected magazine feed.");
    }

    expect(
      feed.compatibleAmmoTypeIds,
    ).toContain(
      WAREHOUSE_AMMUNITION.ammunitionTypeId,
    );

    expect(feed.capacity).toBe(8);
  });

  it("keeps ammunition state independent", () => {
    const { encounter } = makeFixture();

    const first = encounter.combatants[0]!;
    const second = encounter.combatants[1]!;

    first.inventory.weapons[0]!
      .loadedAmmo[0]!.quantity = 6;

    first.inventory.ammunition[0]!
      .quantity = 10;

    expect(
      second.inventory.weapons[0]
        ?.loadedAmmo[0]?.quantity,
    ).toBe(8);

    expect(
      second.inventory.ammunition[0]
        ?.quantity,
    ).toBe(16);
  });

  it("assigns unique equipment IDs including ammo", () => {
    const { encounter } = makeFixture();

    const ids = encounter.combatants.flatMap(
      (combatant) => [
        ...combatant.inventory.weapons,
        ...combatant.inventory.armor,
        ...combatant.inventory.ammunition,
      ].map((item) => item.id),
    );

    expect(ids).toHaveLength(12);
    expect(new Set(ids).size).toBe(12);
  });
});

describe("Completed Warehouse serialization", () => {
  it("preserves populated battlefield and factions", () => {
    const { encounter } = makeFixture();

    const exportedAt =
      "2045-01-01T00:00:00.000Z";

    const document = inspectEncounterExport(
      serializeEncounter(
        encounter,
        exportedAt,
      ),
    );

    expect(document).toMatchObject({
      encounter,
      exportedAt,
    });
  });

  it("isolates cover and ammunition in snapshots", () => {
    const {
      encounter,
      initialSnapshot,
    } = makeFixture();

    encounter.battlefield.objectLayer
      .objects[0]!.sections[0]!
      .cover!.hitPoints.current = 0;

    encounter.combatants[0]!
      .inventory.weapons[0]!
      .loadedAmmo[0]!.quantity = 0;

    expect(
      initialSnapshot.state.battlefield
        .objectLayer.objects[0]!
        .sections[0]!.cover!
        .hitPoints.current,
    ).toBe(25);

    expect(
      initialSnapshot.state.combatants[0]!
        .inventory.weapons[0]!
        .loadedAmmo[0]!.quantity,
    ).toBe(8);
  });
});
