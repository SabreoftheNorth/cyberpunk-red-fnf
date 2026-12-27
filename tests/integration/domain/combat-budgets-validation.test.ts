
import { describe, expect, it } from "vitest";

import type {
  Encounter,
} from "../../../src/domain/models";

import {
  createCombatStateFixture,
  createHeldActionFixture,
  createOngoingTaskFixture,
} from "../../../src/domain/fixtures";

import {
  validateCombatState,
  validateEncounter,
} from "../../../src/domain/validation";

function expectIssue(
  encounter: Encounter,
  code: string,
): void {
  const result = validateCombatState(encounter);

  expect(result.valid).toBe(false);

  expect(result.issues).toContainEqual(
    expect.objectContaining({ code }),
  );
}

describe("Movement budget validation", () => {
  it("accepts a valid active encounter", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      validateEncounter(encounter).valid,
    ).toBe(true);
  });

  it("accepts partially spent movement", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.started = true;
    turn.movement.standard.spentSquares = 3;

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("rejects negative movement grants", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.grantedSquares = -1;

    expectIssue(
      encounter,
      "MOVEMENT_INVALID_BUDGET",
    );
  });

  it("rejects fractional movement expenditure", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.started = true;
    turn.movement.standard.spentSquares = 1.5;

    expectIssue(
      encounter,
      "MOVEMENT_INVALID_BUDGET",
    );
  });

  it("rejects movement beyond its budget", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.started = true;
    turn.movement.standard.spentSquares = 6;

    expectIssue(
      encounter,
      "MOVEMENT_BUDGET_EXCEEDED",
    );
  });

  it("rejects movement before starting", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.spentSquares = 1;

    expectIssue(
      encounter,
      "MOVEMENT_NOT_STARTED",
    );
  });

  it("accepts a separate Run movement budget", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard = {
      grantedSquares: 5,
      spentSquares: 5,
      started: true,
      closed: true,
    };

    turn.movement.run = {
      grantedSquares: 5,
      spentSquares: 2,
      started: true,
      closed: false,
    };

    turn.action = {
      status: "spent",
      kind: "run",
    };

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("validates the Run budget independently", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.run = {
      grantedSquares: 5,
      spentSquares: 6,
      started: true,
      closed: false,
    };

    expectIssue(
      encounter,
      "MOVEMENT_BUDGET_EXCEEDED",
    );
  });
});

describe("Attack budget validation", () => {
  it("accepts one partially spent attack", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",

      attackBudget: {
        spentCapacity: 1,
        attacksPerformed: 1,
      },
    };

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("accepts two ROF 2 attacks", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "spent",
      kind: "attack",

      attackBudget: {
        spentCapacity: 2,
        attacksPerformed: 2,
      },
    };

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("accepts one ROF 1 attack", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "spent",
      kind: "attack",

      attackBudget: {
        spentCapacity: 2,
        attacksPerformed: 1,
      },
    };

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("accepts ending an Attack Action early", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "spent",
      kind: "attack",

      attackBudget: {
        spentCapacity: 1,
        attacksPerformed: 1,
      },
    };

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("rejects negative attack capacity", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",

      attackBudget: {
        spentCapacity: -1,
        attacksPerformed: 0,
      },
    };

    expectIssue(
      encounter,
      "ATTACK_INVALID_BUDGET",
    );
  });

  it("rejects fractional attack counts", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",

      attackBudget: {
        spentCapacity: 1,
        attacksPerformed: 0.5,
      },
    };

    expectIssue(
      encounter,
      "ATTACK_INVALID_BUDGET",
    );
  });

  it("rejects excessive attack capacity", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",

      attackBudget: {
        spentCapacity: 3,
        attacksPerformed: 3,
      },
    };

    expectIssue(
      encounter,
      "ATTACK_CAPACITY_EXCEEDED",
    );
  });

  it("rejects attacks without sufficient capacity", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.action = {
      status: "attacking",

      attackBudget: {
        spentCapacity: 1,
        attacksPerformed: 2,
      },
    };

    expectIssue(
      encounter,
      "ATTACK_COUNT_EXCEEDS_CAPACITY",
    );
  });
});

