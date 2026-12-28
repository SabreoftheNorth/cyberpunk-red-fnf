
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  WAREHOUSE_CONTENT,
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  WAREHOUSE_WALL,
} from "../../../src/domain/fixtures/warehouse-content";

import {
  createBlankEncounter,
} from "../../../src/features/editor/battlefield-editor";

import {
  placeObjectAtCell,
} from "../../../src/features/editor/object-editor";

import {
  createSpatialIndex,
  canTraverseStep,
  findMovementPath,
  isCellBlocked,
  getGridDistance,
} from "../../../src/domain/geometry";

const catalog = WAREHOUSE_CONTENT;

const origin = { x: 1, y: 1 };

function createContext() {
  return createBlankEncounter({
    name: "Pathfinding Test",
    columns: 10,
    rows: 10,
  });
}

function createWallContext() {
  return placeObjectAtCell(
    createContext(),
    { x: 2, y: 1 },
    WAREHOUSE_WALL.id,
    catalog,
  );
}

describe("Movement step validation", () => {
  it("allows cardinal movement", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 2, y: 1 },
      ),
    ).toBe(true);
  });

  it("allows diagonal movement", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 2, y: 2 },
      ),
    ).toBe(true);
  });

  it("rejects non-adjacent movement", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 4, y: 1 },
      ),
    ).toBe(false);
  });

  it("rejects movement outside the battlefield", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        { x: 0, y: 0 },
        { x: -1, y: 0 },
      ),
    ).toBe(false);
  });

  it("rejects movement into a wall", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 2, y: 1 },
      ),
    ).toBe(false);
  });

  it("prevents diagonal corner cutting by default", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 2, y: 2 },
      ),
    ).toBe(false);
  });

  it("supports relaxed corner restrictions", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 2, y: 2 },
        { preventCornerCutting: false },
      ),
    ).toBe(true);
  });

  it("respects four-directional movement mode", () => {
    const encounter = createContext();

    encounter.battlefield.grid.movementMode =
      "four-directional";

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 2, y: 2 },
      ),
    ).toBe(false);
  });

  it("rejects movement across blocked edges", () => {
    const encounter = createWallContext();

    encounter.battlefield
      .objectLayer.objects[0]
      .sections[0].placement = {
        type: "edge",
        edge: {
          from: origin,
          to: { x: 2, y: 1 },
        },
      };

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      canTraverseStep(
        index,
        origin,
        { x: 2, y: 1 },
      ),
    ).toBe(false);
  });
});

