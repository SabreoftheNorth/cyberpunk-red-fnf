
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  createEncounterStore,
} from "../../../src/stores/encounter-store";

import {
  createDevelopmentTemplate,
} from "../../../src/features/editor/deployment-content";

import {
  canUndoEditorHistory,
  canRedoEditorHistory,
} from "../../../src/features/editor/editor-history";

const A = { x: 0, y: 0 };
const B = { x: 1, y: 0 };
const C = { x: 2, y: 0 };

function createContext() {
  const store = createEncounterStore();

  store.getState().setMode("edit");

  store.getState().createBattlefield({
    name: "History Test",
    columns: 10,
    rows: 10,
  });

  const floorId =
    store.getState().encounter.battlefield
      .terrain.defaultTerrainDefinitionId;

  const terrain = WAREHOUSE_CONTENT.terrain.find(
    (definition) => definition.id !== floorId,
  );

  if (!terrain) {
    throw new Error(
      "Expected an alternative terrain definition.",
    );
  }

  const object = WAREHOUSE_CONTENT.battlefieldObjects[0];

  if (!object) {
    throw new Error(
      "Expected a battlefield object definition.",
    );
  }

  function paint(
    positions = [A],
  ) {
    store.getState().applyTerrainStroke({
      tool: "paint",
      terrainDefinitionId: terrain!.id,
      positions,
    });
  }

  function place(
    positions = [A],
  ) {
    store.getState().applyObjectStroke({
      tool: "place-object",
      objectDefinitionId: object!.id,
      positions,
    });
  }

  function addCombatant() {
    const template = createDevelopmentTemplate(
      "security",
      "History Test Guard",
    );

    store.getState().addCombatant(template);

    const combatants =
      store.getState().encounter.combatants;

    return combatants[combatants.length - 1];
  }

  return {
    store,
    paint,
    place,
    addCombatant,
  };
}

describe("Editor history store initialization", () => {
  it("initializes with empty history", () => {
    const store = createEncounterStore();

    const history = store.getState().editorHistory;

    expect(history.past).toEqual([]);
    expect(history.future).toEqual([]);
    expect(history.transaction).toBeNull();
    expect(history.limit).toBe(50);
  });

  it("maintains independent histories per store", () => {
    const first = createContext();
    const second = createContext();

    first.paint();

    expect(
      first.store.getState().editorHistory.past,
    ).toHaveLength(1);

    expect(
      second.store.getState().editorHistory.past,
    ).toHaveLength(0);
  });
});

