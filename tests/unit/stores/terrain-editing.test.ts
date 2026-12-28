
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  createBlankEncounter,
} from "../../../src/features/editor/battlefield-editor";

import {
  isEditableCell,
  paintTerrainCell,
  eraseTerrainCell,
  getStrokeCells,
} from "../../../src/features/editor/terrain-editor";

import {
  createEncounterStore,
} from "../../../src/stores/encounter-store";

import {
  createEditorStore,
} from "../../../src/stores/editor-store";

const catalog = WAREHOUSE_CONTENT.terrain;

function createContext() {
  const encounter = createBlankEncounter({
    name: "Terrain Test",
    columns: 10,
    rows: 10,
  });

  const defaultId =
    encounter.battlefield.terrain
      .defaultTerrainDefinitionId;

  const alternate = catalog.find(
    (definition) => definition.id !== defaultId,
  );

  if (!alternate) {
    throw new Error(
      "Expected an alternate terrain definition.",
    );
  }

  return {
    encounter,
    defaultId,
    alternateId: alternate.id,
  };
}

describe("Terrain cell editing", () => {
  it("accepts valid battlefield coordinates", () => {
    const { encounter } = createContext();

    expect(
      isEditableCell(encounter, { x: 0, y: 0 }),
    ).toBe(true);

    expect(
      isEditableCell(encounter, { x: 9, y: 9 }),
    ).toBe(true);
  });

  it.each([
    { x: -1, y: 0 },
    { x: 0, y: -1 },
    { x: 10, y: 0 },
    { x: 0, y: 10 },
    { x: 1.5, y: 0 },
    { x: NaN, y: 0 },
  ])("rejects invalid coordinates %o", (position) => {
    const { encounter } = createContext();

    expect(
      isEditableCell(encounter, position),
    ).toBe(false);
  });

  it("paints an empty square", () => {
    const { encounter, alternateId } =
      createContext();

    const result = paintTerrainCell(
      encounter,
      { x: 2, y: 3 },
      alternateId,
      catalog,
    );

    expect(
      result.battlefield.terrain.tiles,
    ).toEqual([
      {
        position: { x: 2, y: 3 },
        terrainDefinitionId: alternateId,
        elevation: 0,
      },
    ]);
  });

  it("does not mutate the original encounter", () => {
    const { encounter, alternateId } =
      createContext();

    const before = structuredClone(encounter);

    paintTerrainCell(
      encounter,
      { x: 2, y: 3 },
      alternateId,
      catalog,
    );

    expect(encounter).toEqual(before);
  });

  it("does not duplicate painted squares", () => {
    const { encounter, alternateId } =
      createContext();

    const position = { x: 2, y: 3 };

    const first = paintTerrainCell(
      encounter,
      position,
      alternateId,
      catalog,
    );

    const second = paintTerrainCell(
      first,
      position,
      alternateId,
      catalog,
    );

    expect(second).toBe(first);

    expect(
      second.battlefield.terrain.tiles,
    ).toHaveLength(1);
  });

  it("replaces an existing terrain definition", () => {
    const {
      encounter,
      defaultId,
      alternateId,
    } = createContext();

    const position = { x: 2, y: 3 };

    const first = paintTerrainCell(
      encounter,
      position,
      alternateId,
      catalog,
    );

    const second = paintTerrainCell(
      first,
      position,
      defaultId,
      catalog,
    );

    expect(
      second.battlefield.terrain.tiles,
    ).toHaveLength(1);

    expect(
      second.battlefield.terrain.tiles[0]
        .terrainDefinitionId,
    ).toBe(defaultId);
  });

  it("preserves existing tile metadata", () => {
    const {
      encounter,
      defaultId,
      alternateId,
    } = createContext();

    const position = { x: 2, y: 3 };

    encounter.battlefield.terrain.tiles.push({
      position,
      terrainDefinitionId: alternateId,
      elevation: 2,
      notes: "Raised platform",
    });

    const result = paintTerrainCell(
      encounter,
      position,
      defaultId,
      catalog,
    );

    expect(
      result.battlefield.terrain.tiles[0],
    ).toMatchObject({
      elevation: 2,
      notes: "Raised platform",
      terrainDefinitionId: defaultId,
    });
  });

  it("does not create unnecessary default tiles", () => {
    const { encounter, defaultId } =
      createContext();

    expect(
      paintTerrainCell(
        encounter,
        { x: 1, y: 1 },
        defaultId,
        catalog,
      ),
    ).toBe(encounter);
  });

  it("erases a terrain override", () => {
    const { encounter, alternateId } =
      createContext();

    const position = { x: 2, y: 3 };

    const painted = paintTerrainCell(
      encounter,
      position,
      alternateId,
      catalog,
    );

    const erased = eraseTerrainCell(
      painted,
      position,
    );

    expect(
      erased.battlefield.terrain.tiles,
    ).toEqual([]);
  });

  it("erasing an empty square is a no-op", () => {
    const { encounter } = createContext();

    expect(
      eraseTerrainCell(
        encounter,
        { x: 2, y: 3 },
      ),
    ).toBe(encounter);
  });

  it("rejects unknown terrain definitions", () => {
    const { encounter } = createContext();

    expect(() =>
      paintTerrainCell(
        encounter,
        { x: 1, y: 1 },
        "unknown-terrain",
        catalog,
      ),
    ).toThrow("Unknown terrain definition");
  });

  it("rejects painting outside the battlefield", () => {
    const { encounter, alternateId } =
      createContext();

    expect(() =>
      paintTerrainCell(
        encounter,
        { x: 10, y: 0 },
        alternateId,
        catalog,
      ),
    ).toThrow(RangeError);
  });

  it("rejects erasing outside the battlefield", () => {
    const { encounter } = createContext();

    expect(() =>
      eraseTerrainCell(
        encounter,
        { x: -1, y: 0 },
      ),
    ).toThrow(RangeError);
  });

  it("preserves combatants and combat state", () => {
    const { encounter, alternateId } =
      createContext();

    const result = paintTerrainCell(
      encounter,
      { x: 1, y: 1 },
      alternateId,
      catalog,
    );

    expect(result.combatants).toBe(
      encounter.combatants,
    );

    expect(result.combat).toBe(
      encounter.combat,
    );

    expect(
      result.battlefield.objectLayer,
    ).toBe(encounter.battlefield.objectLayer);
  });
});

