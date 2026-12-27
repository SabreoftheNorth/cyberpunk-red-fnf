
import { describe, expect, it } from "vitest";

import type {
  Encounter,
} from "../../../src/domain/models";

import {
  createWarehouseFixture,
  createCombatStateFixture,
  createHeldActionFixture,
  createOngoingTaskFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  serializeEncounter,
  inspectEncounterExport,
  safeImportEncounter,
  importEncounter,
  ENCOUNTER_FILE_FORMAT,
  ENCOUNTER_FILE_VERSION,
} from "../../../src/domain/serialization";

import type {
  EncounterImportFailureStage,
  EncounterExportDocument,
} from "../../../src/domain/serialization";

const TEST_TIMESTAMP =
  "2045-01-01T00:00:00.000Z";

function setup() {
  return createWarehouseFixture().encounter;
}

function createDocument(): EncounterExportDocument {
  return {
    format: ENCOUNTER_FILE_FORMAT,

    formatVersion: ENCOUNTER_FILE_VERSION,

    exportedAt: TEST_TIMESTAMP,

    encounter: setup(),
  };
}

function expectFailure(
  json: string,
  stage: EncounterImportFailureStage,
  catalog = false,
) {
  const result = safeImportEncounter(
    json,
    catalog
      ? { catalog: WAREHOUSE_CONTENT }
      : {},
  );

  expect(result.success).toBe(false);

  if (result.success) {
    throw new Error(
      "Expected encounter import failure.",
    );
  }

  expect(result.stage).toBe(stage);

  expect(result.issues.length)
    .toBeGreaterThan(0);

  return result;
}

// ==================================================
// SUCCESSFUL IMPORTS — 10 TESTS
// ==================================================

describe("Successful encounter imports", () => {
  it("imports the Warehouse encounter", () => {
    const encounter = setup();

    const result = safeImportEncounter(
      serializeEncounter(encounter),
    );

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.encounter)
        .toEqual(encounter);

      expect(result.validation.valid)
        .toBe(true);
    }
  });

  it("returns a correctly typed encounter", () => {
    const encounter = setup();

    const imported: Encounter =
      importEncounter(
        serializeEncounter(encounter),
      );

    expect(imported).toEqual(encounter);
  });

  it("preserves export metadata", () => {
    const document = createDocument();

    const result = safeImportEncounter(
      JSON.stringify(document),
    );

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.document)
        .toEqual(document);
    }
  });

  it("preserves Unicode character names", () => {
    const encounter = importEncounter(
      serializeEncounter(setup()),
    );

    expect(
      encounter.combatants[0]!.identity.name,
    ).toBe("Vilde Østenstad");
  });

  it("imports encounters with a catalog", () => {
    const encounter = setup();

    expect(
      safeImportEncounter(
        serializeEncounter(encounter),
        {
          catalog: WAREHOUSE_CONTENT,
        },
      ).success,
    ).toBe(true);
  });

  it("imports active combat encounters", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      importEncounter(
        serializeEncounter(encounter),
      ),
    ).toEqual(encounter);
  });

  it("imports held action state", () => {
    const { encounter } =
      createHeldActionFixture();

    expect(
      importEncounter(
        serializeEncounter(encounter),
      ),
    ).toEqual(encounter);
  });

  it("imports ongoing task state", () => {
    const { encounter } =
      createOngoingTaskFixture();

    expect(
      importEncounter(
        serializeEncounter(encounter),
      ),
    ).toEqual(encounter);
  });

  it("imports custom positive grid sizes", () => {
    const encounter = setup();

    encounter.battlefield.grid.cellSize = 1;

    const imported = importEncounter(
      serializeEncounter(encounter),
    );

    expect(
      imported.battlefield.grid.cellSize,
    ).toBe(1);
  });

  it("preserves completed encounter state", () => {
    const encounter = setup();

    encounter.status = "completed";

    encounter.conclusion = {
      outcome: "victory",

      concludedAt: TEST_TIMESTAMP,

      summary: "Synthetic test conclusion",
    };

    expect(
      importEncounter(
        serializeEncounter(encounter),
      ),
    ).toEqual(encounter);
  });
});

