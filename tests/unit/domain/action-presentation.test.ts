
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  getActiveCombatant,
  getCurrentActiveTurn,
  getMovementPresentation,
  getActionPresentation,
  getActiveWeaponProfiles,
  getExecutionBlockReason,
} from "../../../src/features/combat/action-presentation";

describe("Active combatant presentation", () => {
  it("resolves the active combatant", () => {
    const { encounter, actor } =
      createCombatStateFixture();

    expect(
      getActiveCombatant(encounter)?.id,
    ).toBe(actor.id);
  });

  it("handles no active combatant", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.combat.initiative.activeCombatantId =
      null;

    expect(
      getActiveCombatant(encounter),
    ).toBeNull();
  });

  it("handles unknown active combatants", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.combat.initiative.activeCombatantId =
      "unknown";

    expect(
      getActiveCombatant(encounter),
    ).toBeNull();
  });

  it("resolves the current acting turn", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    expect(
      getCurrentActiveTurn(encounter)?.id,
    ).toBe(turn.id);
  });

  it("rejects mismatched active turns", () => {
    const { encounter, target } =
      createCombatStateFixture();

    encounter.combat.initiative.activeCombatantId =
      target.id;

    expect(
      getCurrentActiveTurn(encounter),
    ).toBeNull();
  });

  it("handles a missing turn", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.combat.currentTurn = null;

    expect(
      getCurrentActiveTurn(encounter),
    ).toBeNull();
  });

  it("rejects paused encounters", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.status = "paused";

    expect(
      getCurrentActiveTurn(encounter),
    ).toBeNull();
  });

  it("rejects completed turns", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.combat.currentTurn!.stage =
      "completed";

    expect(
      getCurrentActiveTurn(encounter),
    ).toBeNull();
  });

  it("rejects mismatched round numbers", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.combat.clock.roundNumber += 1;

    expect(
      getCurrentActiveTurn(encounter),
    ).toBeNull();
  });
});

describe("Movement presentation", () => {
  it("displays an unused movement budget", () => {
    expect(
      getMovementPresentation({
        grantedSquares: 5,
        spentSquares: 0,
        started: false,
        closed: false,
      }),
    ).toEqual({
      granted: 5,
      spent: 0,
      remaining: 5,
      started: false,
      closed: false,
    });
  });

  it("displays partially spent movement", () => {
    expect(
      getMovementPresentation({
        grantedSquares: 5,
        spentSquares: 2,
        started: true,
        closed: false,
      })?.remaining,
    ).toBe(3);
  });

  it("handles closed movement budgets", () => {
    expect(
      getMovementPresentation({
        grantedSquares: 5,
        spentSquares: 2,
        started: true,
        closed: true,
      })?.remaining,
    ).toBe(0);
  });

  it("handles absent movement budgets", () => {
    expect(
      getMovementPresentation(null),
    ).toBeNull();
  });

  it("never displays negative remaining movement", () => {
    expect(
      getMovementPresentation({
        grantedSquares: 5,
        spentSquares: 8,
        started: true,
        closed: false,
      })?.remaining,
    ).toBe(0);
  });
});

describe("Action presentation", () => {
  it("displays an available Action", () => {
    const { turn } =
      createCombatStateFixture();

    expect(
      getActionPresentation(turn),
    ).toEqual({
      label: "Available",
      remainingAttackCapacity: 2,
    });
  });

  it("displays partially spent attack capacity", () => {
    const { turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",
      attackBudget: {
        spentCapacity: 1,
        attacksPerformed: 1,
      },
    };

    expect(
      getActionPresentation(turn),
    ).toEqual({
      label: "Attacking",
      remainingAttackCapacity: 1,
    });
  });

  it("displays a held Action", () => {
    const { turn } =
      createCombatStateFixture();

    turn.action = {
      status: "held",
      heldActionId: "fixture-held-action",
    };

    expect(
      getActionPresentation(turn),
    ).toEqual({
      label: "Held",
      remainingAttackCapacity: 0,
    });
  });

  it("handles no active turn", () => {
    expect(
      getActionPresentation(null),
    ).toEqual({
      label: "No active turn",
      remainingAttackCapacity: 0,
    });
  });
});

describe("Weapon profile presentation", () => {
  it("resolves the active weapon definition", () => {
    const { encounter } =
      createCombatStateFixture();

    const result = getActiveWeaponProfiles(
      encounter,
      WAREHOUSE_CONTENT.weapons,
    );

    expect(result.weapon).not.toBeNull();

    expect(result.definition?.id).toBe(
      result.weapon?.definitionId,
    );

    expect(
      result.profiles.length,
    ).toBeGreaterThan(0);
  });

  it("handles an absent weapon catalog", () => {
    const { encounter } =
      createCombatStateFixture();

    const result = getActiveWeaponProfiles(
      encounter,
      [],
    );

    expect(result.definition).toBeNull();
    expect(result.profiles).toEqual([]);
  });

  it("handles no active combatant", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.combat.initiative.activeCombatantId =
      null;

    expect(
      getActiveWeaponProfiles(
        encounter,
        WAREHOUSE_CONTENT.weapons,
      ),
    ).toEqual({
      weapon: null,
      definition: null,
      profiles: [],
    });
  });

  it("explains read-only execution", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      getExecutionBlockReason(encounter),
    ).toContain("Read-only preview");
  });

  it("explains the absence of an acting turn", () => {
    const { encounter } =
      createCombatStateFixture();

    encounter.combat.currentTurn = null;

    expect(
      getExecutionBlockReason(encounter),
    ).toBe("No active acting turn.");
  });

  it("does not mutate the encounter", () => {
    const { encounter } =
      createCombatStateFixture();

    const before = structuredClone(encounter);

    getActiveCombatant(encounter);
    getCurrentActiveTurn(encounter);
    getActionPresentation(
      encounter.combat.currentTurn,
    );

    getActiveWeaponProfiles(
      encounter,
      WAREHOUSE_CONTENT.weapons,
    );

    expect(encounter).toEqual(before);
  });
});
