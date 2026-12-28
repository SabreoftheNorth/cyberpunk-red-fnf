
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  WAREHOUSE_CONTENT,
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
  traceGridLine,
  traceSpatialLine,
  traceVisibility,
  traceAttackLine,
  createSpatialIndex,
  gridPositionKey,
  gridEdgeKey,
} from "../../../src/domain/geometry";

const catalog = WAREHOUSE_CONTENT;

const origin = { x: 1, y: 3 };

const destination = { x: 7, y: 3 };

const wall = { x: 4, y: 3 };

function createContext() {
  return createBlankEncounter({
    name: "Line Test",
    columns: 10,
    rows: 10,
  });
}

function createWallContext() {
  return placeObjectAtCell(
    createContext(),
    wall,
    WAREHOUSE_WALL.id,
    catalog,
  );
}

describe("Grid line traversal", () => {
  it("includes a single identical endpoint", () => {
    expect(
      traceGridLine(origin, origin),
    ).toEqual([
      {
        type: "cell",
        position: origin,
      },
    ]);
  });

  it("traces horizontal cells and edges", () => {
    const elements = traceGridLine(
      origin,
      destination,
    );

    expect(
      elements.filter(
        (item) => item.type === "cell",
      ),
    ).toHaveLength(7);

    expect(
      elements.filter(
        (item) => item.type === "edge",
      ),
    ).toHaveLength(6);
  });

  it("traces vertical cells and edges", () => {
    const elements = traceGridLine(
      { x: 3, y: 1 },
      { x: 3, y: 5 },
    );

    expect(
      elements.filter(
        (item) => item.type === "cell",
      ),
    ).toHaveLength(5);

    expect(
      elements.filter(
        (item) => item.type === "edge",
      ),
    ).toHaveLength(4);
  });

  it("includes side cells at exact corners", () => {
    const elements = traceGridLine(
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    );

    expect(elements).toContainEqual({
      type: "cell",
      position: { x: 2, y: 1 },
    });

    expect(elements).toContainEqual({
      type: "cell",
      position: { x: 1, y: 2 },
    });
  });

  it("includes four edges at exact corners", () => {
    const elements = traceGridLine(
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    );

    expect(
      elements.filter(
        (item) => item.type === "edge",
      ),
    ).toHaveLength(4);
  });

  it("traces the same geometry in reverse", () => {
    const first = { x: 1, y: 2 };
    const second = { x: 8, y: 6 };

    function keys(
      elements: ReturnType<typeof traceGridLine>,
    ) {
      return elements.map((element) =>
        element.type === "cell"
          ? `cell:${gridPositionKey(
              element.position,
            )}`
          : `edge:${gridEdgeKey(
              element.edge,
            )}`,
      ).sort();
    }

    expect(
      keys(traceGridLine(first, second)),
    ).toEqual(
      keys(traceGridLine(second, first)),
    );
  });

  it("does not duplicate cells or edges", () => {
    const elements = traceGridLine(
      { x: 0, y: 0 },
      { x: 5, y: 5 },
    );

    const keys = elements.map((element) =>
      element.type === "cell"
        ? gridPositionKey(element.position)
        : gridEdgeKey(element.edge),
    );

    expect(new Set(keys).size)
      .toBe(keys.length);
  });

  it("rejects invalid coordinates", () => {
    expect(() =>
      traceGridLine(
        origin,
        { x: 1.5, y: 2 },
      ),
    ).toThrow(RangeError);
  });
});

describe("Spatial line obstruction", () => {
  it("reports unobstructed visibility", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      traceVisibility(
        index,
        origin,
        destination,
      ).blocked,
    ).toBe(false);
  });

  it("reports unobstructed attack lines", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(
      traceAttackLine(
        index,
        origin,
        destination,
      ).blocked,
    ).toBe(false);
  });

  it("detects an intervening wall", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    const result = traceAttackLine(
      index,
      origin,
      destination,
    );

    expect(result.blocked).toBe(true);

    expect(
      result.firstObstruction?.element,
    ).toEqual({
      type: "cell",
      position: wall,
    });
  });

  it("detects blocked visibility", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      traceVisibility(
        index,
        origin,
        destination,
      ).blocked,
    ).toBe(true);
  });

  it("preserves cover section identity", () => {
    const encounter = createWallContext();

    const object =
      encounter.battlefield
        .objectLayer.objects[0];

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    const result = traceAttackLine(
      index,
      origin,
      destination,
    );

    expect(
      result.firstObstruction
        ?.obstructions[0].sectionId,
    ).toBe(object.sections[0].id);
  });

  it("distinguishes visibility from attack blocking", () => {
    const encounter = createWallContext();

    encounter.battlefield
      .objectLayer.objects[0]
      .sections[0].blockingOverride = {
        blocksVision: false,
      };

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      traceVisibility(
        index,
        origin,
        destination,
      ).blocked,
    ).toBe(false);

    expect(
      traceAttackLine(
        index,
        origin,
        destination,
      ).blocked,
    ).toBe(true);
  });

  it("does not treat destroyed cover as obstruction", () => {
    const encounter = createWallContext();

    encounter.battlefield
      .objectLayer.objects[0]
      .sections[0]
      .cover!.hitPoints.current = 0;

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      traceAttackLine(
        index,
        origin,
        destination,
      ).blocked,
    ).toBe(false);
  });

  it("ignores the origin cell by default", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      traceAttackLine(
        index,
        wall,
        destination,
      ).blocked,
    ).toBe(false);
  });

  it("can include the origin cell", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      traceSpatialLine(
        index,
        wall,
        destination,
        "blocksAttacks",
        { includeOrigin: true },
      ).blocked,
    ).toBe(true);
  });

  it("includes the destination by default", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      traceAttackLine(
        index,
        origin,
        wall,
      ).blocked,
    ).toBe(true);
  });

  it("can exclude the destination", () => {
    const index = createSpatialIndex(
      createWallContext(),
      catalog,
    );

    expect(
      traceSpatialLine(
        index,
        origin,
        wall,
        "blocksAttacks",
        { includeDestination: false },
      ).blocked,
    ).toBe(false);
  });

  it("detects edge-based obstruction", () => {
    const encounter = createWallContext();

    encounter.battlefield
      .objectLayer.objects[0]
      .sections[0].placement = {
        type: "edge",
        edge: {
          from: { x: 3, y: 3 },
          to: { x: 4, y: 3 },
        },
      };

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    const result = traceAttackLine(
      index,
      origin,
      destination,
    );

    expect(result.blocked).toBe(true);

    expect(
      result.firstObstruction?.element.type,
    ).toBe("edge");
  });

  it("detects corner-touching obstacles", () => {
    const encounter = placeObjectAtCell(
      createContext(),
      { x: 2, y: 1 },
      WAREHOUSE_WALL.id,
      catalog,
    );

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    expect(
      traceAttackLine(
        index,
        { x: 1, y: 1 },
        { x: 3, y: 3 },
      ).blocked,
    ).toBe(true);
  });

  it("rejects out-of-grid endpoints", () => {
    const index = createSpatialIndex(
      createContext(),
      catalog,
    );

    expect(() =>
      traceVisibility(
        index,
        origin,
        { x: 10, y: 3 },
      ),
    ).toThrow(RangeError);
  });

  it("does not mutate the encounter", () => {
    const encounter = createWallContext();

    const before = structuredClone(encounter);

    const index = createSpatialIndex(
      encounter,
      catalog,
    );

    traceAttackLine(
      index,
      origin,
      destination,
    );

    expect(encounter).toEqual(before);
  });
});