// ==================================================
// JSON PARSING — 4 TESTS
// ==================================================

describe("JSON parsing failures", () => {
  it.each([
    "",
    "{broken",
    '{"unfinished":',
    "not-json",
  ])("rejects malformed JSON: %s", (json) => {
    const result = expectFailure(
      json,
      "json",
    );

    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "IMPORT_INVALID_JSON",
      }),
    );
  });
});

// ==================================================
// DOCUMENT SCHEMA — 12 TESTS
// ==================================================

describe("Document schema failures", () => {
  it.each([
    "null",
    "[]",
    "42",
    '"encounter"',
  ])("rejects invalid root values: %s", (json) => {
    expectFailure(json, "schema");
  });

  it("rejects unsupported file formats", () => {
    const document = {
      ...createDocument(),
      format: "other-format",
    };

    expectFailure(
      JSON.stringify(document),
      "schema",
    );
  });

  it("rejects unsupported file versions", () => {
    const document = createDocument();

    document.formatVersion = 999;

    expectFailure(
      JSON.stringify(document),
      "schema",
    );
  });

  it("rejects unsupported domain versions", () => {
    const document = createDocument();

    document.encounter.schemaVersion = 999;

    expectFailure(
      JSON.stringify(document),
      "schema",
    );
  });

  it("rejects unsupported metadata versions", () => {
    const document = createDocument();

    document.encounter.metadata.schemaVersion =
      999;

    expectFailure(
      JSON.stringify(document),
      "schema",
    );
  });

  it("rejects invalid export timestamps", () => {
    const document = createDocument();

    document.exportedAt = "yesterday";

    expectFailure(
      JSON.stringify(document),
      "schema",
    );
  });

  it("rejects unsupported envelope properties", () => {
    const document = {
      ...createDocument(),
      unexpectedField: true,
    };

    expectFailure(
      JSON.stringify(document),
      "schema",
    );
  });

  it("rejects deeply nested malformed equipment", () => {
    const document = createDocument();

    document.encounter.combatants[0]!
      .inventory.weapons[0]!
      .loadedAmmo[0]!.quantity = -1;

    const result = expectFailure(
      JSON.stringify(document),
      "schema",
    );

    expect(
      result.issues.some(
        (issue) =>
          issue.path.includes("loadedAmmo"),
      ),
    ).toBe(true);
  });

  it("rejects missing combat state", () => {
    const document = createDocument();

    const {
      combat,
      ...incompleteEncounter
    } = document.encounter;

    expect(combat).toBeDefined();

    expectFailure(
      JSON.stringify({
        ...document,
        encounter: incompleteEncounter,
      }),
      "schema",
    );
  });
});

// ==================================================
// DOMAIN VALIDATION — 10 TESTS
// ==================================================

describe("Domain import failures", () => {
  it("rejects incorrect battlefield ownership", () => {
    const encounter = setup();

    encounter.battlefield.encounterId =
      "wrong-encounter";

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });

  it("rejects incorrect combatant ownership", () => {
    const encounter = setup();

    encounter.combatants[0]!.encounterId =
      "wrong-encounter";

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });

  it("rejects duplicate combatant IDs", () => {
    const encounter = setup();

    encounter.combatants[1]!.id =
      encounter.combatants[0]!.id;

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });

  it("rejects unknown factions", () => {
    const encounter = setup();

    encounter.combatants[0]!.factionId =
      "missing-faction";

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });

  it("rejects out-of-bounds combatants", () => {
    const encounter = setup();

    encounter.combatants[0]!.position = {
      x: 999,
      y: 999,
    };

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });

  it("rejects HP exceeding maximum HP", () => {
    const encounter = setup();

    const health =
      encounter.combatants[0]!.health;

    health.hitPoints.current =
      health.hitPoints.maximum + 1;

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });

  it("rejects unknown equipped weapons", () => {
    const encounter = setup();

    encounter.combatants[0]!
      .loadout.activeWeaponId =
        "missing-weapon";

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });

  it("rejects magazine overflow with a catalog", () => {
    const encounter = setup();

    encounter.combatants[0]!
      .inventory.weapons[0]!
      .loadedAmmo[0]!.quantity = 999;

    expectFailure(
      serializeEncounter(encounter),
      "domain",
      true,
    );
  });

  it("rejects unknown definitions with a catalog", () => {
    const encounter = setup();

    encounter.combatants[0]!
      .inventory.weapons[0]!.definitionId =
        "missing-definition";

    expectFailure(
      serializeEncounter(encounter),
      "domain",
      true,
    );
  });

  it("rejects completed encounters without conclusions", () => {
    const encounter = setup();

    encounter.status = "completed";

    encounter.conclusion = null;

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });
});

