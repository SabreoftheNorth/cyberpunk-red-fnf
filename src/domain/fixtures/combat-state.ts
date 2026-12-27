
import type {
  CombatTurnState,
  CombatActionIntent,
  HeldActionState,
  OngoingCombatTask,
} from "../models";

import { createWarehouseFixture } from "./warehouse";

export function createCombatStateFixture() {
  const fixture = createWarehouseFixture();

  const { encounter } = fixture;

  const actor = encounter.combatants[0]!;
  const target = encounter.combatants[2]!;

  encounter.combat.clock.roundNumber = 1;

  const turn: CombatTurnState = {
    id: "fixture-combat-turn",

    combatantId: actor.id,

    roundNumber: 1,

    stage: "acting",

    movement: {
      standard: {
        grantedSquares: 5,
        spentSquares: 0,
        started: false,
        closed: false,
      },

      run: null,
    },

    action: {
      status: "available",
    },

    startOfTurnResolved: true,
    endOfTurnResolved: false,
  };

  encounter.combat.currentTurn = turn;

  encounter.combat.initiative.status = "ready";

  encounter.combat.initiative.entries =
    encounter.combatants.map(
      (combatant, index) => ({
        combatantId: combatant.id,

        initialRoll: null,

        initiativeValue: 20 - index,

        tieBreakRolls: [],

        joinedAtRound: 1,

        enabled: true,
      }),
    );

  encounter.combat.initiative.activeCombatantId =
    actor.id;

  encounter.status = "active";

  return {
    encounter,
    actor,
    target,
    turn,
  };
}

export function createHeldActionFixture() {
  const fixture = createCombatStateFixture();

  const { encounter, actor, target, turn } = fixture;

  const action: CombatActionIntent = {
    id: "fixture-held-intent",

    actorId: actor.id,

    kind: "attack",

    target: {
      type: "combatant",
      combatantId: target.id,
    },

    attackMode: "single-shot",

    equipmentInstanceId:
      actor.inventory.weapons[0]!.id,
  };

  const held: HeldActionState = {
    id: "fixture-held-action",

    ownerCombatantId: actor.id,

    declaredAtRound: 1,

    declaredDuringTurnId: turn.id,

    trigger: {
      type: "event",

      description: "Target leaves cover",

      relatedCombatantId: target.id,
    },

    intendedAction: action,

    status: "waiting",
  };

  encounter.combat.heldActions.push(held);

  turn.action = {
    status: "held",
    heldActionId: held.id,
  };

  return {
    ...fixture,
    action,
    held,
  };
}

export function createOngoingTaskFixture() {
  const fixture = createCombatStateFixture();

  const { encounter, actor } = fixture;

  const action: CombatActionIntent = {
    id: "fixture-task-intent",

    actorId: actor.id,

    kind: "custom",

    target: {
      type: "self",
    },

    notes: "Synthetic multi-turn test task",
  };

  const task: OngoingCombatTask = {
    id: "fixture-ongoing-task",

    actorId: actor.id,

    action,

    requiredSeconds: 9,

    investedSeconds: 3,

    status: "in-progress",
  };

  encounter.combat.ongoingTasks.push(task);

  return {
    ...fixture,
    action,
    task,
  };
}
