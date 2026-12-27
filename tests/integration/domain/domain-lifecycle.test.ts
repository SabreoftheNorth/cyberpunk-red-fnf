
import { describe, expect, it } from "vitest";

import {
  createEncounterSnapshot,
  createEncounterHistory,
  createCombatLogState,
} from "../../../src/domain/factories";

import {
  createWarehouseFixture,
  createCombatStateFixture,
  createHeldActionFixture,
  createOngoingTaskFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  EncounterSchema,
  validateEncounter,
  validateHistory,
} from "../../../src/domain/validation";

import {
  serializeEncounter,
  importEncounter,
  safeImportEncounter,
} from "../../../src/domain/serialization";

import type {
  Encounter,
} from "../../../src/domain/models";

function roundTrip(
  encounter: Encounter,
): Encounter {
  return importEncounter(
    serializeEncounter(encounter),
    {
      catalog: WAREHOUSE_CONTENT,
    },
  );
}

// ==================================================
// FOUNDATION INTEGRATION — 4 TESTS
// ==================================================

describe("Domain foundation lifecycle", () => {
  it("creates a structurally and logically valid encounter", () => {
    const { encounter } =
      createWarehouseFixture();

    expect(
      EncounterSchema.safeParse(encounter)
        .success,
    ).toBe(true);

    expect(
      validateEncounter(
        encounter,
        {},
        WAREHOUSE_CONTENT,
      ).valid,
    ).toBe(true);
  });

  it("creates valid initial encounter history", () => {
    const {
      history,
      initialSnapshot,
    } = createWarehouseFixture();

    expect(
      validateHistory(
        history,
        [initialSnapshot],
      ).valid,
    ).toBe(true);
  });

  it("creates an empty combat log for the encounter", () => {
    const { encounter } =
      createWarehouseFixture();

    const log =
      createCombatLogState(encounter);

    expect(log.encounterId)
      .toBe(encounter.id);

    expect(log.entries).toEqual([]);
  });

  it("preserves the complete preparation state", () => {
    const { encounter } =
      createWarehouseFixture();

    expect(roundTrip(encounter))
      .toEqual(encounter);
  });
});

// ==================================================
// COMBAT PROGRESSION — 5 TESTS
// ==================================================

describe("Combat progression preservation", () => {
  it("preserves initiative order and active combatant", () => {
    const { encounter } =
      createCombatStateFixture();

    const restored = roundTrip(encounter);

    expect(restored.combat.initiative)
      .toEqual(encounter.combat.initiative);
  });

  it("preserves partially spent movement", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.started = true;
    turn.movement.standard.spentSquares = 2;

    const restored = roundTrip(encounter);

    expect(
      restored.combat.currentTurn
        ?.movement.standard,
    ).toEqual(turn.movement.standard);
  });

  it("preserves partially spent attack capacity", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",

      attackBudget: {
        spentCapacity: 1,
        attacksPerformed: 1,
      },
    };

    const restored = roundTrip(encounter);

    expect(
      restored.combat.currentTurn?.action,
    ).toEqual(turn.action);
  });

  it("preserves held actions and their triggers", () => {
    const { encounter } =
      createHeldActionFixture();

    const restored = roundTrip(encounter);

    expect(restored.combat.heldActions)
      .toEqual(encounter.combat.heldActions);
  });

  it("preserves ongoing task progress", () => {
    const { encounter } =
      createOngoingTaskFixture();

    const restored = roundTrip(encounter);

    expect(restored.combat.ongoingTasks)
      .toEqual(encounter.combat.ongoingTasks);
  });
});

// ==================================================
// COMBATANT STATE — 5 TESTS
// ==================================================

describe("Combatant state preservation", () => {
  it("preserves reduced hit points", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[0]!
      .health.hitPoints.current = 12;

    expect(
      roundTrip(encounter).combatants[0]!
        .health.hitPoints.current,
    ).toBe(12);
  });

  it("preserves reduced armor stopping power", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[0]!
      .inventory.armor[0]!.currentSP = 7;

    expect(
      roundTrip(encounter).combatants[0]!
        .inventory.armor[0]!.currentSP,
    ).toBe(7);
  });

  it("preserves an empty weapon magazine", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[0]!
      .inventory.weapons[0]!.loadedAmmo = [];

    expect(
      roundTrip(encounter).combatants[0]!
        .inventory.weapons[0]!.loadedAmmo,
    ).toEqual([]);
  });

  it("preserves depleted reserve ammunition", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[0]!
      .inventory.ammunition[0]!.quantity = 0;

    expect(
      roundTrip(encounter).combatants[0]!
        .inventory.ammunition[0]!.quantity,
    ).toBe(0);
  });

  it("preserves prone combatant posture", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[0]!
      .posture = "prone";

    expect(
      roundTrip(encounter).combatants[0]!
        .posture,
    ).toBe("prone");
  });
});

// ==================================================
// BATTLEFIELD STATE — 4 TESTS
// ==================================================

