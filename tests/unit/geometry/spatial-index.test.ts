
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  Encounter,
  BattlefieldObjectDefinition,
  TerrainDefinition,
} from "../../../src/domain/models";

import {
  createBattlefieldObject,
} from "../../../src/domain/factories";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  WAREHOUSE_WALL,
  WAREHOUSE_CRATE,
} from "../../../src/domain/fixtures/warehouse-content";

import {
  createBlankEncounter,
} from "../../../src/features/editor/battlefield-editor";

import {
  placeObjectAtCell,
} from "../../../src/features/editor/object-editor";

import {
  createNonBlocking,
  mergeBlocking,
  hasBlocking,
  gridEdgeKey,
  createSpatialIndex,
  getSpatialCell,
  getSpatialEdge,
  isCellBlocked,
  isEdgeBlocked,
  isCellOccupied,
  getCellObstructions,
  getEdgeObstructions,
} from "../../../src/domain/geometry";

const catalog = WAREHOUSE_CONTENT;

const position = { x: 2, y: 3 };

const neighbor = { x: 3, y: 3 };

const fullBlocking = {
  blocksMovement: true,
  blocksVision: true,
  blocksAttacks: true,
};

function createContext(): Encounter {
  return createBlankEncounter({
    name: "Spatial Test",
    columns: 10,
    rows: 10,
  });
}

function createWallContext(): Encounter {
  return placeObjectAtCell(
    createContext(),
    position,
    WAREHOUSE_WALL.id,
    catalog,
  );
}

function createTestDefinition(
  overrides: Partial<BattlefieldObjectDefinition> = {},
): BattlefieldObjectDefinition {
  const definition: BattlefieldObjectDefinition = {
    ...WAREHOUSE_WALL,

    id: "test-spatial-object",

    name: "Test Spatial Object",

    destructible: false,

    ...overrides,
  };

  delete definition.defaultCoverDefinitionId;

  return definition;
}

function createEdgeContext(
  definition = createTestDefinition(),
) {
  const encounter = createContext();

  const object = createBattlefieldObject({
    definition,

    anchor: position,

    placements: [
      {
        type: "edge",

        edge: {
          from: position,
          to: neighbor,
        },
      },
    ],
  });

  encounter.battlefield
    .objectLayer.objects.push(object);

  const extendedCatalog = {
    ...catalog,

    battlefieldObjects: [
      ...catalog.battlefieldObjects,
      definition,
    ],
  };

  return {
    encounter,
    object,
    catalog: extendedCatalog,
  };
}

// ==================================================
// Blocking properties
// ==================================================

describe("Spatial blocking properties", () => {
  it("creates non-blocking properties", () => {
    expect(createNonBlocking()).toEqual({
      blocksMovement: false,
      blocksVision: false,
      blocksAttacks: false,
    });
  });

  it("creates independent blocking objects", () => {
    const first = createNonBlocking();

    first.blocksMovement = true;

    expect(
      createNonBlocking().blocksMovement,
    ).toBe(false);
  });

  it("merges independent blocking channels", () => {
    expect(
      mergeBlocking(
        {
          blocksMovement: true,
          blocksVision: false,
          blocksAttacks: false,
        },
        {
          blocksMovement: false,
          blocksVision: true,
          blocksAttacks: false,
        },
      ),
    ).toEqual({
      blocksMovement: true,
      blocksVision: true,
      blocksAttacks: false,
    });
  });

  it("does not remove existing obstruction", () => {
    expect(
      mergeBlocking(
        fullBlocking,
        createNonBlocking(),
      ),
    ).toEqual(fullBlocking);
  });

  it("recognizes blocking properties", () => {
    expect(
      hasBlocking(fullBlocking),
    ).toBe(true);
  });

  it("recognizes non-blocking properties", () => {
    expect(
      hasBlocking(createNonBlocking()),
    ).toBe(false);
  });
});

// ==================================================
// Edge keys
// ==================================================

