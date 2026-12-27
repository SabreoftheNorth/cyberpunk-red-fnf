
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
  validateEncounter,
  ValidationCollector,
} from "../../../src/domain/validation";

function makeEncounter() {
  let sequence = 0;

  const context: FactoryContext = {
    generateId: () => `validation-${++sequence}`,

    now: () => "2045-01-01T00:00:00.000Z",
  };

  return createWarehouseFixture(
    context,
  ).encounter;
}

describe("Validation collector", () => {
  it("accepts an empty validation result", () => {
    const collector =
      new ValidationCollector();

    expect(collector.result()).toEqual({
      valid: true,
      issues: [],
      errorCount: 0,
      warningCount: 0,
    });
  });

  it("marks errors as invalid", () => {
    const collector =
      new ValidationCollector();

    collector.error(
      "TEST_ERROR",
      "test",
      "Example error.",
    );

    const result = collector.result();

    expect(result.valid).toBe(false);
    expect(result.errorCount).toBe(1);
  });

  it("allows warnings without invalidating state", () => {
    const collector =
      new ValidationCollector();

    collector.warning(
      "TEST_WARNING",
      "test",
      "Example warning.",
    );

    const result = collector.result();

    expect(result.valid).toBe(true);
    expect(result.warningCount).toBe(1);
  });

  it("can suppress warnings", () => {
    const collector =
      new ValidationCollector({
        includeWarnings: false,
      });

    collector.warning(
      "TEST_WARNING",
      "test",
      "Example warning.",
    );

    expect(
      collector.result().issues,
    ).toHaveLength(0);
  });

  it("merges independent validation results", () => {
    const first =
      new ValidationCollector();

    const second =
      new ValidationCollector();

    first.error(
      "FIRST",
      "first",
      "First error.",
    );

    second.warning(
      "SECOND",
      "second",
      "Second warning.",
    );

    first.merge(second.result());

    expect(first.result()).toMatchObject({
      valid: false,
      errorCount: 1,
      warningCount: 1,
    });
  });

  it("isolates returned validation issues", () => {
    const collector =
      new ValidationCollector();

    collector.error(
      "ORIGINAL",
      "test",
      "Original error.",
    );

    const result = collector.result();

    result.issues[0]!.code = "MODIFIED";

    expect(
      collector.result().issues[0]?.code,
    ).toBe("ORIGINAL");
  });
});