describe("Movement pathfinding", () => {
  it("finds a straight horizontal route", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    const result = findMovementPath(
      index,
      origin,
      { x: 6, y: 1 },
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    expect(result.steps).toBe(5);
    expect(result.path.movementCost).toBe(5);
  });

  it("counts diagonal movement as one square", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    const result = findMovementPath(
      index,
      origin,
      { x: 6, y: 6 },
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    expect(result.steps).toBe(5);
    expect(result.path.movementCost).toBe(5);
  });

  it("returns a zero-cost stationary route", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      findMovementPath(
        index,
        origin,
        origin,
      ),
    ).toEqual({
      found: true,
      path: {
        positions: [origin],
        movementCost: 0,
      },
      steps: 0,
    });
  });

  it("finds a route around a wall", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    const destination = { x: 3, y: 1 };

    const result = findMovementPath(
      index,
      origin,
      destination,
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    expect(result.steps).toBeGreaterThan(
      getGridDistance(origin, destination),
    );

    expect(
      result.path.positions.every(
        (position) =>
          !isCellBlocked(
            index,
            position,
            "blocksMovement",
          ),
      ),
    ).toBe(true);
  });

  it("returns correct route endpoints", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    const destination = { x: 5, y: 5 };

    const result = findMovementPath(
      index,
      origin,
      destination,
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    expect(result.path.positions[0])
      .toEqual(origin);

    expect(result.path.positions.at(-1))
      .toEqual(destination);
  });

  it("returns only traversable steps", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    const result = findMovementPath(
      index,
      origin,
      { x: 7, y: 7 },
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    const positions = result.path.positions;

    for (let i = 1; i < positions.length; i++) {
      expect(
        canTraverseStep(
          index,
          positions[i - 1],
          positions[i],
        ),
      ).toBe(true);
    }
  });

  it("rejects invalid endpoints", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      findMovementPath(
        index,
        origin,
        { x: 10, y: 10 },
      ),
    ).toEqual({
      found: false,
      reason: "invalid-endpoint",
    });
  });

  it("rejects blocked destinations", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      findMovementPath(
        index,
        origin,
        { x: 2, y: 1 },
      ),
    ).toEqual({
      found: false,
      reason: "blocked-destination",
    });
  });

  it("rejects blocked origins", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      findMovementPath(
        index,
        { x: 2, y: 1 },
        origin,
      ),
    ).toEqual({
      found: false,
      reason: "blocked-origin",
    });
  });

  it("reports an unreachable destination", () => {
    let encounter = createContext();

    for (let y = 0; y < 10; y++) {
      encounter = placeObjectAtCell(
        encounter,
        { x: 4, y },
        WAREHOUSE_WALL.id,
        catalog,
      );
    }

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      findMovementPath(
        index,
        origin,
        { x: 7, y: 1 },
      ),
    ).toEqual({
      found: false,
      reason: "no-path",
    });
  });

  it("respects a maximum movement cost", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      findMovementPath(
        index,
        origin,
        { x: 6, y: 1 },
        { maximumCost: 4 },
      ),
    ).toEqual({
      found: false,
      reason: "no-path",
    });
  });

  it("accepts an exact movement budget", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      findMovementPath(
        index,
        origin,
        { x: 6, y: 1 },
        { maximumCost: 5 },
      ).found,
    ).toBe(true);
  });

  it("rejects negative movement budgets", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(() =>
      findMovementPath(
        index,
        origin,
        { x: 6, y: 1 },
        { maximumCost: -1 },
      ),
    ).toThrow(RangeError);
  });

  it("prefers lower-cost terrain", () => {
    const encounter = createContext();

    encounter.battlefield.terrain.tiles.push({
      position: { x: 2, y: 1 },

      terrainDefinitionId:
        encounter.battlefield.terrain
          .defaultTerrainDefinitionId,

      elevation: 0,

      movementCostOverride: 10,
    });

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    const result = findMovementPath(
      index,
      origin,
      { x: 3, y: 1 },
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    expect(result.path.positions)
      .not.toContainEqual({ x: 2, y: 1 });

    expect(result.path.movementCost).toBe(2);
  });

  it("supports zero-cost terrain", () => {
    const encounter = createContext();

    encounter.battlefield.terrain.tiles.push({
      position: { x: 2, y: 1 },

      terrainDefinitionId:
        encounter.battlefield.terrain
          .defaultTerrainDefinitionId,

      elevation: 0,

      movementCostOverride: 0,
    });

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    const result = findMovementPath(
      index,
      origin,
      { x: 2, y: 1 },
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    expect(result.path.movementCost).toBe(0);
  });

  it("respects cardinal-only pathfinding", () => {
    const encounter = createContext();

    encounter.battlefield.grid.movementMode =
      "four-directional";

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    const result = findMovementPath(
      index,
      origin,
      { x: 3, y: 3 },
    );

    expect(result.found).toBe(true);

    if (!result.found) return;

    expect(result.steps).toBe(4);
  });
});

describe("Pathfinding occupancy", () => {
  it("rejects occupied destinations by default", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      findMovementPath(
        index,
        { x: 0, y: 8 },
        actor.position!,
      ),
    ).toEqual({
      found: false,
      reason: "blocked-destination",
    });
  });

  it("can ignore a specific combatant", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      findMovementPath(
        index,
        { x: 0, y: 8 },
        actor.position!,
        { ignoredCombatantId: actor.id },
      ).found,
    ).toBe(true);
  });

  it("can allow an occupied destination", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      findMovementPath(
        index,
        { x: 0, y: 8 },
        actor.position!,
        { allowOccupiedDestination: true },
      ).found,
    ).toBe(true);
  });

  it("can disable occupancy restrictions", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      findMovementPath(
        index,
        { x: 0, y: 8 },
        actor.position!,
        { blockOccupiedCells: false },
      ).found,
    ).toBe(true);
  });

  it("does not mutate encounter state", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    const before = structuredClone(encounter);

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    findMovementPath(
      index,
      actor.position!,
      { x: 0, y: 8 },
      { ignoredCombatantId: actor.id },
    );

    expect(encounter).toEqual(before);
  });
});
