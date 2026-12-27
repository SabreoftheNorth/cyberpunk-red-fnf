
import type {
  BaseEntity,
  ContentSource,
  EntityId,
  CombatantId,
} from "./common";

import type { StatModifier } from "./stats";
import type { SkillModifier } from "./skills";

export type StatusEffectDefinitionId = EntityId;
export type StatusEffectInstanceId = EntityId;

export type StatusEffectCategory =
  | "condition"
  | "environmental"
  | "injury"
  | "cyberware"
  | "drug"
  | "temporary"
  | "custom";

export type TurnBoundary =
  | "start"
  | "end";

// Effect expiration rules

export type EffectDuration =
  | {
      type: "indefinite";
    }
  | {
      type: "elapsed-time";
      expiresAtSeconds: number;
    }
  | {
      type: "turn-boundary";
      combatantId: CombatantId;
      boundary: TurnBoundary;
      remainingOccurrences: number;
    }
  | {
      type: "until-event";
      eventType: string;
    };

// Conditional check modifiers

export type CheckModifierScope =
  | "all-actions"
  | "attack"
  | "ranged-attack"
  | "melee-attack"
  | "skill-check"
  | "initiative"
  | "death-save"
  | "custom";

export interface CheckModifier {
  id: EntityId;

  scope: CheckModifierScope;
  value: number;

  source: string;
  conditionHandlerId?: string;

  description?: string;
}

// Status effect catalog

export interface StatusEffectDefinition
  extends BaseEntity {
  source: ContentSource;

  category: StatusEffectCategory;

  ruleHandlerId?: string;

  effectDescription: string;
}

// Individual active effect

export interface StatusEffectInstance {
  id: StatusEffectInstanceId;
  definitionId: StatusEffectDefinitionId;

  targetCombatantId: CombatantId;
  sourceCombatantId?: CombatantId;

  duration: EffectDuration;

  statModifiers: StatModifier[];
  skillModifiers: SkillModifier[];
  checkModifiers: CheckModifier[];

  appliedAtRound?: number;
  appliedAtElapsedSeconds?: number;

  notes?: string;
}
