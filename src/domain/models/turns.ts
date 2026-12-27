
import type {
  CombatantId,
  EntityId,
} from "./common";

import type {
  CombatActionKind,
} from "./actions";

export const RED_ROUND_DURATION_SECONDS = 3;

export const RED_ATTACK_ACTION_CAPACITY = 2;

// Combat time.

export interface CombatClock {
  roundNumber: number;

  completedRounds: number;

  totalTurnsCompleted: number;
}

// Individual movement budgets.

export interface MoveActionBudget {
  grantedSquares: number;

  spentSquares: number;

  started: boolean;

  closed: boolean;
}

export interface TurnMovementState {
  standard: MoveActionBudget;

  run: MoveActionBudget | null;
}

// Attack Action capacity.

export interface AttackActionBudget {
  spentCapacity: number;

  attacksPerformed: number;
}

// The normal Action can be used only once,
// except for splitting an Attack Action.

export type TurnActionState =
  | {
      status: "available";
    }
  | {
      status: "attacking";
      attackBudget: AttackActionBudget;
    }
  | {
      status: "held";
      heldActionId: EntityId;
    }
  | {
      status: "spent";
      kind: CombatActionKind;
      attackBudget?: AttackActionBudget;
    };

// Turn lifecycle.

export type CombatTurnStage =
  | "start"
  | "acting"
  | "end"
  | "completed";

export interface CombatTurnState {
  id: EntityId;

  combatantId: CombatantId;

  roundNumber: number;

  stage: CombatTurnStage;

  movement: TurnMovementState;

  action: TurnActionState;

  startOfTurnResolved: boolean;

  endOfTurnResolved: boolean;
}