describe("Spatial edge identity", () => {
  it("creates direction-independent edge keys", () => {
    expect(
      gridEdgeKey({
        from: position,
        to: neighbor,
      }),
    ).toBe(
      gridEdgeKey({
        from: neighbor,
        to: position,
      }),
    );
  });

  it("distinguishes different edges", () => {
    expect(
      gridEdgeKey({
        from: position,
        to: neighbor,
      }),
    ).not.toBe(
      gridEdgeKey({
        from: position,
        to: { x: 2, y: 4 },
      }),
    );
  });

  it("rejects diagonal edges", () => {
    expect(() =>
      gridEdgeKey({
        from: position,
        to: { x: 3, y: 4 },
      }),
    ).toThrow(RangeError);
  });

  it("rejects non-adjacent edges", () => {
    expect(() =>
      gridEdgeKey({
        from: position,
        to: { x: 5, y: 3 },
      }),
    ).toThrow(RangeError);
  });

  it("rejects identical edge endpoints", () => {
    expect(() =>
      gridEdgeKey({
        from: position,
        to: position,
      }),
    ).toThrow(RangeError);
  });
});

// ==================================================
// Terrain
// ==================================================

describe("Spatial terrain indexing", () => {
  it("indexes every battlefield square", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(index.cells.size).toBe(100);
  });

  it("resolves default terrain", () => {
    const encounter = createContext();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      getSpatialCell(index, position)
        ?.terrainDefinitionId,
    ).toBe(
      encounter.battlefield.terrain
        .defaultTerrainDefinitionId,
    );
  });

  it("keeps ordinary floor traversable", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        position,
        "blocksMovement",
      ),
    ).toBe(false);
  });

  it("applies terrain blocking overrides", () => {
    const encounter = createContext();

    encounter.battlefield.terrain.tiles.push({
      position,

      terrainDefinitionId:
        encounter.battlefield.terrain
          .defaultTerrainDefinitionId,

      elevation: 0,

      blockingOverride: {
        blocksVision: true,
      },
    });

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        position,
        "blocksVision",
      ),
    ).toBe(true);

    expect(
      isCellBlocked(
        index,
        position,
        "blocksMovement",
      ),
    ).toBe(false);

    expect(
      isCellBlocked(
        index,
        position,
        "blocksAttacks",
      ),
    ).toBe(false);
  });

  it("preserves movement cost overrides", () => {
    const encounter = createContext();

    encounter.battlefield.terrain.tiles.push({
      position,

      terrainDefinitionId:
        encounter.battlefield.terrain
          .defaultTerrainDefinitionId,

      elevation: 0,

      movementCostOverride: 2,
    });

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      getSpatialCell(index, position)
        ?.movementCost,
    ).toBe(2);
  });

  it("preserves elevation metadata", () => {
    const encounter = createContext();

    encounter.battlefield.terrain.tiles.push({
      position,

      terrainDefinitionId:
        encounter.battlefield.terrain
          .defaultTerrainDefinitionId,

      elevation: 3,
    });

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      getSpatialCell(index, position)
        ?.elevation,
    ).toBe(3);
  });

  it("blocks impassable terrain", () => {
    const encounter = createContext();

    const definition: TerrainDefinition = {
      ...catalog.terrain[0],

      id: "test-impassable-terrain",

      blocking: createNonBlocking(),

      movement: {
        type: "impassable",

        movementCostMultiplier: 1,
      },
    };

    encounter.battlefield.terrain.tiles.push({
      position,

      terrainDefinitionId: definition.id,

      elevation: 0,
    });

    const index = createSpatialIndex(
      encounter,
      {
        ...catalog,

        terrain: [
          ...catalog.terrain,
          definition,
        ],
      },
    );

    expect(
      isCellBlocked(
        index,
        position,
        "blocksMovement",
      ),
    ).toBe(true);
  });

  it("rejects unknown terrain definitions", () => {
    const encounter = createContext();

    encounter.battlefield.terrain
      .defaultTerrainDefinitionId =
        "unknown-terrain";

    expect(() =>
      createSpatialIndex(
        encounter,
        catalog,
      ),
    ).toThrow("Unknown terrain");
  });

  it("rejects invalid movement costs", () => {
    const encounter = createContext();

    encounter.battlefield.terrain.tiles.push({
      position,

      terrainDefinitionId:
        encounter.battlefield.terrain
          .defaultTerrainDefinitionId,

      elevation: 0,

      movementCostOverride: -1,
    });

    expect(() =>
      createSpatialIndex(
        encounter,
        catalog,
      ),
    ).toThrow(RangeError);
  });

  it("returns null outside the battlefield", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      getSpatialCell(index, {
        x: -1,
        y: 0,
      }),
    ).toBeNull();
  });

  it("treats outside cells as blocked", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        { x: 10, y: 0 },
        "blocksMovement",
      ),
    ).toBe(true);
  });
});