describe("Terrain editing history", () => {
  it("records terrain painting", () => {
    const { store, paint } = createContext();

    paint();

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(1);

    expect(
      store.getState().editorHistory.past[0].label,
    ).toBe("Paint terrain");
  });

  it("undoes terrain painting", () => {
    const { store, paint } = createContext();

    const before = store.getState().encounter;

    paint();

    store.getState().undoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("redoes terrain painting", () => {
    const { store, paint } = createContext();

    paint();

    const after = store.getState().encounter;

    store.getState().undoEdit();
    store.getState().redoEdit();

    expect(store.getState().encounter).toBe(after);
  });

  it("records terrain erasing", () => {
    const { store, paint } = createContext();

    paint();

    const painted = store.getState().encounter;

    store.getState().applyTerrainStroke({
      tool: "erase",
      positions: [A],
    });

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(2);

    store.getState().undoEdit();

    expect(store.getState().encounter).toBe(painted);
  });

  it("does not record painting the same terrain twice", () => {
    const { store, paint } = createContext();

    paint();
    paint();

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(1);
  });

  it("does not record erasing an empty square", () => {
    const { store } = createContext();

    store.getState().applyTerrainStroke({
      tool: "erase",
      positions: [A],
    });

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(0);
  });

  it("records a multi-cell call as one operation", () => {
    const { store, paint } = createContext();

    paint([A, B, C]);

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(1);
  });

  it("does not record a failed stroke", () => {
    const { store, paint } = createContext();

    const before = store.getState().encounter;

    expect(() =>
      paint([A, { x: -1, y: 0 }]),
    ).toThrow();

    expect(store.getState().encounter).toBe(before);

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(0);
  });
});

describe("Object editing history", () => {
  it("records object placement", () => {
    const { store, place } = createContext();

    place();

    expect(
      store.getState().editorHistory.past[0].label,
    ).toBe("Place objects");
  });

  it("undoes object placement", () => {
    const { store, place } = createContext();

    const before = store.getState().encounter;

    place();

    store.getState().undoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("redoes object placement with original identity", () => {
    const { store, place } = createContext();

    place();

    const after = store.getState().encounter;

    store.getState().undoEdit();
    store.getState().redoEdit();

    expect(store.getState().encounter).toBe(after);
  });

  it("undoes object removal", () => {
    const { store, place } = createContext();

    place();

    const before = store.getState().encounter;

    store.getState().applyObjectStroke({
      tool: "remove-object",
      positions: [A],
    });

    store.getState().undoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("does not record duplicate object placement", () => {
    const { store, place } = createContext();

    place();
    place();

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(1);
  });
});

describe("Combatant editing history", () => {
  it("undoes adding a reserve combatant", () => {
    const { store, addCombatant } = createContext();

    addCombatant();

    expect(
      store.getState().encounter.combatants,
    ).toHaveLength(1);

    store.getState().undoEdit();

    expect(
      store.getState().encounter.combatants,
    ).toHaveLength(0);
  });

  it("redoes combatant creation with the same identity", () => {
    const { store, addCombatant } = createContext();

    const combatant = addCombatant();

    store.getState().undoEdit();
    store.getState().redoEdit();

    expect(
      store.getState().encounter.combatants[0],
    ).toBe(combatant);
  });

  it("undoes combatant deployment", () => {
    const { store, addCombatant } = createContext();

    const combatant = addCombatant();

    store.getState().deployCombatant(
      combatant.id,
      A,
    );

    store.getState().undoEdit();

    expect(
      store.getState().encounter.combatants[0].position,
    ).toBeNull();
  });

  it("redoes combatant deployment", () => {
    const { store, addCombatant } = createContext();

    const combatant = addCombatant();

    store.getState().deployCombatant(
      combatant.id,
      A,
    );

    store.getState().undoEdit();
    store.getState().redoEdit();

    expect(
      store.getState().encounter.combatants[0].position,
    ).toEqual(A);
  });

  it("undoes combatant repositioning", () => {
    const { store, addCombatant } = createContext();

    const combatant = addCombatant();

    store.getState().deployCombatant(
      combatant.id,
      A,
    );

    store.getState().deployCombatant(
      combatant.id,
      B,
    );

    store.getState().undoEdit();

    expect(
      store.getState().encounter.combatants[0].position,
    ).toEqual(A);
  });

  it("undoes returning a combatant to reserve", () => {
    const { store, addCombatant } = createContext();

    const combatant = addCombatant();

    store.getState().deployCombatant(
      combatant.id,
      A,
    );

    store.getState().reserveCombatant(combatant.id);

    store.getState().undoEdit();

    expect(
      store.getState().encounter.combatants[0].position,
    ).toEqual(A);
  });

  it("does not record deployment to the same square", () => {
    const { store, addCombatant } = createContext();

    const combatant = addCombatant();

    store.getState().deployCombatant(
      combatant.id,
      A,
    );

    store.getState().deployCombatant(
      combatant.id,
      A,
    );

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(2);
  });
});

describe("Grouped editor transactions", () => {
  it("groups separate terrain updates into one entry", () => {
    const { store, paint } = createContext();

    const before = store.getState().encounter;

    store.getState().beginEditTransaction(
      "Paint stroke",
    );

    paint([A]);
    paint([B]);
    paint([C]);

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(0);

    store.getState().commitEditTransaction();

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(1);

    store.getState().undoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("groups separate object updates into one entry", () => {
    const { store, place } = createContext();

    store.getState().beginEditTransaction(
      "Object stroke",
    );

    place([A]);
    place([B]);
    place([C]);

    store.getState().commitEditTransaction();

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(1);
  });

  it("cancels a transaction and restores the original state", () => {
    const { store, paint } = createContext();

    const before = store.getState().encounter;

    store.getState().beginEditTransaction(
      "Paint stroke",
    );

    paint([A, B, C]);

    store.getState().cancelEditTransaction();

    expect(store.getState().encounter).toBe(before);

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(0);

    expect(
      store.getState().editorHistory.transaction,
    ).toBeNull();
  });

  it("does not record an empty transaction", () => {
    const { store } = createContext();

    store.getState().beginEditTransaction("Empty");

    store.getState().commitEditTransaction();

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(0);
  });

  it("blocks undo during an active transaction", () => {
    const { store, paint } = createContext();

    paint([A]);

    store.getState().beginEditTransaction(
      "Second stroke",
    );

    paint([B]);

    const before = store.getState().encounter;

    store.getState().undoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("blocks redo during an active transaction", () => {
    const { store, paint } = createContext();

    paint([A]);

    store.getState().undoEdit();

    store.getState().beginEditTransaction(
      "Second stroke",
    );

    const before = store.getState().encounter;

    store.getState().redoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("finishes a pending stroke before adding a combatant", () => {
    const {
      store,
      paint,
      addCombatant,
    } = createContext();

    store.getState().beginEditTransaction(
      "Paint stroke",
    );

    paint();

    addCombatant();

    expect(
      store.getState().editorHistory.past.map(
        (entry) => entry.label,
      ),
    ).toEqual([
      "Paint stroke",
      "Add combatant",
    ]);

    expect(
      store.getState().editorHistory.transaction,
    ).toBeNull();
  });

  it("preserves redo history when a transaction is cancelled", () => {
    const { store, paint } = createContext();

    paint([A]);

    store.getState().undoEdit();

    store.getState().beginEditTransaction(
      "Temporary stroke",
    );

    paint([B]);

    store.getState().cancelEditTransaction();

    expect(
      canRedoEditorHistory(
        store.getState().editorHistory,
      ),
    ).toBe(true);
  });
});

describe("History lifecycle", () => {
  it("clears redo history after a new edit", () => {
    const { store, paint } = createContext();

    paint([A]);

    store.getState().undoEdit();

    paint([B]);

    expect(
      canRedoEditorHistory(
        store.getState().editorHistory,
      ),
    ).toBe(false);
  });

  it("clears history when creating a battlefield", () => {
    const { store, paint } = createContext();

    paint();

    store.getState().createBattlefield({
      name: "Replacement",
      columns: 5,
      rows: 5,
    });

    expect(
      store.getState().editorHistory.past,
    ).toEqual([]);
  });

  it("clears history when loading an encounter", () => {
    const { store, paint } = createContext();

    paint();

    const encounter = store.getState().encounter;

    store.getState().loadEncounter(encounter);

    expect(
      store.getState().editorHistory.past,
    ).toEqual([]);

    expect(store.getState().mode).toBe("combat");
  });

  it("clears history when resetting the warehouse", () => {
    const { store, paint } = createContext();

    paint();

    store.getState().resetDevelopmentEncounter();

    expect(
      store.getState().editorHistory.past,
    ).toEqual([]);
  });

  it("clears history explicitly without changing the encounter", () => {
    const { store, paint } = createContext();

    paint();

    const before = store.getState().encounter;

    store.getState().clearEditHistory();

    expect(store.getState().encounter).toBe(before);

    expect(
      store.getState().editorHistory.past,
    ).toEqual([]);
  });

  it("preserves history when selecting the current mode", () => {
    const { store, paint } = createContext();

    paint();

    store.getState().setMode("edit");

    expect(
      store.getState().editorHistory.past,
    ).toHaveLength(1);
  });
});

describe("Combat isolation", () => {
  it("clears history when entering Combat mode", () => {
    const { store, paint } = createContext();

    paint();

    store.getState().setMode("combat");

    expect(
      canUndoEditorHistory(
        store.getState().editorHistory,
      ),
    ).toBe(false);
  });

  it("preserves completed edits when entering Combat mode", () => {
    const { store, paint } = createContext();

    paint();

    const before = store.getState().encounter;

    store.getState().setMode("combat");

    expect(store.getState().encounter).toBe(before);
  });

  it("preserves visible edits but clears pending transactions", () => {
    const { store, paint } = createContext();

    store.getState().beginEditTransaction(
      "Pending stroke",
    );

    paint();

    const before = store.getState().encounter;

    store.getState().setMode("combat");

    expect(store.getState().encounter).toBe(before);

    expect(
      store.getState().editorHistory.transaction,
    ).toBeNull();
  });

  it("does not allow undo in Combat mode", () => {
    const { store, paint } = createContext();

    paint();

    store.getState().setMode("combat");

    const before = store.getState().encounter;

    store.getState().undoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("does not allow redo in Combat mode", () => {
    const { store, paint } = createContext();

    paint();

    store.getState().undoEdit();
    store.getState().setMode("combat");

    const before = store.getState().encounter;

    store.getState().redoEdit();

    expect(store.getState().encounter).toBe(before);
  });

  it("rejects starting transactions in Combat mode", () => {
    const store = createEncounterStore();

    expect(() =>
      store.getState().beginEditTransaction(
        "Invalid",
      ),
    ).toThrow();
  });

  it("does not restore old history when returning to Edit mode", () => {
    const { store, paint } = createContext();

    paint();

    store.getState().setMode("combat");
    store.getState().setMode("edit");

    expect(
      store.getState().editorHistory.past,
    ).toEqual([]);

    expect(
      store.getState().editorHistory.future,
    ).toEqual([]);
  });
});