describe("Terrain brush interpolation", () => {
  it("handles a single square", () => {
    expect(
      getStrokeCells(
        { x: 2, y: 2 },
        { x: 2, y: 2 },
      ),
    ).toEqual([{ x: 2, y: 2 }]);
  });

  it("fills horizontal gaps", () => {
    expect(
      getStrokeCells(
        { x: 1, y: 2 },
        { x: 4, y: 2 },
      ),
    ).toEqual([
      { x: 1, y: 2 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 4, y: 2 },
    ]);
  });

  it("fills vertical gaps", () => {
    expect(
      getStrokeCells(
        { x: 2, y: 1 },
        { x: 2, y: 4 },
      ),
    ).toHaveLength(4);
  });

  it("fills diagonal gaps", () => {
    expect(
      getStrokeCells(
        { x: 0, y: 0 },
        { x: 3, y: 3 },
      ),
    ).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 3 },
    ]);
  });

  it("supports reverse strokes", () => {
    expect(
      getStrokeCells(
        { x: 3, y: 3 },
        { x: 0, y: 0 },
      ),
    ).toEqual([
      { x: 3, y: 3 },
      { x: 2, y: 2 },
      { x: 1, y: 1 },
      { x: 0, y: 0 },
    ]);
  });

  it("includes both endpoints on uneven slopes", () => {
    const start = { x: 1, y: 1 };
    const end = { x: 7, y: 4 };

    const cells = getStrokeCells(start, end);

    expect(cells[0]).toEqual(start);

    expect(cells[cells.length - 1]).toEqual(end);

    expect(cells).toHaveLength(7);
  });
});

