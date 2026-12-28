
import { describe, expect, it } from "vitest";

import {
  createBlankEncounter,
  validateNewBattlefield,
} from "../../../src/features/editor/battlefield-editor";

import {
  createEncounterStore,
} from "../../../src/stores/encounter-store";

import {
  WAREHOUSE_FLOOR_ID,
} from "../../../src/domain/fixtures/warehouse-content";

const VALID_INPUT = {
  name: "Watson Back Alley",
  columns: 20,
  rows: 15,
};

describe("Battlefield creation", () => {
  it("accepts valid battlefield input", () => {
    expect(
      validateNewBattlefield(VALID_INPUT),
    ).toEqual([]);
  });

  it("creates an encounter in preparation status", () => {
    const encounter =
      createBlankEncounter(VALID_INPUT);

    expect(encounter.status).toBe("preparation");

    expect(encounter.name).toBe(
      "Watson Back Alley",
    );

    expect(encounter.battlefield.name).toBe(
      "Watson Back Alley",
    );
  });

  it("uses the requested dimensions", () => {
    const encounter =
      createBlankEncounter(VALID_INPUT);

    expect(
      encounter.battlefield.grid.dimensions,
    ).toEqual({
      columns: 20,
      rows: 15,
    });
  });

  it("preserves the official grid scale", () => {
    const encounter =
      createBlankEncounter(VALID_INPUT);

    expect(
      encounter.battlefield.grid.cellSize,
    ).toBe(2);
  });

  it("creates an empty battlefield", () => {
    const encounter =
      createBlankEncounter(VALID_INPUT);

    expect(encounter.combatants).toEqual([]);

    expect(
      encounter.battlefield.terrain.tiles,
    ).toEqual([]);

    expect(
      encounter.battlefield.objectLayer.objects,
    ).toEqual([]);

    expect(
      encounter.battlefield.terrain
        .defaultTerrainDefinitionId,
    ).toBe(WAREHOUSE_FLOOR_ID);
  });

  it("does not initialize combat", () => {
    const encounter =
      createBlankEncounter(VALID_INPUT);

    expect(
      encounter.combat.initiative.status,
    ).toBe("uninitialized");

    expect(
      encounter.combat.initiative.entries,
    ).toEqual([]);

    expect(
      encounter.combat.initiative.activeCombatantId,
    ).toBeNull();

    expect(
      encounter.combat.currentTurn,
    ).toBeNull();

    expect(
      encounter.combat.clock.roundNumber,
    ).toBe(0);
  });

  it("trims the battlefield name", () => {
    const encounter = createBlankEncounter({
      ...VALID_INPUT,
      name: "  Night City Street  ",
    });

    expect(encounter.name).toBe(
      "Night City Street",
    );
  });

  it("rejects blank names", () => {
    expect(() =>
      createBlankEncounter({
        ...VALID_INPUT,
        name: "   ",
      }),
    ).toThrow(RangeError);
  });

  it("rejects excessively long names", () => {
    expect(() =>
      createBlankEncounter({
        ...VALID_INPUT,
        name: "a".repeat(81),
      }),
    ).toThrow(RangeError);
  });

  it.each([
    0,
    -1,
    1.5,
    101,
    NaN,
    Infinity,
  ])("rejects invalid columns: %s", (columns) => {
    expect(() =>
      createBlankEncounter({
        ...VALID_INPUT,
        columns,
      }),
    ).toThrow(RangeError);
  });

  it("rejects invalid rows", () => {
    expect(() =>
      createBlankEncounter({
        ...VALID_INPUT,
        rows: 0,
      }),
    ).toThrow(RangeError);
  });

  it("accepts minimum and maximum dimensions", () => {
    expect(
      validateNewBattlefield({
        ...VALID_INPUT,
        columns: 1,
        rows: 100,
      }),
    ).toEqual([]);
  });

  it("generates independent encounter identities", () => {
    const first =
      createBlankEncounter(VALID_INPUT);

    const second =
      createBlankEncounter(VALID_INPUT);

    expect(first.id).not.toBe(second.id);

    expect(first.battlefield.id).not.toBe(
      second.battlefield.id,
    );

    expect(
      first.battlefield.encounterId,
    ).toBe(first.id);
  });
});

describe("Battlefield creation store integration", () => {
  it("rejects creation in Combat mode", () => {
    const store = createEncounterStore();

    const before = store.getState().encounter;

    expect(() =>
      store.getState().createBattlefield(VALID_INPUT),
    ).toThrow("Edit mode");

    expect(
      store.getState().encounter,
    ).toBe(before);
  });

  it("creates a new battlefield in Edit mode", () => {
    const store = createEncounterStore();

    store.getState().setMode("edit");

    store.getState().createBattlefield(VALID_INPUT);

    expect(store.getState().mode).toBe("edit");

    expect(
      store.getState().encounter.name,
    ).toBe("Watson Back Alley");

    expect(
      store.getState().encounter.combatants,
    ).toEqual([]);
  });

  it("preserves the old encounter on validation failure", () => {
    const store = createEncounterStore();

    store.getState().setMode("edit");

    const before = store.getState().encounter;

    expect(() =>
      store.getState().createBattlefield({
        ...VALID_INPUT,
        columns: -1,
      }),
    ).toThrow(RangeError);

    expect(
      store.getState().encounter,
    ).toBe(before);

    expect(store.getState().mode).toBe("edit");
  });

  it("does not mutate the previous encounter", () => {
    const store = createEncounterStore();

    const previous = store.getState().encounter;

    const snapshot = structuredClone(previous);

    store.getState().setMode("edit");

    store.getState().createBattlefield(VALID_INPUT);

    expect(previous).toEqual(snapshot);
  });

  it("can restore the development encounter", () => {
    const store = createEncounterStore();

    store.getState().setMode("edit");

    store.getState().createBattlefield(VALID_INPUT);

    store.getState().resetDevelopmentEncounter();

    expect(
      store.getState().encounter.combatants,
    ).toHaveLength(4);

    expect(store.getState().mode).toBe("combat");
  });
});
