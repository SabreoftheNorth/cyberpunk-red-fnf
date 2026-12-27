
import type {
  CheckModifier,
  RuleReference,
} from "../models";

export const SITUATIONAL_MODIFIER_RULE_REFERENCE:
  RuleReference = {
    book: "Cyberpunk RED Core Rulebook",
    pages: [130],
    section: "Modifying the Attempt",
  };

export const CORE_SITUATIONAL_MODIFIERS = {
  "low-lighting": {
    name: "Low lighting",
    value: -1,
  },
  "unfamiliar-task": {
    name: "Unfamiliar task",
    value: -1,
  },
  "complex-task": {
    name: "Complex task",
    value: -2,
  },
  "inadequate-tools": {
    name: "Inadequate tools or parts",
    value: -2,
  },
  "uncomfortable-sleep": {
    name: "Uncomfortable sleep",
    value: -2,
  },
  "extreme-stress": {
    name: "Extreme stress",
    value: -2,
  },
  exhaustion: {
    name: "Exhaustion",
    value: -4,
  },
  intoxication: {
    name: "Severe intoxication or sedation",
    value: -4,
  },
  "secretive-task": {
    name: "Performing a task secretly",
    value: -4,
  },
  "obscured-task": {
    name: "Obscured task",
    value: -4,
  },
} as const;

export type SituationalModifierId =
  keyof typeof CORE_SITUATIONAL_MODIFIERS;

export function createSituationalModifier(
  condition: SituationalModifierId,
): CheckModifier {
  const definition =
    CORE_SITUATIONAL_MODIFIERS[condition];

  if (!definition) {
    throw new Error(
      `Unknown situational modifier: ${condition}`,
    );
  }

  return {
    id: `core-situation:${condition}`,
    scope: "skill-check",
    value: definition.value,
    source: "core-rulebook:p130",
    description: definition.name,
  };
}
