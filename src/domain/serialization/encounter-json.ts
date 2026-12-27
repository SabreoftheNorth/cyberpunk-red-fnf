
import { z } from "zod";

import type {
  Encounter,
} from "../models";

import {
  DOMAIN_SCHEMA_VERSION,
} from "../factories/identity";

export const ENCOUNTER_FILE_FORMAT =
  "cyberpunk-red-fnf-encounter";

export const ENCOUNTER_FILE_VERSION = 1;

export interface EncounterExportDocument {
  format: typeof ENCOUNTER_FILE_FORMAT;

  formatVersion: number;

  exportedAt: string;

  encounter: Encounter;
}

const EncounterEnvelopeSchema = z.object({
  format: z.literal(ENCOUNTER_FILE_FORMAT),

  formatVersion: z.literal(
    ENCOUNTER_FILE_VERSION,
  ),

  exportedAt: z.string(),

  encounter: z.object({
    id: z.string().min(1),

    schemaVersion: z.literal(
      DOMAIN_SCHEMA_VERSION,
    ),

    name: z.string().min(1),

    status: z.enum([
      "preparation",
      "initiative",
      "active",
      "paused",
      "completed",
      "abandoned",
    ]),

    settings: z.object({
      ruleMode: z.enum([
        "strict",
        "assisted",
        "sandbox",
      ]),

      diceMode: z.enum([
        "automatic",
        "manual",
        "mixed",
      ]),

      allowHomebrew: z.boolean(),
    }),

    narrative: z.object({
      objectives: z.array(z.string()),
    }),

    battlefield: z.object({
      id: z.string().min(1),

      encounterId: z.string().min(1),

      grid: z.object({
        dimensions: z.object({
          columns: z.number().int().positive(),
          rows: z.number().int().positive(),
        }),

        cellSize: z.literal(2),
      }),
    }),

    combatants: z.array(
      z.object({
        id: z.string().min(1),

        encounterId: z.string().min(1),

        identity: z.object({
          name: z.string().min(1),
        }),
      }),
    ),

    factions: z.object({
      factions: z.array(z.unknown()),
      relationships: z.array(z.unknown()),
    }),

    combat: z.object({
      clock: z.object({
        roundNumber:
          z.number().int().nonnegative(),

        completedRounds:
          z.number().int().nonnegative(),

        totalTurnsCompleted:
          z.number().int().nonnegative(),
      }),

      initiative: z.object({
        entries: z.array(z.unknown()),
      }),

      heldActions: z.array(z.unknown()),

      ongoingTasks: z.array(z.unknown()),
    }),

    conclusion: z.unknown(),

    metadata: z.object({
      createdAt: z.string(),
      updatedAt: z.string(),
      schemaVersion: z.number().int(),
    }),

    tags: z.array(z.string()),
  }),
});

export function serializeEncounter(
  encounter: Encounter,
  exportedAt = new Date().toISOString(),
): string {
  const document: EncounterExportDocument = {
    format: ENCOUNTER_FILE_FORMAT,

    formatVersion: ENCOUNTER_FILE_VERSION,

    exportedAt,

    encounter,
  };

  return JSON.stringify(document, null, 2);
}

/**
 * Preliminary import inspection.
 *
 * This validates the file envelope and selected
 * structural fields, but does not yet establish
 * that the entire encounter is valid.
 */
export function inspectEncounterExport(
  json: string,
): unknown {
  let document: unknown;

  try {
    document = JSON.parse(json);
  } catch {
    throw new Error(
      "Invalid encounter JSON.",
    );
  }

  const result =
    EncounterEnvelopeSchema.safeParse(document);

  if (!result.success) {
    throw new Error(
      "Invalid or unsupported encounter document: " +
      result.error.message,
    );
  }

  const encounter = result.data.encounter;

  if (
    encounter.battlefield.encounterId !==
    encounter.id
  ) {
    throw new Error(
      "Battlefield encounter ID mismatch.",
    );
  }

  for (const combatant of encounter.combatants) {
    if (combatant.encounterId !== encounter.id) {
      throw new Error(
        "Combatant encounter ID mismatch.",
      );
    }
  }

  // Return the original document so that fields
  // outside the preliminary schema are preserved.
  return document;
}
