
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
  FactionSchema,
  FactionRelationshipSchema,
  FactionStateSchema,
  EncounterStatusSchema,
  EncounterSettingsSchema,
  EncounterNarrativeSchema,
  EncounterConclusionSchema,
  EncounterSchema,
  validateEncounter,
} from "../../../src/domain/validation";

function setup() {
  return createWarehouseFixture().encounter;
}

// ==================================================
// FACTIONS — 6 TESTS
// ==================================================

describe("Faction runtime schemas", () => {
  it("accepts Warehouse factions", () => {
    const encounter = setup();

    for (const faction of encounter.factions.factions) {
      expect(
        FactionSchema.parse(faction),
      ).toEqual(faction);
    }
  });

  it("rejects blank faction names", () => {
    expect(
      FactionSchema.safeParse({
        id: "test-faction",
        name: " ",
        color: "#ffffff",
      }).success,
    ).toBe(false);
  });

  it("accepts directional faction relationships", () => {
    const relationship = {
      fromFactionId: "faction-a",
      toFactionId: "faction-b",
      disposition: "hostile",
    };

    expect(
      FactionRelationshipSchema.parse(
        relationship,
      ),
    ).toEqual(relationship);
  });

  it("rejects unsupported dispositions", () => {
    expect(
      FactionRelationshipSchema.safeParse({
        fromFactionId: "faction-a",
        toFactionId: "faction-b",
        disposition: "unknown",
      }).success,
    ).toBe(false);
  });

  it("accepts complete faction state", () => {
    const { factions } = setup();

    expect(
      FactionStateSchema.parse(factions),
    ).toEqual(factions);
  });

  it("accepts encounters without factions", () => {
    expect(
      FactionStateSchema.safeParse({
        factions: [],
        relationships: [],
      }).success,
    ).toBe(true);
  });
});

// ==================================================
// SETTINGS AND LIFECYCLE — 8 TESTS
// ==================================================

