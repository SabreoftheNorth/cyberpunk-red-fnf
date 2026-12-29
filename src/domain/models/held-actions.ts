
import type {
  CombatantId,
  EntityId,
} from "./common";

import type {
  CombatActionIntent,
} from "./actions";

export type HeldActionTrigger =
  | {
      type: "initiative-position";

      initiativePosition: number;
    }
  | {
      type: "event";

      description: string;

      eventType?: string;

      relatedCombatantId?: CombatantId;
    };

export type HeldActionStatus =
  | "waiting"
  | "triggered"
  | "resolved"
  | "forgone"
  | "expired";

export interface HeldActionState {
  id: EntityId;

  ownerCombatantId: CombatantId;

  declaredAtRound: number;

  declaredDuringTurnId: EntityId;

  trigger: HeldActionTrigger;

  intendedAction: CombatActionIntent;

  status: HeldActionStatus;

  resolvedDuringTurnId?: EntityId;

  notes?: string;
}

// An action occurring outside the normal turn.

export interface HeldActionResolutionContext {
  heldActionId: EntityId;

  attack?: { action: import("./turns").TurnActionState };

  interruptedTurnId: EntityId | null;

  action: CombatActionIntent;
}
