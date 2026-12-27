
import {
  RED_ATTACK_ACTION_CAPACITY,
} from "../../domain/models";

import type {
  Encounter,
  MoveActionBudget,
  CombatTurnState,
  WeaponDefinition,
} from "../../domain/models";

export function getActiveCombatant(
  encounter: Encounter,
) {
  const id =
    encounter.combat.initiative.activeCombatantId;

  return (
    encounter.combatants.find(
      (combatant) => combatant.id === id,
    ) ?? null
  );
}

export function getCurrentActiveTurn(
  encounter: Encounter,
): CombatTurnState | null {
  const active = getActiveCombatant(encounter);
  const turn = encounter.combat.currentTurn;

  if (
    encounter.status !== "active" ||
    !active ||
    !turn ||
    turn.combatantId !== active.id ||
    turn.roundNumber !==
      encounter.combat.clock.roundNumber ||
    turn.stage !== "acting"
  ) {
    return null;
  }

  return turn;
}

export function getMovementPresentation(
  budget: MoveActionBudget | null,
) {
  if (!budget) {
    return null;
  }

  return {
    granted: budget.grantedSquares,
    spent: budget.spentSquares,

    remaining: budget.closed
      ? 0
      : Math.max(
          0,
          budget.grantedSquares -
            budget.spentSquares,
        ),

    started: budget.started,
    closed: budget.closed,
  };
}

export function getActionPresentation(
  turn: CombatTurnState | null,
) {
  if (!turn) {
    return {
      label: "No active turn",
      remainingAttackCapacity: 0,
    };
  }

  switch (turn.action.status) {
    case "available":
      return {
        label: "Available",
        remainingAttackCapacity:
          RED_ATTACK_ACTION_CAPACITY,
      };

    case "attacking":
      return {
        label: "Attacking",
        remainingAttackCapacity: Math.max(
          0,
          RED_ATTACK_ACTION_CAPACITY -
            turn.action.attackBudget.spentCapacity,
        ),
      };

    case "held":
      return {
        label: "Held",
        remainingAttackCapacity: 0,
      };

    case "spent":
      return {
        label: "Spent",
        remainingAttackCapacity: 0,
      };
  }
}

export function getActiveWeaponProfiles(
  encounter: Encounter,
  definitions: readonly WeaponDefinition[],
) {
  const actor = getActiveCombatant(encounter);

  const weapon = actor?.inventory.weapons.find(
    (item) =>
      item.id === actor.loadout.activeWeaponId,
  );

  const definition = definitions.find(
    (item) => item.id === weapon?.definitionId,
  );

  return {
    weapon: weapon ?? null,
    definition: definition ?? null,
    profiles: definition?.attackProfiles ?? [],
  };
}

export function getExecutionBlockReason(
  encounter: Encounter,
): string {
  if (!getCurrentActiveTurn(encounter)) {
    return "No active acting turn.";
  }

  return "Read-only preview: combat execution is not implemented yet.";
}