describe("Battlefield state preservation", () => {
  it("preserves damaged cover", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.battlefield.objectLayer
      .objects[0]!.sections[0]!
      .cover!.hitPoints.current = 10;

    expect(
      roundTrip(encounter).battlefield
        .objectLayer.objects[0]!
        .sections[0]!.cover!
        .hitPoints.current,
    ).toBe(10);
  });

  it("preserves destroyed cover", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.battlefield.objectLayer
      .objects[0]!.sections[0]!
      .cover!.hitPoints.current = 0;

    expect(
      roundTrip(encounter).battlefield
        .objectLayer.objects[0]!
        .sections[0]!.cover!
        .hitPoints.current,
    ).toBe(0);
  });

  it("preserves relocated combatants", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[0]!.position = {
      x: 2,
      y: 8,
    };

    expect(
      roundTrip(encounter).combatants[0]!
        .position,
    ).toEqual({
      x: 2,
      y: 8,
    });
  });

  it("preserves independent cover sections", () => {
    const { encounter } =
      createWarehouseFixture();

    const objects =
      encounter.battlefield.objectLayer.objects;

    objects[0]!.sections[0]!
      .cover!.hitPoints.current = 0;

    const restored = roundTrip(encounter);

    expect(
      restored.battlefield.objectLayer
        .objects[1]!.sections[0]!
        .cover!.hitPoints.current,
    ).toBe(25);
  });
});

// ==================================================
// SNAPSHOT ISOLATION — 4 TESTS
// ==================================================

describe("Encounter snapshot isolation", () => {
  it("preserves the initial state after encounter changes", () => {
    const {
      encounter,
      initialSnapshot,
    } = createWarehouseFixture();

    encounter.combatants[0]!
      .health.hitPoints.current = 5;

    encounter.battlefield.objectLayer
      .objects[0]!.sections[0]!
      .cover!.hitPoints.current = 0;

    expect(
      initialSnapshot.state.combatants[0]!
        .health.hitPoints.current,
    ).toBe(35);

    expect(
      initialSnapshot.state.battlefield
        .objectLayer.objects[0]!
        .sections[0]!.cover!
        .hitPoints.current,
    ).toBe(25);
  });

  it("creates a snapshot of modified encounter state", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[0]!
      .health.hitPoints.current = 20;

    const snapshot =
      createEncounterSnapshot(encounter, 1);

    expect(snapshot.revision).toBe(1);

    expect(snapshot.state)
      .toEqual(encounter);
  });

  it("keeps imported state independent from snapshots", () => {
    const {
      encounter,
      initialSnapshot,
    } = createWarehouseFixture();

    const restored = roundTrip(encounter);

    restored.combatants[0]!
      .health.hitPoints.current = 1;

    expect(
      initialSnapshot.state.combatants[0]!
        .health.hitPoints.current,
    ).toBe(35);

    expect(
      encounter.combatants[0]!
        .health.hitPoints.current,
    ).toBe(35);
  });

  it("initializes fresh history for an imported encounter", () => {
    const { encounter } =
      createWarehouseFixture();

    const restored = roundTrip(encounter);

    const snapshot =
      createEncounterSnapshot(restored);

    const history =
      createEncounterHistory(snapshot);

    expect(
      validateHistory(
        history,
        [snapshot],
      ).valid,
    ).toBe(true);

    expect(history.cursor).toBe(0);

    expect(history.transactions)
      .toEqual([]);
  });
});

// ==================================================
// REGRESSION PROTECTION — 6 TESTS
// ==================================================

describe("Domain lifecycle regression protection", () => {
  it("rejects excessive movement spending", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.started = true;

    turn.movement.standard.spentSquares =
      turn.movement.standard.grantedSquares + 1;

    const result = safeImportEncounter(
      serializeEncounter(encounter),
    );

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.stage).toBe("domain");

      expect(result.issues).toContainEqual(
        expect.objectContaining({
          code: "MOVEMENT_BUDGET_EXCEEDED",
        }),
      );
    }
  });

  it("rejects excessive attack capacity spending", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",

      attackBudget: {
        spentCapacity: 3,
        attacksPerformed: 3,
      },
    };

    const result = safeImportEncounter(
      serializeEncounter(encounter),
    );

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.issues).toContainEqual(
        expect.objectContaining({
          code: "ATTACK_CAPACITY_EXCEEDED",
        }),
      );
    }
  });

  it("rejects shared equipment instances", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.combatants[1]!
      .inventory.weapons[0]!.id =
        encounter.combatants[0]!
          .inventory.weapons[0]!.id;

    expect(
      safeImportEncounter(
        serializeEncounter(encounter),
      ).success,
    ).toBe(false);
  });

  it("rejects cover HP exceeding its maximum", () => {
    const { encounter } =
      createWarehouseFixture();

    const hp =
      encounter.battlefield.objectLayer
        .objects[0]!.sections[0]!
        .cover!.hitPoints;

    hp.current = hp.maximum + 1;

    expect(
      safeImportEncounter(
        serializeEncounter(encounter),
      ).success,
    ).toBe(false);
  });

  it("rejects unknown terrain definitions", () => {
    const { encounter } =
      createWarehouseFixture();

    encounter.battlefield.terrain
      .defaultTerrainDefinitionId =
        "missing-terrain";

    expect(
      safeImportEncounter(
        serializeEncounter(encounter),
        {
          catalog: WAREHOUSE_CONTENT,
        },
      ).success,
    ).toBe(false);
  });

  it("preserves state through repeated save cycles", () => {
    const { encounter } =
      createCombatStateFixture();

    let restored = encounter;

    for (let cycle = 0; cycle < 5; cycle++) {
      restored = roundTrip(restored);
    }

    expect(restored).toEqual(encounter);
  });
});