// ==================================================
// Cell-based objects
// ==================================================

describe("Cell object obstruction", () => {
  it("indexes concrete wall obstruction", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      getSpatialCell(index, position)
        ?.blocking,
    ).toEqual(fullBlocking);
  });

  it("indexes wooden crate obstruction", () => {
    const encounter = placeObjectAtCell(
      createContext(),
      position,
      WAREHOUSE_CRATE.id,
      catalog,
    );

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        position,
        "blocksAttacks",
      ),
    ).toBe(true);
  });

  it("preserves obstruction object identity", () => {
    const encounter = createWallContext();

    const object =
      encounter.battlefield
        .objectLayer.objects[0];

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    const obstruction =
      getCellObstructions(
        index,
        position,
        "blocksAttacks",
      )[0];

    expect(obstruction.objectId)
      .toBe(object.id);

    expect(obstruction.sectionId)
      .toBe(object.sections[0].id);
  });

  it("preserves cover HP information", () => {
    const encounter = createWallContext();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    const obstruction =
      getCellObstructions(
        index,
        position,
        "blocksAttacks",
      )[0];

    expect(obstruction.coverHP).toBe(25);
  });

  it("removes obstruction from destroyed cover", () => {
    const encounter = createWallContext();

    const section =
      encounter.battlefield
        .objectLayer.objects[0]
        .sections[0];

    section.cover!.hitPoints.current = 0;

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      getSpatialCell(index, position)
        ?.blocking,
    ).toEqual(createNonBlocking());
  });

  it("preserves obstruction for damaged cover", () => {
    const encounter = createWallContext();

    const section =
      encounter.battlefield
        .objectLayer.objects[0]
        .sections[0];

    section.cover!.hitPoints.current = 1;

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        position,
        "blocksAttacks",
      ),
    ).toBe(true);
  });

  it("applies section blocking overrides", () => {
    const encounter = createWallContext();

    const section =
      encounter.battlefield
        .objectLayer.objects[0]
        .sections[0];

    section.blockingOverride = {
      blocksVision: false,
    };

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        position,
        "blocksVision",
      ),
    ).toBe(false);

    expect(
      isCellBlocked(
        index,
        position,
        "blocksAttacks",
      ),
    ).toBe(true);
  });

  it("does not obstruct neighboring cells", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        neighbor,
        "blocksMovement",
      ),
    ).toBe(false);
  });

  it("rejects unknown object definitions", () => {
    const encounter = createWallContext();

    encounter.battlefield
      .objectLayer.objects[0]
      .definitionId = "unknown-object";

    expect(() =>
      createSpatialIndex(
        encounter,
        catalog,
      ),
    ).toThrow("Unknown battlefield object");
  });
});

// ==================================================
// Edge-based objects
// ==================================================

describe("Edge obstruction", () => {
  it("indexes edge-based objects", () => {
    const context = createEdgeContext();

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(index.edges.size).toBe(1);
  });

  it("blocks movement across a wall edge", () => {
    const context = createEdgeContext();

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksMovement",
      ),
    ).toBe(true);
  });

  it("blocks the edge in both directions", () => {
    const context = createEdgeContext();

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        neighbor,
        position,
        "blocksMovement",
      ),
    ).toBe(true);
  });

  it("does not block either adjacent cell", () => {
    const context = createEdgeContext();

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      isCellBlocked(
        index,
        position,
        "blocksMovement",
      ),
    ).toBe(false);

    expect(
      isCellBlocked(
        index,
        neighbor,
        "blocksMovement",
      ),
    ).toBe(false);
  });

  it("returns edge obstruction identity", () => {
    const context = createEdgeContext();

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      getEdgeObstructions(
        index,
        position,
        neighbor,
        "blocksAttacks",
      )[0].objectId,
    ).toBe(context.object.id);
  });

  it("returns null for an empty edge", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      getSpatialEdge(
        index,
        position,
        neighbor,
      ),
    ).toBeNull();
  });

  it("allows crossing an unobstructed edge", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksMovement",
      ),
    ).toBe(false);
  });

  it("rejects diagonal edge queries", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        position,
        { x: 3, y: 4 },
        "blocksMovement",
      ),
    ).toBe(true);
  });
});