describe("Held action validation", () => {
  it("accepts a valid held action", () => {
    const { encounter } =
      createHeldActionFixture();

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("rejects unknown held action owners", () => {
    const { encounter, held } =
      createHeldActionFixture();

    held.ownerCombatantId = "missing-combatant";

    expectIssue(
      encounter,
      "COMBAT_UNKNOWN_COMBATANT",
    );
  });

  it("rejects mismatched intended action actors", () => {
    const { encounter, held, target } =
      createHeldActionFixture();

    held.intendedAction.actorId = target.id;

    expectIssue(
      encounter,
      "HELD_ACTION_ACTOR_MISMATCH",
    );
  });

  it("rejects duplicate held action IDs", () => {
    const { encounter, held } =
      createHeldActionFixture();

    encounter.combat.heldActions.push(
      structuredClone(held),
    );

    expectIssue(
      encounter,
      "COMBAT_DUPLICATE_ID",
    );
  });

  it("rejects future declaration rounds", () => {
    const { encounter, held } =
      createHeldActionFixture();

    held.declaredAtRound = 2;

    expectIssue(
      encounter,
      "HELD_ACTION_INVALID_ROUND",
    );
  });

  it("rejects missing held action references", () => {
    const { encounter, turn } =
      createHeldActionFixture();

    turn.action = {
      status: "held",
      heldActionId: "missing-held-action",
    };

    expectIssue(
      encounter,
      "TURN_UNKNOWN_HELD_ACTION",
    );
  });

  it("rejects held actions owned by another combatant", () => {
    const { encounter, held, target } =
      createHeldActionFixture();

    held.ownerCombatantId = target.id;
    held.intendedAction.actorId = target.id;

    expectIssue(
      encounter,
      "TURN_HELD_ACTION_OWNER_MISMATCH",
    );
  });
});

describe("Pending held action validation", () => {
  it("accepts a valid pending resolution", () => {
    const { encounter, held, action } =
      createHeldActionFixture();

    held.status = "triggered";

    encounter.combat.pendingHeldAction = {
      heldActionId: held.id,
      interruptedTurnId: null,
      action: structuredClone(action),
    };

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("rejects unknown pending held actions", () => {
    const { encounter, action } =
      createHeldActionFixture();

    encounter.combat.pendingHeldAction = {
      heldActionId: "missing-held-action",
      interruptedTurnId: null,
      action: structuredClone(action),
    };

    expectIssue(
      encounter,
      "HELD_ACTION_UNKNOWN_PENDING",
    );
  });

  it("rejects mismatched pending action actors", () => {
    const {
      encounter,
      held,
      action,
      target,
    } = createHeldActionFixture();

    encounter.combat.pendingHeldAction = {
      heldActionId: held.id,
      interruptedTurnId: null,

      action: {
        ...structuredClone(action),
        actorId: target.id,
      },
    };

    expectIssue(
      encounter,
      "HELD_ACTION_PENDING_ACTOR_MISMATCH",
    );
  });
});

describe("Ongoing combat task validation", () => {
  it("accepts a valid ongoing task", () => {
    const { encounter } =
      createOngoingTaskFixture();

    expect(
      validateCombatState(encounter).valid,
    ).toBe(true);
  });

  it("rejects unknown task actors", () => {
    const { encounter, task } =
      createOngoingTaskFixture();

    task.actorId = "missing-combatant";

    expectIssue(
      encounter,
      "COMBAT_UNKNOWN_COMBATANT",
    );
  });

  it("rejects mismatched task action actors", () => {
    const { encounter, task, target } =
      createOngoingTaskFixture();

    task.action.actorId = target.id;

    expectIssue(
      encounter,
      "TASK_ACTOR_MISMATCH",
    );
  });

  it("rejects duplicate task IDs", () => {
    const { encounter, task } =
      createOngoingTaskFixture();

    encounter.combat.ongoingTasks.push(
      structuredClone(task),
    );

    expectIssue(
      encounter,
      "COMBAT_DUPLICATE_ID",
    );
  });

  it("rejects zero task duration", () => {
    const { encounter, task } =
      createOngoingTaskFixture();

    task.requiredSeconds = 0;

    expectIssue(
      encounter,
      "TASK_INVALID_DURATION",
    );
  });

  it("rejects infinite task duration", () => {
    const { encounter, task } =
      createOngoingTaskFixture();

    task.requiredSeconds = Infinity;

    expectIssue(
      encounter,
      "TASK_INVALID_DURATION",
    );
  });

  it("rejects negative task progress", () => {
    const { encounter, task } =
      createOngoingTaskFixture();

    task.investedSeconds = -3;

    expectIssue(
      encounter,
      "TASK_INVALID_PROGRESS",
    );
  });

  it("rejects nonfinite task progress", () => {
    const { encounter, task } =
      createOngoingTaskFixture();

    task.investedSeconds = NaN;

    expectIssue(
      encounter,
      "TASK_INVALID_PROGRESS",
    );
  });
});
