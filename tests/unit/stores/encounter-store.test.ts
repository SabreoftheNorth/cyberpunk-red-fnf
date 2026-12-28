
import { describe, expect, it } from "vitest";

import {
  createEncounterStore,
} from "../../../src/stores/encounter-store";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

describe("Encounter store", () => {
  it("initializes with the development encounter", () => {
    const store = createEncounterStore();

    expect(
      store.getState().encounter.combatants,
    ).toHaveLength(4);

    expect(store.getState().mode).toBe("combat");
  });

  it("clones the initial encounter", () => {
    const { encounter } = createCombatStateFixture();

    const store = createEncounterStore(encounter);

    expect(store.getState().encounter).toEqual(
      encounter,
    );

    expect(store.getState().encounter).not.toBe(
      encounter,
    );

    expect(
      store.getState().encounter.battlefield,
    ).not.toBe(encounter.battlefield);
  });

  it("switches between workspace modes", () => {
    const store = createEncounterStore();

    store.getState().setMode("edit");

    expect(store.getState().mode).toBe("edit");

    store.getState().setMode("combat");

    expect(store.getState().mode).toBe("combat");
  });

  it("does not change encounter data when switching modes", () => {
    const store = createEncounterStore();

    const before = store.getState().encounter;
    const snapshot = structuredClone(before);

    store.getState().setMode("edit");

    expect(store.getState().encounter).toBe(before);

    expect(store.getState().encounter).toEqual(
      snapshot,
    );
  });

  it("loads an independent encounter snapshot", () => {
    const store = createEncounterStore();

    const { encounter } = createCombatStateFixture();

    store.getState().setMode("edit");
    store.getState().loadEncounter(encounter);

    expect(store.getState().encounter).toEqual(
      encounter,
    );

    expect(store.getState().encounter).not.toBe(
      encounter,
    );

    expect(store.getState().mode).toBe("combat");
  });

  it("resets the development encounter", () => {
    const store = createEncounterStore();

    const before = store.getState().encounter;

    store.getState().setMode("edit");

    store.getState().resetDevelopmentEncounter();

    expect(store.getState().mode).toBe("combat");

    expect(store.getState().encounter).not.toBe(
      before,
    );

    expect(
      store.getState().encounter.combatants,
    ).toHaveLength(4);
  });

  it("keeps separate store instances independent", () => {
    const first = createEncounterStore();
    const second = createEncounterStore();

    first.getState().setMode("edit");

    expect(second.getState().mode).toBe("combat");

    expect(first.getState().encounter).not.toBe(
      second.getState().encounter,
    );
  });
});
