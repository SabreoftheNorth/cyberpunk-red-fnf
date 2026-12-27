
import { z } from "zod";

import type { Encounter } from "../models";

import {
  DOMAIN_SCHEMA_VERSION,
} from "../factories/identity";

import {
  EncounterSchema,
  TimestampSchema,
} from "../validation/schemas";

import {
  validateEncounter,
} from "../validation/encounter";

import type {
  ValidationIssue,
  ValidationResult,
} from "../validation/types";

import type {
  ValidationCatalog,
} from "../validation/catalog";

// ==================================================
// FILE FORMAT
// ==================================================

export const ENCOUNTER_FILE_FORMAT =
  "cyberpunk-red-fnf-encounter";

export const ENCOUNTER_FILE_VERSION = 1;

export interface EncounterExportDocument {
  format: typeof ENCOUNTER_FILE_FORMAT;

  formatVersion: number;

  exportedAt: string;

  encounter: Encounter;
}

// ==================================================
// IMPORT RESULT TYPES
// ==================================================

export type EncounterImportFailureStage =
  | "json"
  | "schema"
  | "domain";

export interface EncounterImportOptions {
  catalog?: ValidationCatalog;

  includeWarnings?: boolean;
}

export interface EncounterImportSuccess {
  success: true;

  document: EncounterExportDocument;

  encounter: Encounter;

  validation: ValidationResult;

  warnings: ValidationIssue[];
}

export interface EncounterImportFailure {
  success: false;

  stage: EncounterImportFailureStage;

  message: string;

  issues: ValidationIssue[];
}

export type EncounterImportResult =
  | EncounterImportSuccess
  | EncounterImportFailure;

// ==================================================
// COMPLETE DOCUMENT SCHEMA
// ==================================================

export const EncounterExportDocumentSchema =
  z.strictObject({
    format: z.literal(
      ENCOUNTER_FILE_FORMAT,
    ),

    formatVersion: z.literal(
      ENCOUNTER_FILE_VERSION,
    ),

    exportedAt: TimestampSchema,

    encounter: EncounterSchema.extend({
      schemaVersion: z.literal(
        DOMAIN_SCHEMA_VERSION,
      ),

      metadata:
        EncounterSchema.shape.metadata.extend({
          schemaVersion: z.literal(
            DOMAIN_SCHEMA_VERSION,
          ),
        }),
    }),
  }) satisfies z.ZodType<EncounterExportDocument>;

// ==================================================
// EXPORT
// ==================================================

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

// ==================================================
// INTERNAL DOCUMENT PARSING
// ==================================================

type DocumentParseResult =
  | {
      success: true;
      document: EncounterExportDocument;
    }
  | EncounterImportFailure;

function parseDocument(
  json: string,
): DocumentParseResult {
  let raw: unknown;

  try {
    raw = JSON.parse(json);
  } catch {
    return {
      success: false,

      stage: "json",

      message: "Invalid encounter JSON.",

      issues: [
        {
          code: "IMPORT_INVALID_JSON",

          severity: "error",

          path: "$",

          message:
            "The document is not valid JSON.",
        },
      ],
    };
  }

  const parsed =
    EncounterExportDocumentSchema.safeParse(
      raw,
    );

  if (!parsed.success) {
    return {
      success: false,

      stage: "schema",

      message:
        "Invalid or unsupported encounter document.",

      issues: parsed.error.issues.map(
        (issue): ValidationIssue => ({
          code: "IMPORT_INVALID_SCHEMA",

          severity: "error",

          path: issue.path.length === 0
            ? "$"
            : issue.path.map(String).join("."),

          message: issue.message,
        }),
      ),
    };
  }

  return {
    success: true,

    document: parsed.data,
  };
}

// ==================================================
// BACKWARD-COMPATIBLE INSPECTION
// ==================================================

export function inspectEncounterExport(
  json: string,
): EncounterExportDocument {
  const result = parseDocument(json);

  if (!result.success) {
    throw new Error(
      result.message +
      " " +
      result.issues.map(
        (issue) =>
          `${issue.path}: ${issue.message}`,
      ).join("; "),
    );
  }

  const { encounter } = result.document;

  if (
    encounter.battlefield.encounterId !==
    encounter.id
  ) {
    throw new Error(
      "Battlefield encounter ID mismatch.",
    );
  }

  for (const combatant of encounter.combatants) {
    if (
      combatant.encounterId !== encounter.id
    ) {
      throw new Error(
        "Combatant encounter ID mismatch.",
      );
    }
  }

  return result.document;
}

// ==================================================
// SAFE IMPORT
// ==================================================

export function safeImportEncounter(
  json: string,
  options: EncounterImportOptions = {},
): EncounterImportResult {
  const parsed = parseDocument(json);

  if (!parsed.success) {
    return parsed;
  }

  const { document } = parsed;

  const { encounter } = document;

  const validation = validateEncounter(
    encounter,
    {
      includeWarnings:
        options.includeWarnings ?? true,
    },
    options.catalog,
  );

  if (!validation.valid) {
    return {
      success: false,

      stage: "domain",

      message:
        "Encounter failed domain validation.",

      issues: validation.issues,
    };
  }

  return {
    success: true,

    document,

    encounter,

    validation,

    warnings: validation.issues.filter(
      (issue) =>
        issue.severity === "warning",
    ),
  };
}

// ==================================================
// THROWING IMPORT CONVENIENCE FUNCTION
// ==================================================

export function importEncounter(
  json: string,
  options: EncounterImportOptions = {},
): Encounter {
  const result = safeImportEncounter(
    json,
    options,
  );

  if (!result.success) {
    throw new Error(
      result.message +
      " " +
      result.issues.map(
        (issue) =>
          `${issue.path}: ${issue.message}`,
      ).join("; "),
    );
  }

  return result.encounter;
}