// ==================================================
// WARNINGS AND OPTIONAL CATALOG — 4 TESTS
// ==================================================

describe("Import options and warnings", () => {
  it("returns warnings without rejecting valid data", () => {
    const encounter = setup();

    encounter.combatants = [];

    const result = safeImportEncounter(
      serializeEncounter(encounter),
    );

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.warnings.length)
        .toBeGreaterThan(0);

      expect(
        result.warnings.every(
          (issue) =>
            issue.severity === "warning",
        ),
      ).toBe(true);
    }
  });

  it("supports warning suppression", () => {
    const encounter = setup();

    encounter.combatants = [];

    const result = safeImportEncounter(
      serializeEncounter(encounter),
      {
        includeWarnings: false,
      },
    );

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.warnings).toEqual([]);
    }
  });

  it("supports structural imports without a catalog", () => {
    const encounter = setup();

    encounter.combatants[0]!
      .inventory.weapons[0]!.definitionId =
        "external-definition";

    expect(
      safeImportEncounter(
        serializeEncounter(encounter),
      ).success,
    ).toBe(true);
  });

  it("does not suppress errors in sandbox mode", () => {
    const encounter = setup();

    encounter.settings.ruleMode = "sandbox";

    encounter.combatants[0]!
      .encounterId = "wrong-encounter";

    expectFailure(
      serializeEncounter(encounter),
      "domain",
    );
  });
});

// ==================================================
// COMPATIBILITY AND ISOLATION — 6 TESTS
// ==================================================

describe("Import compatibility and isolation", () => {
  it("preserves the legacy inspector return structure", () => {
    const document = createDocument();

    expect(
      inspectEncounterExport(
        JSON.stringify(document),
      ),
    ).toEqual(document);
  });

  it("preserves legacy battlefield ownership errors", () => {
    const encounter = setup();

    encounter.battlefield.encounterId =
      "wrong-encounter";

    expect(
      () => inspectEncounterExport(
        serializeEncounter(encounter),
      ),
    ).toThrow(
      "Battlefield encounter ID mismatch",
    );
  });

  it("preserves legacy combatant ownership errors", () => {
    const encounter = setup();

    encounter.combatants[0]!.encounterId =
      "wrong-encounter";

    expect(
      () => inspectEncounterExport(
        serializeEncounter(encounter),
      ),
    ).toThrow(
      "Combatant encounter ID mismatch",
    );
  });

  it("throws on invalid JSON using importEncounter", () => {
    expect(
      () => importEncounter("{broken"),
    ).toThrow("Invalid encounter JSON");
  });

  it("throws on domain failures using importEncounter", () => {
    const encounter = setup();

    encounter.battlefield.encounterId =
      "wrong-encounter";

    expect(
      () => importEncounter(
        serializeEncounter(encounter),
      ),
    ).toThrow(
      "Encounter failed domain validation",
    );
  });

  it("creates independent imported encounters", () => {
    const encounter = setup();

    const json = serializeEncounter(encounter);

    const first = importEncounter(json);

    const second = importEncounter(json);

    first.combatants[0]!
      .health.hitPoints.current = 1;

    expect(second).toEqual(encounter);

    expect(first).not.toEqual(second);
  });
});
