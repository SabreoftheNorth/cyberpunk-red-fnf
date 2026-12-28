
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  createEncounterStore,
} from "../../../src/stores/encounter-store";

import {
  createBattlefieldFilename,
  exportBattlefieldFile,
  importBattlefieldFile,
} from "../../../src/features/editor/battlefield-files";

describe("Battlefield filenames", () => {
  it("creates a readable filename", () => {
    expect(
      createBattlefieldFilename(
        "Corporate Office",
      ),
    ).toBe(
      "corporate-office.battlefield.json",
    );
  });

  it("removes unsafe filename characters", () => {
    expect(
      createBattlefieldFilename(
        "Night City / Warehouse: 01",
      ),
    ).toBe(
      "night-city-warehouse-01.battlefield.json",
    );
  });

  it("normalizes accented characters", () => {
    expect(
      createBattlefieldFilename("Café"),
    ).toBe("cafe.battlefield.json");
  });

  it("uses a fallback for empty names", () => {
    expect(
      createBattlefieldFilename(""),
    ).toBe(
      "battlefield.battlefield.json",
    );
  });

  it("uses a fallback for punctuation-only names", () => {
    expect(
      createBattlefieldFilename("!!!"),
    ).toBe(
      "battlefield.battlefield.json",
    );
  });

  it("limits the filename length", () => {
    expect(
      createBattlefieldFilename(
        "a".repeat(200),
      ),
    ).toBe(
      "a".repeat(80) +
      ".battlefield.json",
    );
  });
});

describe("Battlefield file operations", () => {
  it("exports a battlefield file", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const file =
      exportBattlefieldFile(encounter);

    expect(file.filename)
      .toMatch(/\.battlefield\.json$/);

    expect(file.json).toBeTruthy();
  });

  it("imports a fresh encounter", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const file =
      exportBattlefieldFile(encounter);

    const imported =
      importBattlefieldFile(file.json);

    expect(imported.encounter.id)
      .not.toBe(encounter.id);

    expect(imported.encounter.status)
      .toBe("preparation");
  });

  it("preserves battlefield dimensions", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const imported = importBattlefieldFile(
      exportBattlefieldFile(encounter).json,
    );

    expect(
      imported.encounter.battlefield.grid,
    ).toEqual(
      encounter.battlefield.grid,
    );
  });

  it("preserves terrain layout", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const imported = importBattlefieldFile(
      exportBattlefieldFile(encounter).json,
    );

    expect(
      imported.encounter.battlefield.terrain,
    ).toEqual(
      encounter.battlefield.terrain,
    );
  });

  it("preserves object count", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const imported = importBattlefieldFile(
      exportBattlefieldFile(encounter).json,
    );

    expect(
      imported.encounter.battlefield
        .objectLayer.objects,
    ).toHaveLength(
      encounter.battlefield
        .objectLayer.objects.length,
    );
  });

  it("does not carry over combatants", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const imported = importBattlefieldFile(
      exportBattlefieldFile(encounter).json,
    );

    expect(
      imported.encounter.combatants,
    ).toEqual([]);
  });

  it("creates independent instances on repeated imports", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const file =
      exportBattlefieldFile(encounter);

    const first =
      importBattlefieldFile(file.json);

    const second =
      importBattlefieldFile(file.json);

    expect(first.encounter.id)
      .not.toBe(second.encounter.id);

    expect(
      first.encounter.battlefield.id,
    ).not.toBe(
      second.encounter.battlefield.id,
    );
  });

  it("rejects invalid battlefield files", () => {
    expect(() =>
      importBattlefieldFile("{}"),
    ).toThrow();
  });

  it("does not mutate the source encounter", () => {
    const encounter =
      createCombatStateFixture().encounter;

    const before = structuredClone(encounter);

    exportBattlefieldFile(encounter);

    expect(encounter).toEqual(before);
  });

  it("can load an imported battlefield in Edit mode", () => {
    const store = createEncounterStore();

    const file = exportBattlefieldFile(
      store.getState().encounter,
    );

    const imported =
      importBattlefieldFile(file.json);

    store.getState().loadEncounter(
      imported.encounter,
    );

    store.getState().setMode("edit");

    expect(store.getState().mode)
      .toBe("edit");

    expect(
      store.getState().encounter.status,
    ).toBe("preparation");

    expect(
      store.getState().editorHistory.past,
    ).toEqual([]);

    expect(
      store.getState().editorHistory.future,
    ).toEqual([]);
  });
});
