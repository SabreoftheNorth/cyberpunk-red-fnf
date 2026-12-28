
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
  WAREHOUSE_CRATE,
  WAREHOUSE_CONCRETE_COVER,
  WAREHOUSE_WOOD_COVER,
} from "../../../src/domain/fixtures/warehouse-content";

import {
  createBlankEncounter,
} from "../../../src/features/editor/battlefield-editor";

import {
  placeObjectAtCell,
  removeObjectAtCell,
  removeObjectById,
  getObjectsAtCell,
} from "../../../src/features/editor/object-editor";

import {
  createEncounterStore,
} from "../../../src/stores/encounter-store";

import {
  createEditorStore,
} from "../../../src/stores/editor-store";

const catalog = WAREHOUSE_CONTENT;

const position = { x: 2, y: 3 };

function createContext() {
  return createBlankEncounter({
    name: "Object Editor Test",
    columns: 10,
    rows: 10,
  });
}

function placeWall(
  encounter = createContext(),
) {
  return placeObjectAtCell(
    encounter,
    position,
    WAREHOUSE_WALL.id,
    catalog,
  );
}

describe("Battlefield object editing", () => {
  it("places a concrete wall", () => {
    const result = placeWall();

    expect(
      result.battlefield.objectLayer.objects,
    ).toHaveLength(1);

    const object =
      result.battlefield.objectLayer.objects[0];

    expect(object.definitionId).toBe(
      WAREHOUSE_WALL.id,
    );

    expect(object.anchor).toEqual(position);
  });

  it("creates a cell-based section", () => {
    const result = placeWall();

    expect(
      result.battlefield.objectLayer.objects[0]
        .sections[0].placement,
    ).toEqual({
      type: "cell",
      position,
    });
  });

  it("initializes concrete cover HP", () => {
    const result = placeWall();

    const cover =
      result.battlefield.objectLayer.objects[0]
        .sections[0].cover;

    expect(cover?.hitPoints).toEqual({
      current:
        WAREHOUSE_CONCRETE_COVER.maximumHP,

      maximum:
        WAREHOUSE_CONCRETE_COVER.maximumHP,
    });
  });

  it("initializes wooden cover HP", () => {
    const result = placeObjectAtCell(
      createContext(),
      position,
      WAREHOUSE_CRATE.id,
      catalog,
    );

    const cover =
      result.battlefield.objectLayer.objects[0]
        .sections[0].cover;

    expect(cover?.hitPoints).toEqual({
      current: WAREHOUSE_WOOD_COVER.maximumHP,

      maximum: WAREHOUSE_WOOD_COVER.maximumHP,
    });
  });

  it("generates independent section identities", () => {
    const first = placeWall();

    const second = placeObjectAtCell(
      first,
      { x: 3, y: 3 },
      WAREHOUSE_WALL.id,
      catalog,
    );

    const [a, b] =
      second.battlefield.objectLayer.objects;

    expect(a.id).not.toBe(b.id);

    expect(a.sections[0].id).not.toBe(
      b.sections[0].id,
    );

    expect(a.sections[0].cover?.id).not.toBe(
      b.sections[0].cover?.id,
    );
  });

  it("does not mutate the original encounter", () => {
    const encounter = createContext();

    const snapshot = structuredClone(encounter);

    placeWall(encounter);

    expect(encounter).toEqual(snapshot);
  });

  it("does not duplicate objects on a square", () => {
    const first = placeWall();

    const second = placeWall(first);

    expect(second).toBe(first);
  });

  it("does not overwrite an existing object", () => {
    const first = placeWall();

    const second = placeObjectAtCell(
      first,
      position,
      WAREHOUSE_CRATE.id,
      catalog,
    );

    expect(second).toBe(first);
  });

  it("rejects unknown object definitions", () => {
    expect(() =>
      placeObjectAtCell(
        createContext(),
        position,
        "unknown-object",
        catalog,
      ),
    ).toThrow("Unknown battlefield object");
  });

  it("rejects placement outside the battlefield", () => {
    expect(() =>
      placeObjectAtCell(
        createContext(),
        { x: 10, y: 0 },
        WAREHOUSE_WALL.id,
        catalog,
      ),
    ).toThrow(RangeError);
  });

  it("rejects missing cover definitions", () => {
    expect(() =>
      placeObjectAtCell(
        createContext(),
        position,
        WAREHOUSE_WALL.id,
        {
          battlefieldObjects:
            catalog.battlefieldObjects,

          cover: [],
        },
      ),
    ).toThrow("cover definition");
  });

  it("finds objects at a square", () => {
    const result = placeWall();

    expect(
      getObjectsAtCell(result, position),
    ).toHaveLength(1);

    expect(
      getObjectsAtCell(
        result,
        { x: 0, y: 0 },
      ),
    ).toEqual([]);
  });

  it("removes an object by its position", () => {
    const result = removeObjectAtCell(
      placeWall(),
      position,
    );

    expect(
      result.battlefield.objectLayer.objects,
    ).toEqual([]);
  });

  it("removes an object by its ID", () => {
    const encounter = placeWall();

    const id =
      encounter.battlefield.objectLayer.objects[0]
        .id;

    const result =
      removeObjectById(encounter, id);

    expect(
      result.battlefield.objectLayer.objects,
    ).toEqual([]);
  });

  it("ignores removal from an empty square", () => {
    const encounter = createContext();

    expect(
      removeObjectAtCell(encounter, position),
    ).toBe(encounter);
  });

  it("ignores unknown object IDs", () => {
    const encounter = placeWall();

    expect(
      removeObjectById(encounter, "unknown"),
    ).toBe(encounter);
  });

  it("rejects removal outside the battlefield", () => {
    expect(() =>
      removeObjectAtCell(
        createContext(),
        { x: -1, y: 0 },
      ),
    ).toThrow(RangeError);
  });

  it("preserves terrain and combat state", () => {
    const encounter = createContext();

    const result = placeWall(encounter);

    expect(result.battlefield.terrain).toBe(
      encounter.battlefield.terrain,
    );

    expect(result.combatants).toBe(
      encounter.combatants,
    );

    expect(result.combat).toBe(
      encounter.combat,
    );
  });

  it("does not place objects over deployed combatants", () => {
    const store = createEncounterStore();

    const encounter = store.getState().encounter;

    const combatant = encounter.combatants.find(
      (item) =>
        item.participation === "deployed" &&
        item.position !== null,
    );

    if (!combatant?.position) {
      throw new Error(
        "Expected a deployed fixture combatant.",
      );
    }

    const result = placeObjectAtCell(
      encounter,
      combatant.position,
      WAREHOUSE_WALL.id,
      catalog,
    );

    expect(result).toBe(encounter);
  });
});

