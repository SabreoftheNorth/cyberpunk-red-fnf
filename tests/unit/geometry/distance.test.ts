
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  isValidGridPosition,
  assertGridPosition,
  isWithinGrid,
  sameGridPosition,
  gridPositionKey,
  getGridDistance,
  getOrthogonalDistance,
  isAdjacentCell,
  isOrthogonallyAdjacent,
  squaresToMeters,
  getStraightLineDistance,
  getNeighboringCells,
} from "../../../src/domain/geometry";

const origin = { x: 0, y: 0 };

const dimensions = {
  columns: 10,
  rows: 10,
};

describe("Grid position validation", () => {
  it("accepts integer coordinates", () => {
    expect(
      isValidGridPosition({ x: 3, y: 5 }),
    ).toBe(true);
  });

  it.each([
    { x: 1.5, y: 0 },
    { x: 0, y: 2.5 },
    { x: Number.NaN, y: 0 },
    { x: 0, y: Number.POSITIVE_INFINITY },
    { x: Number.MAX_SAFE_INTEGER + 1, y: 0 },
  ])("rejects invalid coordinates %j", (position) => {
    expect(
      isValidGridPosition(position),
    ).toBe(false);
  });

  it("throws for invalid grid coordinates", () => {
    expect(() =>
      assertGridPosition({ x: 0.5, y: 0 }),
    ).toThrow(RangeError);
  });

  it("accepts the first grid cell", () => {
    expect(
      isWithinGrid(origin, dimensions),
    ).toBe(true);
  });

  it("accepts the last grid cell", () => {
    expect(
      isWithinGrid(
        { x: 9, y: 9 },
        dimensions,
      ),
    ).toBe(true);
  });

  it.each([
    { x: -1, y: 0 },
    { x: 0, y: -1 },
    { x: 10, y: 0 },
    { x: 0, y: 10 },
    { x: 0.5, y: 0 },
  ])("rejects out-of-grid position %j", (position) => {
    expect(
      isWithinGrid(position, dimensions),
    ).toBe(false);
  });

  it("compares matching coordinates", () => {
    expect(
      sameGridPosition(
        { x: 2, y: 3 },
        { x: 2, y: 3 },
      ),
    ).toBe(true);
  });

  it("distinguishes different coordinates", () => {
    expect(
      sameGridPosition(
        { x: 2, y: 3 },
        { x: 3, y: 2 },
      ),
    ).toBe(false);
  });

  it("creates a stable position key", () => {
    expect(
      gridPositionKey({ x: 3, y: 5 }),
    ).toBe("3,5");
  });
});

describe("RED grid movement distance", () => {
  it("returns zero for the same square", () => {
    expect(
      getGridDistance(origin, origin),
    ).toBe(0);
  });

  it("measures horizontal movement", () => {
    expect(
      getGridDistance(
        origin,
        { x: 7, y: 0 },
      ),
    ).toBe(7);
  });

  it("measures vertical movement", () => {
    expect(
      getGridDistance(
        origin,
        { x: 0, y: 7 },
      ),
    ).toBe(7);
  });

  it("counts diagonal steps as one square each", () => {
    expect(
      getGridDistance(
        origin,
        { x: 7, y: 7 },
      ),
    ).toBe(7);
  });

  it("combines diagonal and cardinal movement", () => {
    expect(
      getGridDistance(
        origin,
        { x: 7, y: 4 },
      ),
    ).toBe(7);
  });

  it("is symmetric", () => {
    const first = { x: 2, y: 3 };
    const second = { x: 8, y: 7 };

    expect(
      getGridDistance(first, second),
    ).toBe(
      getGridDistance(second, first),
    );
  });

  it("rejects fractional coordinates", () => {
    expect(() =>
      getGridDistance(
        origin,
        { x: 2.5, y: 1 },
      ),
    ).toThrow(RangeError);
  });

  it("measures orthogonal distance separately", () => {
    expect(
      getOrthogonalDistance(
        origin,
        { x: 3, y: 4 },
      ),
    ).toBe(7);
  });

  it("recognizes diagonal adjacency", () => {
    expect(
      isAdjacentCell(
        origin,
        { x: 1, y: 1 },
      ),
    ).toBe(true);
  });

  it("does not treat a cell as adjacent to itself", () => {
    expect(
      isAdjacentCell(origin, origin),
    ).toBe(false);
  });

  it("rejects non-adjacent cells", () => {
    expect(
      isAdjacentCell(
        origin,
        { x: 2, y: 1 },
      ),
    ).toBe(false);
  });

  it("recognizes cardinal adjacency", () => {
    expect(
      isOrthogonallyAdjacent(
        origin,
        { x: 1, y: 0 },
      ),
    ).toBe(true);
  });

  it("excludes diagonal cells from edge adjacency", () => {
    expect(
      isOrthogonallyAdjacent(
        origin,
        { x: 1, y: 1 },
      ),
    ).toBe(false);
  });
});

