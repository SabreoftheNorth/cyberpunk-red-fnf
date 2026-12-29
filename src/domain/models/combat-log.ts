
import type {
  EntityId,
  EncounterId,
  CombatantId,
} from "./common";

import type {
  CombatEventType,
} from "./combat-events";

export type CombatLogCategory =
  | "system"
  | "initiative"
  | "turn"
  | "movement"
  | "action"
  | "dice"
  | "attack"
  | "damage"
  | "armor"
  | "health"
  | "equipment"
  | "injury"
  | "status"
  | "environment"
  | "grappling"
  | "warning"
  | "narrative";

export type CombatLogSeverity =
  | "info"
  | "success"
  | "warning"
  | "danger";

export interface CombatLogEntry {
  id: EntityId;

  encounterId: EncounterId;

  eventId?: EntityId;

  eventType?: CombatEventType;

  transactionId?: EntityId;

  sequence: number;

  roundNumber: number;

  turnId: EntityId | null;

  actorId?: CombatantId;

  targetIds: CombatantId[];

  category: CombatLogCategory;

  severity: CombatLogSeverity;

  message: string;

  details?: string[];

  audit?: string[];

  createdAt: string;
}

export interface CombatLogFilter {
  categories: CombatLogCategory[];

  severities: CombatLogSeverity[];

  combatantIds: CombatantId[];

  roundNumber?: number;

  searchQuery?: string;
}

export interface CombatLogState {
  encounterId: EncounterId;

  entries: CombatLogEntry[];
}
