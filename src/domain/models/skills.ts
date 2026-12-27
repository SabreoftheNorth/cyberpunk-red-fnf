
import type { StatKey } from "./stats";
import type { ContentSource } from "./common";

export const SKILL_CATEGORIES = [
  "awareness",
  "body",
  "control",
  "education",
  "fighting",
  "performance",
  "ranged-weapon",
  "social",
  "technique",
] as const;

export type SkillCategory =
  (typeof SKILL_CATEGORIES)[number];

export type SkillId = string;

export interface SkillDefinition {
  id: SkillId;
  name: string;
  category: SkillCategory;
  stat: StatKey;
  costMultiplier: 1 | 2;
  requiresSpecialization: boolean;
  source: ContentSource;
}

// Advanced character sheet entry

export interface SkillLevelEntry {
  skillId: SkillId;
  specialization?: string;
  mode: "level";
  level: number;
}

// Quick NPC stat block entry

export interface SkillBaseEntry {
  skillId: SkillId;
  specialization?: string;
  mode: "base";
  base: number;

  // Modifiers already included in the supplied base.
  includedModifierIds?: string[];

  // Reference STAT when this base was recorded.
  referenceStatValue?: number;

  notes?: string;
}

export type SkillEntry =
  | SkillLevelEntry
  | SkillBaseEntry;

export type SkillBlock = SkillEntry[];

export interface SkillModifier {
  id: string;
  skillId: SkillId;
  specialization?: string;
  value: number;
  source: string;
  description?: string;
}
