
import type { Encounter } from "../../domain/models";

import { createEncounter } from "../../domain/factories";

import {
  WAREHOUSE_FLOOR_ID,
} from "../../domain/fixtures/warehouse-content";

export const MIN_BATTLEFIELD_DIMENSION = 1;
export const MAX_BATTLEFIELD_DIMENSION = 100;
export const MAX_BATTLEFIELD_NAME_LENGTH = 80;

export interface NewBattlefieldInput {
  name: string;
  columns: number;
  rows: number;
}

export function validateNewBattlefield(
  input: NewBattlefieldInput,
): string[] {
  const errors: string[] = [];
  const name = input.name.trim();

  if (name.length === 0) {
    errors.push("Battlefield name is required.");
  }

  if (name.length > MAX_BATTLEFIELD_NAME_LENGTH) {
    errors.push(
      `Battlefield name must not exceed ${MAX_BATTLEFIELD_NAME_LENGTH} characters.`,
    );
  }

  for (const [label, value] of [
    ["Columns", input.columns],
    ["Rows", input.rows],
  ] as const) {
    if (
      !Number.isInteger(value) ||
      value < MIN_BATTLEFIELD_DIMENSION ||
      value > MAX_BATTLEFIELD_DIMENSION
    ) {
      errors.push(
        `${label} must be a whole number between ${MIN_BATTLEFIELD_DIMENSION} and ${MAX_BATTLEFIELD_DIMENSION}.`,
      );
    }
  }

  return errors;
}

export function createBlankEncounter(
  input: NewBattlefieldInput,
): Encounter {
  const errors = validateNewBattlefield(input);

  if (errors.length > 0) {
    throw new RangeError(errors.join(" "));
  }

  const name = input.name.trim();

  return createEncounter({
    name,
    battlefieldName: name,

    dimensions: {
      columns: input.columns,
      rows: input.rows,
    },

    defaultTerrainDefinitionId: WAREHOUSE_FLOOR_ID,
  });
}
