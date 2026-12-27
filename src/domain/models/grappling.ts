
import type {
  CombatantId,
  EntityId,
} from "./common";

export type GrappleHand =
  | "left"
  | "right"
  | "other"
  | "unspecified";

export interface GrappleChokeState {
  consecutiveRounds: number;

  lastChokedAtRound: number | null;
}

export interface GrappleRelationship {
  id: EntityId;

  attackerId: CombatantId;

  defenderId: CombatantId;

  occupiedHand: GrappleHand;

  occupiedLimbId?: EntityId;

  startedAtRound: number;

  startedDuringTurnId: EntityId;

  choke: GrappleChokeState;

  usedAsHumanShield: boolean;

  notes?: string;
}

export interface GrapplingState {
  activeGrapples: GrappleRelationship[];
}
