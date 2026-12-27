
import type {
  EntityId,
  CombatantId,
  DiceExpression,
  RuleReference,
} from "./common";

import type { StatKey } from "./stats";
import type { SkillId } from "./skills";

export type RecordedRollMode =
  | "automatic"
  | "manual";

export type RecordedRollPurpose =
  | "initiative"
  | "initiative-tiebreak"
  | "skill-check"
  | "attack"
  | "evasion"
  | "damage"
  | "critical-injury"
  | "death-save"
  | "stabilization"
  | "role-ability"
  | "custom";

export interface RecordedDie {
  sides: number;
  value: number;

  purpose:
    | "primary"
    | "additional"
    | "critical-success"
    | "critical-failure"
    | "reroll";

  includedInTotal: boolean;

  contribution: number;
}

export interface RollModifierRecord {
  source: string;
  value: number;

  sourceId?: EntityId;

  ruleReference?: RuleReference;
}

export interface DiceRollRecord {
  id: EntityId;

  actorId?: CombatantId;

  purpose: RecordedRollPurpose;
  mode: RecordedRollMode;

  expression: DiceExpression;

  dice: RecordedDie[];

  diceSubtotal: number;

  modifiers: RollModifierRecord[];

  total: number;

  createdAt: string;

  notes?: string;
}

export type CheckCriticalState =
  | "none"
  | "critical-success"
  | "critical-failure";

export interface CheckBaseRecord {
  stat?: StatKey;
  statValue?: number;

  skillId?: SkillId;
  skillLevel?: number;

  baseValue: number;
}

export type CheckOpposition =
  | {
      type: "difficulty-value";
      difficultyValue: number;
    }
  | {
      type: "opposed-check";
      opponentId: CombatantId;
      opponentRollId: EntityId;
      opponentTotal: number;
    }
  | {
      type: "unopposed";
    };

export type CheckOutcome =
  | "success"
  | "failure"
  | "unresolved";

export interface CheckResolutionRecord {
  id: EntityId;

  actorId: CombatantId;

  base: CheckBaseRecord;

  roll: DiceRollRecord;

  criticalState: CheckCriticalState;

  opposition: CheckOpposition;

  finalTotal: number;

  outcome: CheckOutcome;

  margin: number | null;

  ruleReferences: RuleReference[];
}