describe("Physical distance", () => {
  it("uses two meters/yards per square by default", () => {
    expect(
      squaresToMeters(7),
    ).toBe(14);
  });

  it("supports custom cell sizes", () => {
    expect(
      squaresToMeters(5, 3),
    ).toBe(15);
  });

  it("supports zero distance", () => {
    expect(
      squaresToMeters(0),
    ).toBe(0);
  });

  it.each([
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])("rejects invalid square distance %s", (distance) => {
    expect(() =>
      squaresToMeters(distance),
    ).toThrow(RangeError);
  });

  it.each([
    0,
    -2,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])("rejects invalid cell size %s", (cellSize) => {
    expect(() =>
      squaresToMeters(1, cellSize),
    ).toThrow(RangeError);
  });

  it("measures straight horizontal distance", () => {
    expect(
      getStraightLineDistance(
        origin,
        { x: 5, y: 0 },
      ),
    ).toBe(10);
  });

  it("measures diagonal physical distance", () => {
    expect(
      getStraightLineDistance(
        origin,
        { x: 1, y: 1 },
      ),
    ).toBeCloseTo(Math.sqrt(8));
  });

  it("measures a 3-4-5 triangle", () => {
    expect(
      getStraightLineDistance(
        origin,
        { x: 3, y: 4 },
      ),
    ).toBe(10);
  });

  it("does not round physical distance prematurely", () => {
    expect(
      getStraightLineDistance(
        origin,
        { x: 2, y: 2 },
      ),
    ).toBeCloseTo(Math.sqrt(32));
  });

  it("returns zero for identical positions", () => {
    expect(
      getStraightLineDistance(origin, origin),
    ).toBe(0);
  });
});

describe("Neighboring cells", () => {
  it("returns eight neighbors for an interior cell", () => {
    expect(
      getNeighboringCells(
        { x: 5, y: 5 },
        dimensions,
      ),
    ).toHaveLength(8);
  });

  it("returns three neighbors at a corner", () => {
    expect(
      getNeighboringCells(
        origin,
        dimensions,
      ),
    ).toHaveLength(3);
  });

  it("returns five neighbors at an edge", () => {
    expect(
      getNeighboringCells(
        { x: 0, y: 5 },
        dimensions,
      ),
    ).toHaveLength(5);
  });

  it("returns no neighbors for a one-cell map", () => {
    expect(
      getNeighboringCells(origin, {
        columns: 1,
        rows: 1,
      }),
    ).toEqual([]);
  });

  it("excludes the original cell", () => {
    const position = { x: 5, y: 5 };

    expect(
      getNeighboringCells(
        position,
        dimensions,
      ),
    ).not.toContainEqual(position);
  });

  it("returns unique neighboring cells", () => {
    const neighbors = getNeighboringCells(
      { x: 5, y: 5 },
      dimensions,
    );

    const keys = neighbors.map(gridPositionKey);

    expect(new Set(keys).size)
      .toBe(neighbors.length);
  });

  it("returns no neighbors for an out-of-grid origin", () => {
    expect(
      getNeighboringCells(
        { x: -1, y: 0 },
        dimensions,
      ),
    ).toEqual([]);
  });

  it("returns only adjacent positions", () => {
    const position = { x: 5, y: 5 };

    const neighbors = getNeighboringCells(
      position,
      dimensions,
    );

    expect(
      neighbors.every((neighbor) =>
        isAdjacentCell(position, neighbor),
      ),
    ).toBe(true);
  });
});
