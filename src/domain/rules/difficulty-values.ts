
import type { RuleReference } from "../models";

export const DIFFICULTY_VALUE_RULE_REFERENCE:
  RuleReference = {
    book: "Cyberpunk RED Core Rulebook",
    pages: [129],
    section: "Skill Check Resolution",
  };

export const CORE_DIFFICULTY_VALUES = {
  simple: 9,
  everyday: 13,
  difficult: 15,
  professional: 17,
  heroic: 21,
  incredible: 24,
  legendary: 29,
} as const;

export type DifficultyRating =
  keyof typeof CORE_DIFFICULTY_VALUES;

export interface DifficultyDefinition {
  rating: DifficultyRating;
  name: string;
  dv: number;
  minimumSuccessfulTotal: number;
}

export function getDifficultyValue(
  rating: DifficultyRating,
): number {
  if (
    !Object.hasOwn(
      CORE_DIFFICULTY_VALUES,
      rating,
    )
  ) {
    throw new Error(
      `Unknown difficulty rating: ${rating}`,
    );
  }

  return CORE_DIFFICULTY_VALUES[rating];
}

export function getDifficultyDefinition(
  rating: DifficultyRating,
): DifficultyDefinition {
  const dv = getDifficultyValue(rating);

  return {
    rating,
    name:
      rating.charAt(0).toUpperCase() +
      rating.slice(1),
    dv,
    minimumSuccessfulTotal: dv + 1,
  };
}

export function listDifficultyDefinitions():
  DifficultyDefinition[] {
  return (
    Object.keys(
      CORE_DIFFICULTY_VALUES,
    ) as DifficultyRating[]
  ).map(getDifficultyDefinition);
}