describe("Encounter settings and lifecycle schemas", () => {
  it("accepts default encounter settings", () => {
    const { settings } = setup();

    expect(
      EncounterSettingsSchema.parse(settings),
    ).toEqual(settings);
  });

  it.each([
    "strict",
    "assisted",
    "sandbox",
  ])("accepts %s rule mode", (ruleMode) => {
    expect(
      EncounterSettingsSchema.safeParse({
        ...setup().settings,
        ruleMode,
      }).success,
    ).toBe(true);
  });

  it("rejects unsupported rule modes", () => {
    expect(
      EncounterSettingsSchema.safeParse({
        ...setup().settings,
        ruleMode: "hardcore",
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported dice modes", () => {
    expect(
      EncounterSettingsSchema.safeParse({
        ...setup().settings,
        diceMode: "unknown",
      }).success,
    ).toBe(false);
  });

  it("accepts all supported encounter statuses", () => {
    const statuses = [
      "preparation",
      "initiative",
      "active",
      "paused",
      "completed",
      "abandoned",
    ];

    for (const status of statuses) {
      expect(
        EncounterStatusSchema.safeParse(status)
          .success,
      ).toBe(true);
    }
  });

  it("rejects unknown encounter statuses", () => {
    expect(
      EncounterStatusSchema.safeParse("loading")
        .success,
    ).toBe(false);
  });
});

// ==================================================
// NARRATIVE AND CONCLUSION — 6 TESTS
// ==================================================

describe("Narrative and conclusion schemas", () => {
  it("accepts minimal narrative data", () => {
    expect(
      EncounterNarrativeSchema.safeParse({
        objectives: [],
      }).success,
    ).toBe(true);
  });

  it("accepts complete narrative information", () => {
    const narrative = {
      campaignName: "Test Campaign",
      missionName: "The Warehouse Test",
      location: "Night City",
      description: "Synthetic test encounter",
      objectives: [
        "Secure the warehouse",
        "Recover the data",
      ],
      notes: "Test narrative",
    };

    expect(
      EncounterNarrativeSchema.parse(narrative),
    ).toEqual(narrative);
  });

  it("rejects malformed objectives", () => {
    expect(
      EncounterNarrativeSchema.safeParse({
        objectives: "Secure the warehouse",
      }).success,
    ).toBe(false);
  });

  it("accepts an encounter conclusion", () => {
    const conclusion = {
      outcome: "victory",
      summary: "Test encounter completed",
      concludedAt:
        "2045-01-01T00:00:00.000Z",
    };

    expect(
      EncounterConclusionSchema.parse(
        conclusion,
      ),
    ).toEqual(conclusion);
  });

  it("rejects unsupported encounter outcomes", () => {
    expect(
      EncounterConclusionSchema.safeParse({
        outcome: "unknown",
        concludedAt:
          "2045-01-01T00:00:00.000Z",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid conclusion timestamps", () => {
    expect(
      EncounterConclusionSchema.safeParse({
        outcome: "victory",
        concludedAt: "yesterday",
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// COMPLETE ENCOUNTERS — 12 TESTS
// ==================================================

describe("Complete encounter runtime schema", () => {
  it("accepts the Warehouse encounter", () => {
    const encounter = setup();

    expect(
      EncounterSchema.parse(encounter),
    ).toEqual(encounter);
  });

  it("accepts an active combat encounter", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      EncounterSchema.parse(encounter),
    ).toEqual(encounter);
  });

  it("accepts encounters with held actions", () => {
    const { encounter } =
      createHeldActionFixture();

    expect(
      EncounterSchema.parse(encounter),
    ).toEqual(encounter);
  });

  it("accepts encounters with ongoing tasks", () => {
    const { encounter } =
      createOngoingTaskFixture();

    expect(
      EncounterSchema.parse(encounter),
    ).toEqual(encounter);
  });

  it("accepts completed encounters", () => {
    const encounter = setup();

    encounter.status = "completed";

    encounter.conclusion = {
      outcome: "victory",
      summary: "Warehouse secured",
      concludedAt:
        "2045-01-01T00:00:00.000Z",
    };

    expect(
      EncounterSchema.parse(encounter),
    ).toEqual(encounter);
  });

  it("rejects missing required encounter fields", () => {
    const {
      battlefield,
      ...incomplete
    } = setup();

    expect(battlefield).toBeDefined();

    expect(
      EncounterSchema.safeParse(incomplete)
        .success,
    ).toBe(false);
  });

  it("rejects unsupported root properties", () => {
    expect(
      EncounterSchema.safeParse({
        ...setup(),
        unsupportedField: true,
      }).success,
    ).toBe(false);
  });

  it("rejects malformed nested combatants", () => {
    expect(
      EncounterSchema.safeParse({
        ...setup(),
        combatants: [{}],
      }).success,
    ).toBe(false);
  });

  it("rejects malformed nested battlefield data", () => {
    const encounter = setup();

    expect(
      EncounterSchema.safeParse({
        ...encounter,
        battlefield: {
          ...encounter.battlefield,
          terrain: null,
        },
      }).success,
    ).toBe(false);
  });

  it("rejects malformed nested combat state", () => {
    const encounter = setup();

    expect(
      EncounterSchema.safeParse({
        ...encounter,
        combat: {
          ...encounter.combat,
          initiative: null,
        },
      }).success,
    ).toBe(false);
  });

  it("returns a correctly typed Encounter", () => {
    const encounter: Encounter =
      EncounterSchema.parse(setup());

    expect(encounter.combatants.length)
      .toBe(4);
  });

  it("preserves the entire encounter through JSON", () => {
    const encounter = setup();

    const raw: unknown = JSON.parse(
      JSON.stringify(encounter),
    );

    expect(
      EncounterSchema.parse(raw),
    ).toEqual(encounter);
  });
});

// ==================================================
// VALIDATION INTEGRATION — 8 TESTS
// ==================================================

describe("Schema and domain validation integration", () => {
  it("accepts the Warehouse in both validation layers", () => {
    const encounter =
      EncounterSchema.parse(setup());

    const result = validateEncounter(
      encounter,
      {},
      WAREHOUSE_CONTENT,
    );

    expect(result.valid).toBe(true);
    expect(result.errorCount).toBe(0);
  });

  it("detects duplicate combatants after schema parsing", () => {
    const encounter = setup();

    encounter.combatants.push(
      structuredClone(encounter.combatants[0]!),
    );

    const parsed =
      EncounterSchema.parse(encounter);

    expect(
      validateEncounter(parsed).valid,
    ).toBe(false);
  });

  it("detects incorrect battlefield ownership", () => {
    const encounter = setup();

    encounter.battlefield.encounterId =
      "wrong-encounter";

    const parsed =
      EncounterSchema.parse(encounter);

    expect(
      validateEncounter(parsed).valid,
    ).toBe(false);
  });

  it("detects unknown faction references", () => {
    const encounter = setup();

    encounter.combatants[0]!.factionId =
      "missing-faction";

    const parsed =
      EncounterSchema.parse(encounter);

    expect(
      validateEncounter(parsed).valid,
    ).toBe(false);
  });

  it("detects missing encounter conclusions", () => {
    const encounter = setup();

    encounter.status = "completed";
    encounter.conclusion = null;

    const parsed =
      EncounterSchema.parse(encounter);

    expect(
      validateEncounter(parsed).valid,
    ).toBe(false);
  });

  it("detects invalid catalog references", () => {
    const encounter = setup();

    encounter.combatants[0]!
      .inventory.weapons[0]!.definitionId =
        "missing-weapon-definition";

    const parsed =
      EncounterSchema.parse(encounter);

    expect(
      validateEncounter(
        parsed,
        {},
        WAREHOUSE_CONTENT,
      ).valid,
    ).toBe(false);
  });

  it("detects excessive movement spending", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.started = true;

    turn.movement.standard.spentSquares =
      turn.movement.standard.grantedSquares + 1;

    const parsed =
      EncounterSchema.parse(encounter);

    expect(
      validateEncounter(parsed).valid,
    ).toBe(false);
  });

  it("does not mutate the original encounter", () => {
    const encounter = setup();

    const before = structuredClone(encounter);

    const parsed =
      EncounterSchema.parse(encounter);

    validateEncounter(
      parsed,
      {},
      WAREHOUSE_CONTENT,
    );

    expect(encounter).toEqual(before);
  });
});
