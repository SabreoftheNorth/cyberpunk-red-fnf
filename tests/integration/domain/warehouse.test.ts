
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createWarehouseFixture,
} from "../../../src/domain/fixtures";

import type {
  FactoryContext,
} from "../../../src/domain/factories";

import {
  serializeEncounter,
  inspectEncounterExport,
  ENCOUNTER_FILE_FORMAT,
} from "../../../src/domain/serialization";

function createTestContext(): FactoryContext {
  let sequence = 0;

  return {
    generateId: () => `warehouse-${++sequence}`,

    now: () => "2045-01-01T00:00:00.000Z",
  };
}

function makeFixture() {
  return createWarehouseFixture(
    createTestContext(),
  );
}

describe("Warehouse encounter integration", () => {
  it("creates four deployed combatants", () => {
    const { encounter } = makeFixture();

    expect(encounter.combatants).toHaveLength(4);

    expect(
      encounter.combatants.every(
        (combatant) =>
          combatant.participation === "deployed",
      ),
    ).toBe(true);
  });

  it("creates a 15 by 12 battlefield", () => {
    const { encounter } = makeFixture();

    expect(
      encounter.battlefield.grid.dimensions,
    ).toEqual({
      columns: 15,
      rows: 12,
    });
  });

  it("links all combatants to the encounter", () => {
    const { encounter } = makeFixture();

    for (const combatant of encounter.combatants) {
      expect(combatant.encounterId)
        .toBe(encounter.id);
    }
  });

  it("assigns unique combatant IDs", () => {
    const { encounter } = makeFixture();

    const ids = encounter.combatants.map(
      (combatant) => combatant.id,
    );

    expect(new Set(ids).size).toBe(4);
  });

  it("assigns unique equipment instance IDs", () => {
    const { encounter } = makeFixture();

    const ids = encounter.combatants.flatMap(
      (combatant) => [
        ...combatant.inventory.weapons.map(
          (weapon) => weapon.id,
        ),

        ...combatant.inventory.armor.map(
          (armor) => armor.id,
        ),
      ],
    );

    expect(ids).toHaveLength(8);

    expect(new Set(ids).size).toBe(8);
  });

  it("preserves active weapon references", () => {
    const { encounter } = makeFixture();

    for (const combatant of encounter.combatants) {
      expect(
        combatant.loadout.activeWeaponId,
      ).toBe(
        combatant.inventory.weapons[0]?.id,
      );
    }
  });

  it("keeps combatant health independent", () => {
    const { encounter } = makeFixture();

    const first = encounter.combatants[0]!;
    const second = encounter.combatants[1]!;

    first.health.hitPoints.current = 10;

    expect(second.health.hitPoints.current)
      .toBe(35);
  });

  it("keeps equipment state independent", () => {
    const { encounter } = makeFixture();

    const first =
      encounter.combatants[0]!.inventory.armor[0]!;

    const second =
      encounter.combatants[1]!.inventory.armor[0]!;

    first.currentSP = 5;

    expect(second.currentSP).toBe(11);
  });

  it("preserves the initial snapshot", () => {
    const {
      encounter,
      initialSnapshot,
    } = makeFixture();

    encounter.combatants[0]!
      .health.hitPoints.current = 10;

    expect(
      initialSnapshot.state.combatants[0]!
        .health.hitPoints.current,
    ).toBe(35);
  });

  it("links history to the initial snapshot", () => {
    const {
      initialSnapshot,
      history,
    } = makeFixture();

    expect(history.currentSnapshotId)
      .toBe(initialSnapshot.id);

    expect(history.initialSnapshotId)
      .toBe(initialSnapshot.id);

    expect(history.cursor).toBe(0);
  });

  it("generates deterministic test fixtures", () => {
    expect(makeFixture()).toEqual(makeFixture());
  });
});

describe("Encounter JSON serialization", () => {
  it("exports the correct file format", () => {
    const { encounter } = makeFixture();

    const document = JSON.parse(
      serializeEncounter(encounter),
    );

    expect(document.format)
      .toBe(ENCOUNTER_FILE_FORMAT);

    expect(document.formatVersion).toBe(1);
  });

  it("preserves all encounter data", () => {
    const { encounter } = makeFixture();

    const json = serializeEncounter(
      encounter,
      "2045-01-01T00:00:00.000Z",
    );

    const restored = inspectEncounterExport(json);

    expect(restored).toEqual({
      format: ENCOUNTER_FILE_FORMAT,

      formatVersion: 1,

      exportedAt:
        "2045-01-01T00:00:00.000Z",

      encounter,
    });
  });

  it("preserves Unicode character names", () => {
    const { encounter } = makeFixture();

    const json = serializeEncounter(encounter);

    expect(json).toContain("Vilde Østenstad");
  });

  it("rejects malformed JSON", () => {
    expect(
      () => inspectEncounterExport("{broken"),
    ).toThrow("Invalid encounter JSON");
  });

  it("rejects unsupported format versions", () => {
    const { encounter } = makeFixture();

    const document = JSON.parse(
      serializeEncounter(encounter),
    );

    document.formatVersion = 999;

    expect(
      () => inspectEncounterExport(
        JSON.stringify(document),
      ),
    ).toThrow();
  });

  it("rejects invalid battlefield dimensions", () => {
    const { encounter } = makeFixture();

    encounter.battlefield.grid.dimensions.columns = 0;

    expect(
      () => inspectEncounterExport(
        serializeEncounter(encounter),
      ),
    ).toThrow();
  });

  it("rejects mismatched battlefield ownership", () => {
    const { encounter } = makeFixture();

    encounter.battlefield.encounterId =
      "wrong-encounter";

    expect(
      () => inspectEncounterExport(
        serializeEncounter(encounter),
      ),
    ).toThrow("Battlefield encounter ID mismatch");
  });

  it("rejects mismatched combatant ownership", () => {
    const { encounter } = makeFixture();

    encounter.combatants[0]!.encounterId =
      "wrong-encounter";

    expect(
      () => inspectEncounterExport(
        serializeEncounter(encounter),
      ),
    ).toThrow("Combatant encounter ID mismatch");
  });
});
