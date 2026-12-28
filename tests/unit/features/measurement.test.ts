
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  createSpatialIndex,
} from "../../../src/domain/geometry";

import {
  calculateMeasurement,
  createEmptyMeasurement,
  getMeasurementDestination,
  isMeasurementTool,
  selectMeasurementCell,
} from "../../../src/features/battlefield/measurement";

const origin = { x: 0, y: 0 };
const destination = { x: 3, y: 4 };

function createContext() {
  const { encounter } =
    createCombatStateFixture();

  const index = createSpatialIndex(
    encounter,
    WAREHOUSE_CONTENT,
  );

  return { encounter, index };
}

describe("measurement tools", () => {
  it.each([
    "distance",
    "path",
    "line-of-sight",
  ])("recognizes %s", (tool) => {
    expect(isMeasurementTool(tool)).toBe(true);
  });

  it.each([
    "inspect",
    "pan",
    "paint",
    "",
  ])("rejects %s", (tool) => {
    expect(isMeasurementTool(tool)).toBe(false);
  });
});

describe("measurement interaction", () => {
  it("starts empty", () => {
    expect(createEmptyMeasurement()).toEqual({
      origin: null,
      destination: null,
    });
  });

  it("selects the first endpoint", () => {
    const state = selectMeasurementCell(
      createEmptyMeasurement(),
      origin,
    );

    expect(state.origin).toEqual(origin);
    expect(state.destination).toBeNull();
  });

  it("copies the selected position", () => {
    const state = selectMeasurementCell(
      createEmptyMeasurement(),
      origin,
    );

    expect(state.origin).not.toBe(origin);
  });

  it("uses hover as the preview destination", () => {
    const state = selectMeasurementCell(
      createEmptyMeasurement(),
      origin,
    );

    expect(
      getMeasurementDestination(
        state,
        destination,
      ),
    ).toEqual(destination);
  });

  it("does not preview without an origin", () => {
    expect(
      getMeasurementDestination(
        createEmptyMeasurement(),
        destination,
      ),
    ).toBeNull();
  });

  it("locks the second endpoint", () => {
    const state = selectMeasurementCell(
      selectMeasurementCell(
        createEmptyMeasurement(),
        origin,
      ),
      destination,
    );

    expect(state.destination).toEqual(destination);
  });

  it("ignores hover after locking", () => {
    const state = {
      origin,
      destination,
    };

    expect(
      getMeasurementDestination(
        state,
        { x: 9, y: 9 },
      ),
    ).toEqual(destination);
  });

  it("preserves a locked destination outside the grid", () => {
    expect(
      getMeasurementDestination(
        { origin, destination },
        null,
      ),
    ).toEqual(destination);
  });

  it("starts a new measurement on the third click", () => {
    const next = { x: 1, y: 1 };

    expect(
      selectMeasurementCell(
        { origin, destination },
        next,
      ),
    ).toEqual({
      origin: next,
      destination: null,
    });
  });

  it("does not mutate previous state", () => {
    const previous = {
      origin,
      destination: null,
    };

    selectMeasurementCell(
      previous,
      destination,
    );

    expect(previous.destination).toBeNull();
  });
});

describe("distance measurement", () => {
  it("reports grid and physical distance separately", () => {
    const { index } = createContext();

    expect(
      calculateMeasurement(
        "distance",
        index,
        origin,
        destination,
      ),
    ).toEqual({
      type: "distance",
      squares: 4,
      gridDistance: 8,
      straightLineDistance: 10,
    });
  });

  it("supports four-directional grids", () => {
    const { index } = createContext();

    index.grid.movementMode =
      "four-directional";

    expect(
      calculateMeasurement(
        "distance",
        index,
        origin,
        destination,
      ),
    ).toEqual({
      type: "distance",
      squares: 7,
      gridDistance: 14,
      straightLineDistance: 10,
    });
  });

  it("reports zero distance for the same cell", () => {
    const { index } = createContext();

    expect(
      calculateMeasurement(
        "distance",
        index,
        origin,
        origin,
      ),
    ).toEqual({
      type: "distance",
      squares: 0,
      gridDistance: 0,
      straightLineDistance: 0,
    });
  });

  it("uses the battlefield cell size", () => {
    const { index } = createContext();

    index.grid.cellSize = 3;

    expect(
      calculateMeasurement(
        "distance",
        index,
        origin,
        destination,
      ),
    ).toEqual({
      type: "distance",
      squares: 4,
      gridDistance: 12,
      straightLineDistance: 15,
    });
  });
});

describe("path measurement", () => {
  it("returns a traversable path", () => {
    const { index } = createContext();

    const measurement = calculateMeasurement(
      "path",
      index,
      { x: 0, y: 0 },
      { x: 2, y: 0 },
    );

    expect(measurement.type).toBe("path");

    if (measurement.type !== "path") {
      throw new Error("Expected path result.");
    }

    expect(measurement.result.found).toBe(true);

    if (measurement.result.found) {
      expect(measurement.result.steps).toBe(2);
      expect(
        measurement.result.path.movementCost,
      ).toBe(2);
    }
  });

  it("rejects a wall as the destination", () => {
    const { index } = createContext();

    expect(
      calculateMeasurement(
        "path",
        index,
        { x: 4, y: 0 },
        { x: 5, y: 0 },
      ),
    ).toEqual({
      type: "path",
      result: {
        found: false,
        reason: "blocked-destination",
      },
    });
  });
});

describe("line-of-sight measurement", () => {
  it("reports clear visibility and attack lines", () => {
    const { index } = createContext();

    const measurement = calculateMeasurement(
      "line-of-sight",
      index,
      { x: 0, y: 0 },
      { x: 2, y: 0 },
    );

    if (measurement.type !== "line-of-sight") {
      throw new Error("Expected line result.");
    }

    expect(measurement.visibility.blocked).toBe(false);
    expect(measurement.attack.blocked).toBe(false);
  });

  it("detects the warehouse wall", () => {
    const { index } = createContext();

    const measurement = calculateMeasurement(
      "line-of-sight",
      index,
      { x: 4, y: 0 },
      { x: 6, y: 0 },
    );

    if (measurement.type !== "line-of-sight") {
      throw new Error("Expected line result.");
    }

    expect(measurement.visibility.blocked).toBe(true);
    expect(measurement.attack.blocked).toBe(true);
    expect(
      measurement.attack.firstObstruction,
    ).not.toBeNull();
  });
});

describe("measurement safety", () => {
  it.each([
    "distance",
    "path",
    "line-of-sight",
  ] as const)(
    "rejects invalid endpoints for %s",
    (tool) => {
      const { index } = createContext();

      expect(() =>
        calculateMeasurement(
          tool,
          index,
          origin,
          { x: -1, y: 0 },
        ),
      ).toThrow(RangeError);
    },
  );

  it("does not modify the encounter", () => {
    const { encounter, index } =
      createContext();

    const before = structuredClone(encounter);

    calculateMeasurement(
      "distance",
      index,
      origin,
      destination,
    );

    calculateMeasurement(
      "path",
      index,
      origin,
      destination,
    );

    calculateMeasurement(
      "line-of-sight",
      index,
      origin,
      destination,
    );

    expect(encounter).toEqual(before);
  });
});
