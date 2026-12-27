
import type {
  CombatantInstance,
  GridDimensions,
  GridPosition,
} from "../models";

import { STAT_KEYS } from "../models";

import { ValidationCollector } from "./collector";

import type {
  ValidationOptions,
  ValidationResult,
} from "./types";

export function isPositionWithinGrid(
  position: GridPosition,
  dimensions: GridDimensions,
): boolean {
  return (
    Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y) &&
    position.x >= 0 &&
    position.y >= 0 &&
    position.x < dimensions.columns &&
    position.y < dimensions.rows
  );
}

export function validateCombatant(
  combatant: CombatantInstance,
  dimensions: GridDimensions,
  path = "combatant",
  options: ValidationOptions = {},
): ValidationResult {
  const collector =
    new ValidationCollector(options);

  // CHARACTER IDENTITY

  if (combatant.identity.name.trim().length === 0) {
    collector.error(
      "COMBATANT_EMPTY_NAME",
      `${path}.identity.name`,
      "Combatant name cannot be empty.",
    );
  }

  // BASE STAT INTEGRITY

  for (const stat of STAT_KEYS) {
    const value = combatant.stats.base[stat];

    if (
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      collector.error(
        "COMBATANT_INVALID_STAT",
        `${path}.stats.base.${stat}`,
        "Base STAT must be a nonnegative integer.",
      );
    }
  }

  combatant.stats.modifiers.forEach(
    (modifier, index) => {
      if (!Number.isSafeInteger(modifier.value)) {
        collector.error(
          "COMBATANT_INVALID_STAT_MODIFIER",
          `${path}.stats.modifiers[${index}].value`,
          "STAT modifier must be an integer.",
        );
      }
    },
  );

  // HIT POINTS

  const hp = combatant.health.hitPoints;

  if (
    !Number.isSafeInteger(hp.maximum) ||
    hp.maximum <= 0
  ) {
    collector.error(
      "COMBATANT_INVALID_MAXIMUM_HP",
      `${path}.health.hitPoints.maximum`,
      "Maximum HP must be a positive integer.",
    );
  }

  if (!Number.isSafeInteger(hp.current)) {
    collector.error(
      "COMBATANT_INVALID_CURRENT_HP",
      `${path}.health.hitPoints.current`,
      "Current HP must be an integer.",
    );
  }

  if (hp.current > hp.maximum) {
    collector.error(
      "COMBATANT_HP_EXCEEDS_MAXIMUM",
      `${path}.health.hitPoints.current`,
      "Current HP exceeds maximum HP.",
    );
  }

  // LUCK RESOURCE

  const luck = combatant.luck;

  if (
    !Number.isSafeInteger(luck.maximum) ||
    luck.maximum < 0 ||
    !Number.isSafeInteger(luck.remaining) ||
    luck.remaining < 0 ||
    luck.remaining > luck.maximum
  ) {
    collector.error(
      "COMBATANT_INVALID_LUCK",
      `${path}.luck`,
      "Luck resource state is inconsistent.",
    );
  }

  // HUMANITY

  if (combatant.humanity !== null) {
    const humanity = combatant.humanity;

    if (
      !Number.isSafeInteger(humanity.maximum) ||
      !Number.isSafeInteger(humanity.current) ||
      humanity.current > humanity.maximum
    ) {
      collector.error(
        "COMBATANT_INVALID_HUMANITY",
        `${path}.humanity`,
        "Humanity state is inconsistent.",
      );
    }
  }

  // BATTLEFIELD DEPLOYMENT

  if (
    combatant.participation === "deployed" &&
    combatant.position === null
  ) {
    collector.error(
      "COMBATANT_MISSING_POSITION",
      `${path}.position`,
      "Deployed combatant requires a position.",
    );
  }

  if (
    combatant.position !== null &&
    !isPositionWithinGrid(
      combatant.position,
      dimensions,
    )
  ) {
    collector.error(
      "COMBATANT_POSITION_OUT_OF_BOUNDS",
      `${path}.position`,
      "Combatant position is outside the battlefield.",
    );
  }

  if (
    !Number.isSafeInteger(combatant.joinedAtRound) ||
    combatant.joinedAtRound < 0
  ) {
    collector.error(
      "COMBATANT_INVALID_JOIN_ROUND",
      `${path}.joinedAtRound`,
      "Join round must be a nonnegative integer.",
    );
  }

  return collector.result();
}