describe("Encounter domain invariants", () => {
  it("accepts the complete Warehouse encounter", () => {
    const encounter = makeEncounter();

    expect(
      validateEncounter(encounter),
    ).toEqual({
      valid: true,
      issues: [],
      errorCount: 0,
      warningCount: 0,
    });
  });

  it("rejects an empty encounter name", () => {
    const encounter = makeEncounter();

    encounter.name = " ";

    const result = validateEncounter(encounter);

    expect(result.valid).toBe(false);

    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "ENCOUNTER_EMPTY_NAME",
        path: "name",
      }),
    );
  });

  it("rejects unsupported schema versions", () => {
    const encounter = makeEncounter();

    encounter.schemaVersion = 999;

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "ENCOUNTER_SCHEMA_VERSION",
      }),
    );
  });

  it("rejects incorrect battlefield ownership", () => {
    const encounter = makeEncounter();

    encounter.battlefield.encounterId =
      "unknown-encounter";

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "BATTLEFIELD_OWNER_MISMATCH",
      }),
    );
  });

  it("rejects duplicate combatant IDs", () => {
    const encounter = makeEncounter();

    encounter.combatants[1]!.id =
      encounter.combatants[0]!.id;

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_DUPLICATE_ID",
        path: "combatants[1].id",
      }),
    );
  });

  it("rejects incorrect combatant ownership", () => {
    const encounter = makeEncounter();

    encounter.combatants[0]!.encounterId =
      "unknown-encounter";

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_OWNER_MISMATCH",
      }),
    );
  });

  it("rejects unknown combatant factions", () => {
    const encounter = makeEncounter();

    encounter.combatants[0]!.factionId =
      "unknown-faction";

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_UNKNOWN_FACTION",
      }),
    );
  });

  it("rejects duplicate faction IDs", () => {
    const encounter = makeEncounter();

    encounter.factions.factions.push({
      ...encounter.factions.factions[0]!,
    });

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "FACTION_DUPLICATE_ID",
      }),
    );
  });

  it("rejects unknown faction relationship targets", () => {
    const encounter = makeEncounter();

    encounter.factions.relationships[0]!
      .toFactionId = "unknown-faction";

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code:
          "FACTION_RELATIONSHIP_UNKNOWN_TARGET",
      }),
    );
  });

  it("rejects duplicate faction relationships", () => {
    const encounter = makeEncounter();

    encounter.factions.relationships.push({
      ...encounter.factions.relationships[0]!,
    });

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "FACTION_DUPLICATE_RELATIONSHIP",
      }),
    );
  });

  it("allows asymmetric faction relationships", () => {
    const encounter = makeEncounter();

    encounter.factions.relationships.pop();

    expect(
      validateEncounter(encounter).valid,
    ).toBe(true);
  });

  it("rejects negative combat clock counters", () => {
    const encounter = makeEncounter();

    encounter.combat.clock.roundNumber = -1;

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "CLOCK_INVALID_COUNTER",
      }),
    );
  });

  it("rejects inconsistent completed rounds", () => {
    const encounter = makeEncounter();

    encounter.combat.clock.roundNumber = 2;
    encounter.combat.clock.completedRounds = 3;

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "CLOCK_INCONSISTENT_ROUNDS",
      }),
    );
  });

  it("rejects unknown initiative combatants", () => {
    const encounter = makeEncounter();

    encounter.combat.initiative.entries.push({
      combatantId: "unknown-combatant",
      initialRoll: null,
      initiativeValue: 10,
      tieBreakRolls: [],
      joinedAtRound: 1,
      enabled: true,
    });

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "INITIATIVE_UNKNOWN_COMBATANT",
      }),
    );
  });

  it("rejects duplicate initiative entries", () => {
    const encounter = makeEncounter();

    const entry = {
      combatantId: encounter.combatants[0]!.id,
      initialRoll: null,
      initiativeValue: 10,
      tieBreakRolls: [],
      joinedAtRound: 1,
      enabled: true,
    };

    encounter.combat.initiative.entries.push(
      entry,
      { ...entry },
    );

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "INITIATIVE_DUPLICATE_COMBATANT",
      }),
    );
  });

  it("rejects unknown active combatants", () => {
    const encounter = makeEncounter();

    encounter.combat.initiative.activeCombatantId =
      "unknown-combatant";

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code:
          "INITIATIVE_UNKNOWN_ACTIVE_COMBATANT",
      }),
    );
  });

  it("rejects disabled active initiative entries", () => {
    const encounter = makeEncounter();

    const combatantId =
      encounter.combatants[0]!.id;

    encounter.combat.initiative.entries.push({
      combatantId,
      initialRoll: null,
      initiativeValue: 10,
      tieBreakRolls: [],
      joinedAtRound: 1,
      enabled: false,
    });

    encounter.combat.initiative.activeCombatantId =
      combatantId;

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "INITIATIVE_ACTIVE_ENTRY_DISABLED",
      }),
    );
  });

  it("rejects completed encounters without conclusions", () => {
    const encounter = makeEncounter();

    encounter.status = "completed";
    encounter.conclusion = null;

    expect(
      validateEncounter(encounter).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "ENCOUNTER_MISSING_CONCLUSION",
      }),
    );
  });

  it("allows empty preparation encounters with a warning", () => {
    const encounter = makeEncounter();

    encounter.combatants = [];

    const result = validateEncounter(encounter);

    expect(result.valid).toBe(true);
    expect(result.warningCount).toBe(1);
  });

  it("collects multiple errors in one report", () => {
    const encounter = makeEncounter();

    encounter.name = "";

    encounter.battlefield.encounterId =
      "wrong-owner";

    encounter.combatants[0]!.factionId =
      "unknown-faction";

    const result = validateEncounter(encounter);

    expect(result.valid).toBe(false);
    expect(result.errorCount).toBe(3);
  });

  it("does not mutate encounter state", () => {
    const encounter = makeEncounter();

    const before = structuredClone(encounter);

    validateEncounter(encounter);

    expect(encounter).toEqual(before);
  });

  it("enforces integrity even in Sandbox mode", () => {
    const encounter = makeEncounter();

    encounter.settings.ruleMode = "sandbox";

    encounter.combatants[1]!.id =
      encounter.combatants[0]!.id;

    expect(
      validateEncounter(encounter).valid,
    ).toBe(false);
  });
});