// ==================================================
// Doors and independent channels
// ==================================================

describe("Doors and independent obstruction channels", () => {
  it("allows traversal through an open door", () => {
    const context = createEdgeContext(
      createTestDefinition({
        category: "door",
      }),
    );

    context.object.state.door = {
      position: "open",

      lockState: "unlocked",
    };

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksMovement",
      ),
    ).toBe(false);
  });

  it("blocks traversal through a closed door", () => {
    const context = createEdgeContext(
      createTestDefinition({
        category: "door",
      }),
    );

    context.object.state.door = {
      position: "closed",

      lockState: "unlocked",
    };

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksMovement",
      ),
    ).toBe(true);
  });

  it("supports transparent attack-blocking objects", () => {
    const context = createEdgeContext(
      createTestDefinition({
        category: "window",

        blocking: {
          blocksMovement: true,
          blocksVision: false,
          blocksAttacks: true,
        },
      }),
    );

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksVision",
      ),
    ).toBe(false);

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksAttacks",
      ),
    ).toBe(true);
  });

  it("supports vision-only obstruction", () => {
    const context = createEdgeContext(
      createTestDefinition({
        blocking: {
          blocksMovement: false,
          blocksVision: true,
          blocksAttacks: false,
        },
      }),
    );

    const index = createSpatialIndex(
      context.encounter,
      context.catalog,
    );

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksVision",
      ),
    ).toBe(true);

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksMovement",
      ),
    ).toBe(false);

    expect(
      isEdgeBlocked(
        index,
        position,
        neighbor,
        "blocksAttacks",
      ),
    ).toBe(false);
  });
});

// ==================================================
// Occupancy
// ==================================================

describe("Combatant occupancy", () => {
  it("indexes deployed combatants", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellOccupied(
        index,
        actor.position!,
      ),
    ).toBe(true);
  });

  it("can ignore the moving combatant", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellOccupied(
        index,
        actor.position!,
        actor.id,
      ),
    ).toBe(false);
  });

  it("does not index reserve combatants", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const previousPosition = actor.position!;

    const combatant =
      encounter.combatants.find(
        (item) => item.id === actor.id,
      )!;

    combatant.position = null;

    combatant.participation = "reserve";

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellOccupied(
        index,
        previousPosition,
      ),
    ).toBe(false);
  });

  it("keeps occupancy separate from attack obstruction", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellBlocked(
        index,
        actor.position!,
        "blocksAttacks",
      ),
    ).toBe(false);
  });
});

// ==================================================
// State isolation
// ==================================================

describe("Spatial index state isolation", () => {
  it("does not mutate the encounter", () => {
    const { encounter } =
      createCombatStateFixture();

    const before = structuredClone(encounter);

    createSpatialIndex(
      encounter,
      catalog,
    );

    expect(encounter).toEqual(before);
  });

  it("creates independent spatial snapshots", () => {
    const encounter = createWallContext();

    const first = createSpatialIndex(
      encounter,
      catalog,
    );

    encounter.battlefield
      .objectLayer.objects[0]
      .sections[0]
      .cover!.hitPoints.current = 0;

    const second = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      isCellBlocked(
        first,
        position,
        "blocksAttacks",
      ),
    ).toBe(true);

    expect(
      isCellBlocked(
        second,
        position,
        "blocksAttacks",
      ),
    ).toBe(false);
  });
});