describe("Terrain encounter store integration", () => {
  it("rejects painting in Combat mode", () => {
    const { encounter, alternateId } =
      createContext();

    const store = createEncounterStore(encounter);

    const before = store.getState().encounter;

    expect(() =>
      store.getState().applyTerrainStroke({
        tool: "paint",
        terrainDefinitionId: alternateId,
        positions: [{ x: 1, y: 1 }],
      }),
    ).toThrow("Edit mode");

    expect(store.getState().encounter).toBe(before);
  });

  it("rejects erasing in Combat mode", () => {
    const store = createEncounterStore();

    expect(() =>
      store.getState().applyTerrainStroke({
        tool: "erase",
        positions: [{ x: 1, y: 1 }],
      }),
    ).toThrow("Edit mode");
  });

  it("applies multiple squares in Edit mode", () => {
    const { encounter, alternateId } =
      createContext();

    const store = createEncounterStore(encounter);

    store.getState().setMode("edit");

    store.getState().applyTerrainStroke({
      tool: "paint",
      terrainDefinitionId: alternateId,
      positions: [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
      ],
    });

    expect(
      store.getState().encounter.battlefield
        .terrain.tiles,
    ).toHaveLength(3);
  });

  it("erases multiple squares", () => {
    const { encounter, alternateId } =
      createContext();

    const store = createEncounterStore(encounter);

    store.getState().setMode("edit");

    const positions = [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ];

    store.getState().applyTerrainStroke({
      tool: "paint",
      terrainDefinitionId: alternateId,
      positions,
    });

    store.getState().applyTerrainStroke({
      tool: "erase",
      positions,
    });

    expect(
      store.getState().encounter.battlefield
        .terrain.tiles,
    ).toEqual([]);
  });

  it("rejects an invalid stroke atomically", () => {
    const { encounter, alternateId } =
      createContext();

    const store = createEncounterStore(encounter);

    store.getState().setMode("edit");

    const before = store.getState().encounter;

    expect(() =>
      store.getState().applyTerrainStroke({
        tool: "paint",
        terrainDefinitionId: alternateId,
        positions: [
          { x: 1, y: 1 },
          { x: 100, y: 100 },
        ],
      }),
    ).toThrow(RangeError);

    expect(store.getState().encounter).toBe(before);
  });

  it("does not publish a no-op stroke", () => {
    const { encounter } = createContext();

    const store = createEncounterStore(encounter);

    store.getState().setMode("edit");

    const before = store.getState().encounter;

    store.getState().applyTerrainStroke({
      tool: "erase",
      positions: [{ x: 1, y: 1 }],
    });

    expect(store.getState().encounter).toBe(before);
  });

  it("preserves terrain when switching modes", () => {
    const { encounter, alternateId } =
      createContext();

    const store = createEncounterStore(encounter);

    store.getState().setMode("edit");

    store.getState().applyTerrainStroke({
      tool: "paint",
      terrainDefinitionId: alternateId,
      positions: [{ x: 1, y: 1 }],
    });

    const before = store.getState().encounter;

    store.getState().setMode("combat");

    expect(store.getState().encounter).toBe(before);
  });
});

describe("Editor tool store", () => {
  it("initializes in Inspect mode", () => {
    const store = createEditorStore();

    expect(store.getState().tool).toBe("inspect");
  });

  it("selecting terrain activates Paint mode", () => {
    const store = createEditorStore();

    const { alternateId } = createContext();

    store.getState().selectTerrain(alternateId);

    expect(store.getState().tool).toBe("paint");

    expect(
      store.getState().terrainDefinitionId,
    ).toBe(alternateId);
  });

  it("supports Erase mode", () => {
    const store = createEditorStore();

    store.getState().setTool("erase");

    expect(store.getState().tool).toBe("erase");
  });

  it("resets editor preferences", () => {
    const store = createEditorStore();

    store.getState().setTool("erase");

    store.getState().resetEditor();

    expect(store.getState().tool).toBe("inspect");
  });
});