describe("Object editor store integration", () => {
  it("rejects placement in Combat mode", () => {
    const store = createEncounterStore(
      createContext(),
    );

    expect(() =>
      store.getState().applyObjectStroke({
        tool: "place-object",

        objectDefinitionId: WAREHOUSE_WALL.id,

        positions: [position],
      }),
    ).toThrow("Edit mode");
  });

  it("rejects removal in Combat mode", () => {
    const store = createEncounterStore(
      placeWall(),
    );

    expect(() =>
      store.getState().applyObjectStroke({
        tool: "remove-object",
        positions: [position],
      }),
    ).toThrow("Edit mode");
  });

  it("places multiple independent wall sections", () => {
    const store = createEncounterStore(
      createContext(),
    );

    store.getState().setMode("edit");

    store.getState().applyObjectStroke({
      tool: "place-object",

      objectDefinitionId: WAREHOUSE_WALL.id,

      positions: [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
      ],
    });

    expect(
      store.getState().encounter.battlefield
        .objectLayer.objects,
    ).toHaveLength(3);
  });

  it("removes multiple objects", () => {
    const store = createEncounterStore(
      createContext(),
    );

    store.getState().setMode("edit");

    const positions = [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ];

    store.getState().applyObjectStroke({
      tool: "place-object",

      objectDefinitionId: WAREHOUSE_WALL.id,

      positions,
    });

    store.getState().applyObjectStroke({
      tool: "remove-object",
      positions,
    });

    expect(
      store.getState().encounter.battlefield
        .objectLayer.objects,
    ).toEqual([]);
  });

  it("rejects invalid strokes atomically", () => {
    const store = createEncounterStore(
      createContext(),
    );

    store.getState().setMode("edit");

    const before = store.getState().encounter;

    expect(() =>
      store.getState().applyObjectStroke({
        tool: "place-object",

        objectDefinitionId: WAREHOUSE_WALL.id,

        positions: [
          { x: 1, y: 1 },
          { x: 100, y: 100 },
        ],
      }),
    ).toThrow(RangeError);

    expect(store.getState().encounter).toBe(before);
  });

  it("preserves objects when switching modes", () => {
    const store = createEncounterStore(
      placeWall(),
    );

    store.getState().setMode("edit");

    const before = store.getState().encounter;

    store.getState().setMode("combat");

    expect(store.getState().encounter).toBe(before);
  });
});

describe("Object tool selection", () => {
  it("selecting an object activates placement", () => {
    const store = createEditorStore();

    store.getState().selectObject(
      WAREHOUSE_CRATE.id,
    );

    expect(store.getState().tool).toBe(
      "place-object",
    );

    expect(
      store.getState().objectDefinitionId,
    ).toBe(WAREHOUSE_CRATE.id);
  });

  it("supports object removal mode", () => {
    const store = createEditorStore();

    store.getState().setTool("remove-object");

    expect(store.getState().tool).toBe(
      "remove-object",
    );
  });

  it("resets object selection", () => {
    const store = createEditorStore();

    store.getState().selectObject(
      WAREHOUSE_CRATE.id,
    );

    store.getState().resetEditor();

    expect(store.getState().tool).toBe(
      "inspect",
    );

    expect(
      store.getState().objectDefinitionId,
    ).toBe(WAREHOUSE_WALL.id);
  });

  it("terrain selection replaces the object tool", () => {
    const store = createEditorStore();

    store.getState().selectObject(
      WAREHOUSE_CRATE.id,
    );

    store.getState().selectTerrain(
      WAREHOUSE_CONTENT.terrain[0].id,
    );

    expect(store.getState().tool).toBe("paint");
  });
});
