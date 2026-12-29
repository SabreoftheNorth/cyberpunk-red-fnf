
import type {
  Encounter,
  MoveActionBudget,
} from "../models";

import { ValidationCollector } from "./collector";

import type {
  ValidationOptions,
  ValidationResult,
} from "./types";

import {
  RED_ATTACK_ACTION_CAPACITY,
} from "../models";

function isNonnegativeInteger(
  value: number,
): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

export function validateCombatState(
  encounter: Encounter,
  options: ValidationOptions = {},
): ValidationResult {
  const collector = new ValidationCollector(options);

  const { combat } = encounter;

  const combatantIds = new Set(
    encounter.combatants.map((combatant) => combatant.id),
  );

  function checkCombatant(
    id: string,
    path: string,
  ): void {
    if (!combatantIds.has(id)) {
      collector.error(
        "COMBAT_UNKNOWN_COMBATANT",
        path,
        `Combatant ${id} does not exist.`,
      );
    }
  }

  function checkUniqueId(
    id: string,
    ids: Set<string>,
    path: string,
  ): void {
    if (id.trim().length === 0) {
      collector.error(
        "COMBAT_EMPTY_ID",
        path,
        "Combat state ID cannot be empty.",
      );
    }

    if (ids.has(id)) {
      collector.error(
        "COMBAT_DUPLICATE_ID",
        path,
        `Combat state ID ${id} is duplicated.`,
      );
    }

    ids.add(id);
  }

  const ranged = combat.rangedPending;
  if (ranged) {
    const turn = combat.currentTurn;
    const held = combat.pendingHeldAction;
    const budget = held ? held.attack?.action : turn?.action;
    const target = encounter.combatants.find(c => c.id === ranged.targetId);
    const section = ranged.type === "damage" && ranged.sectionId
      ? encounter.battlefield.objectLayer.objects.find(o => o.id === ranged.targetId)?.sections.find(s => s.id === ranged.sectionId)
      : undefined;
    const invalidTarget = ranged.type === "damage" && ranged.sectionId
      ? ranged.melee || !section?.cover?.hitPoints.current
      : !target || target.participation !== "deployed" || target.id === (held?.action.actorId ?? turn?.combatantId);
    const invalidDice = ranged.type === "damage" && (ranged.melee ? ranged.count > 4 : ranged.count < 2);
    if (encounter.status !== "active" || !turn || !budget ||
        !(budget.status === "attacking" || (budget.status === "spent" && budget.kind === "attack")) ||
        invalidTarget || invalidDice ||
        (ranged.type === "consequences" && (!target || (!ranged.critical && !ranged.mortal) ||
          (ranged.extra && !ranged.mortal) || (ranged.rolled && !ranged.critical && !ranged.extra) ||
          ranged.mortal !== (target.health.hitPoints.current < 1)))) {
      collector.error("INVALID_RANGED_PENDING", "combat.rangedPending", "Inconsistent pending attack.");
    }
  }

  // MOVEMENT BUDGETS

  function validateMovementBudget(
    budget: MoveActionBudget,
    path: string,
  ): void {
    if (
      !isNonnegativeInteger(budget.grantedSquares) ||
      !isNonnegativeInteger(budget.spentSquares)
    ) {
      collector.error(
        "MOVEMENT_INVALID_BUDGET",
        path,
        "Movement budgets must contain nonnegative integers.",
      );
    }

    if (budget.spentSquares > budget.grantedSquares) {
      collector.error(
        "MOVEMENT_BUDGET_EXCEEDED",
        `${path}.spentSquares`,
        "Spent movement exceeds granted movement.",
      );
    }

    if (
      !budget.started &&
      budget.spentSquares > 0
    ) {
      collector.error(
        "MOVEMENT_NOT_STARTED",
        path,
        "Movement was spent before the budget was started.",
      );
    }
  }

  const turn = combat.currentTurn;

  if (turn !== null) {
    validateMovementBudget(
      turn.movement.standard,
      "combat.currentTurn.movement.standard",
    );

    if (turn.movement.run !== null) {
      validateMovementBudget(
        turn.movement.run,
        "combat.currentTurn.movement.run",
      );
    }
  }


  // ATTACK ACTION BUDGET

  if (turn !== null) {
    const action = turn.action;

    const attackBudget =
      action.status === "attacking" ||
      action.status === "spent"
        ? action.attackBudget
        : undefined;

    if (attackBudget !== undefined) {
      const path =
        "combat.currentTurn.action.attackBudget";

      if (
        !isNonnegativeInteger(
          attackBudget.spentCapacity,
        ) ||
        !isNonnegativeInteger(
          attackBudget.attacksPerformed,
        )
      ) {
        collector.error(
          "ATTACK_INVALID_BUDGET",
          path,
          "Attack budget must contain nonnegative integers.",
        );
      }

      if (
        attackBudget.spentCapacity >
        RED_ATTACK_ACTION_CAPACITY
      ) {
        collector.error(
          "ATTACK_CAPACITY_EXCEEDED",
          `${path}.spentCapacity`,
          "Spent attack capacity exceeds the maximum.",
        );
      }

      if (
        attackBudget.attacksPerformed >
        attackBudget.spentCapacity
      ) {
        collector.error(
          "ATTACK_COUNT_EXCEEDS_CAPACITY",
          `${path}.attacksPerformed`,
          "Attack count exceeds consumed capacity.",
        );
      }
    }
  }

  // HELD ACTIONS

  const heldActionIds = new Set<string>();

  combat.heldActions.forEach((held, index) => {
    const path = `combat.heldActions[${index}]`;

    checkUniqueId(
      held.id,
      heldActionIds,
      `${path}.id`,
    );

    checkCombatant(
      held.ownerCombatantId,
      `${path}.ownerCombatantId`,
    );

    checkCombatant(
      held.intendedAction.actorId,
      `${path}.intendedAction.actorId`,
    );

    if (
      held.intendedAction.actorId !==
      held.ownerCombatantId
    ) {
      collector.error(
        "HELD_ACTION_ACTOR_MISMATCH",
        `${path}.intendedAction.actorId`,
        "Held action actor does not match its owner.",
      );
    }

    if (
      !isNonnegativeInteger(held.declaredAtRound) ||
      held.declaredAtRound > combat.clock.roundNumber
    ) {
      collector.error(
        "HELD_ACTION_INVALID_ROUND",
        `${path}.declaredAtRound`,
        "Held action has an invalid declaration round.",
      );
    }
  });


  // CURRENT TURN HELD ACTION REFERENCE

  if (turn !== null && turn.action.status === "held") {
    const heldActionId = turn.action.heldActionId;

    const held = combat.heldActions.find(
      (entry) => entry.id === heldActionId,
    );

    if (!held) {
      collector.error(
        "TURN_UNKNOWN_HELD_ACTION",
        "combat.currentTurn.action.heldActionId",
        "Current turn references an unknown held action.",
      );
    } else if (
      held.ownerCombatantId !== turn.combatantId
    ) {
      collector.error(
        "TURN_HELD_ACTION_OWNER_MISMATCH",
        "combat.currentTurn.action.heldActionId",
        "Held action belongs to another combatant.",
      );
    }
  }

  // PENDING HELD ACTION

  const pending = combat.pendingHeldAction;

  if (pending !== null) {
    const held = combat.heldActions.find(
      (entry) => entry.id === pending.heldActionId,
    );

    if (!held) {
      collector.error(
        "HELD_ACTION_UNKNOWN_PENDING",
        "combat.pendingHeldAction.heldActionId",
        "Pending resolution references an unknown held action.",
      );
    }

    if (pending.attack || pending.action.reservedWeapons || held?.intendedAction.reservedWeapons) {
      const budget = pending.attack?.action;
      const validBudget = budget?.status === "available" ||
        (budget?.status === "attacking" && budget.attackBudget.spentCapacity === 1 && budget.attackBudget.attacksPerformed === 1) ||
        (budget?.status === "spent" && budget.kind === "attack" && budget.attackBudget?.spentCapacity === 2 &&
          [1,2].includes(budget.attackBudget.attacksPerformed));
      if (!validBudget || !turn || pending.interruptedTurnId !== turn.id || held?.status !== "triggered" ||
          pending.action.kind !== "attack" || !pending.action.reservedWeapons ||
          JSON.stringify(held.intendedAction) !== JSON.stringify(pending.action)) {
        collector.error("INVALID_HELD_ATTACK", "combat.pendingHeldAction", "Inconsistent held attack reservation or capacity.");
      }
    }

    checkCombatant(
      pending.action.actorId,
      "combat.pendingHeldAction.action.actorId",
    );

    if (
      held &&
      pending.action.actorId !== held.ownerCombatantId
    ) {
      collector.error(
        "HELD_ACTION_PENDING_ACTOR_MISMATCH",
        "combat.pendingHeldAction.action.actorId",
        "Pending action actor does not match its owner.",
      );
    }
  }

  // GRAPPLING RELATIONSHIPS

  const grappleIds = new Set<string>();

  combat.grappling.activeGrapples.forEach(
    (grapple, index) => {
      const path =
        `combat.grappling.activeGrapples[${index}]`;

      checkUniqueId(
        grapple.id,
        grappleIds,
        `${path}.id`,
      );

      checkCombatant(
        grapple.attackerId,
        `${path}.attackerId`,
      );

      checkCombatant(
        grapple.defenderId,
        `${path}.defenderId`,
      );

      if (grapple.attackerId === grapple.defenderId) {
        collector.error(
          "GRAPPLE_SELF_REFERENCE",
          path,
          "A grapple cannot reference the same combatant twice.",
        );
      }

      if (
        !isNonnegativeInteger(grapple.startedAtRound) ||
        grapple.startedAtRound > combat.clock.roundNumber
      ) {
        collector.error(
          "GRAPPLE_INVALID_START_ROUND",
          `${path}.startedAtRound`,
          "Grapple has an invalid starting round.",
        );
      }

      if (
        !isNonnegativeInteger(
          grapple.choke.consecutiveRounds,
        )
      ) {
        collector.error(
          "GRAPPLE_INVALID_CHOKE_COUNT",
          `${path}.choke.consecutiveRounds`,
          "Choke counter must be a nonnegative integer.",
        );
      }

      const lastChokedAtRound =
        grapple.choke.lastChokedAtRound;

      if (
        lastChokedAtRound !== null &&
        (
          !isNonnegativeInteger(lastChokedAtRound) ||
          lastChokedAtRound < grapple.startedAtRound ||
          lastChokedAtRound > combat.clock.roundNumber
        )
      ) {
        collector.error(
          "GRAPPLE_INVALID_CHOKE_ROUND",
          `${path}.choke.lastChokedAtRound`,
          "Last choke round is inconsistent with the grapple.",
        );
      }
    },
  );

  // ONGOING COMBAT TASKS

  const taskIds = new Set<string>();

  combat.ongoingTasks.forEach((task, index) => {
    const path = `combat.ongoingTasks[${index}]`;

    checkUniqueId(
      task.id,
      taskIds,
      `${path}.id`,
    );

    checkCombatant(
      task.actorId,
      `${path}.actorId`,
    );

    checkCombatant(
      task.action.actorId,
      `${path}.action.actorId`,
    );

    if (task.actorId !== task.action.actorId) {
      collector.error(
        "TASK_ACTOR_MISMATCH",
        `${path}.action.actorId`,
        "Task action actor does not match its owner.",
      );
    }

    if (
      !Number.isFinite(task.requiredSeconds) ||
      task.requiredSeconds <= 0
    ) {
      collector.error(
        "TASK_INVALID_DURATION",
        `${path}.requiredSeconds`,
        "Required task duration must be positive and finite.",
      );
    }

    if (
      !Number.isFinite(task.investedSeconds) ||
      task.investedSeconds < 0
    ) {
      collector.error(
        "TASK_INVALID_PROGRESS",
        `${path}.investedSeconds`,
        "Task progress must be nonnegative and finite.",
      );
    }
  });

  return collector.result();
}
