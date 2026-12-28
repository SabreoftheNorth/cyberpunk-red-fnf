
import { z } from "zod";

import type {
  BattlefieldTemplate,
} from "../models";

import {
  DOMAIN_SCHEMA_VERSION,
} from "../factories/identity";

import {
  BattlefieldTemplateSchema,
} from "../validation/schemas/battlefield";

import {
  TimestampSchema,
} from "../validation/schemas/common";

import {
  validateBattlefield,
} from "../validation/battlefield";

import type {
  CatalogIndex,
} from "../validation/catalog";

// ==================================================
// File format
// ==================================================

export const BATTLEFIELD_FILE_FORMAT =
  "cyberpunk-red-fnf-battlefield";

export const BATTLEFIELD_FILE_VERSION = 1;

export const MAX_BATTLEFIELD_FILE_BYTES =
  10 * 1024 * 1024;

export interface BattlefieldExportDocument {
  format: typeof BATTLEFIELD_FILE_FORMAT;

  formatVersion: typeof BATTLEFIELD_FILE_VERSION;

  exportedAt: string;

  template: BattlefieldTemplate;
}

export interface BattlefieldImportOptions {
  catalog?: CatalogIndex;
}

export interface BattlefieldImportIssue {
  path: string;
  message: string;
}

export interface BattlefieldImportFailure {
  success: false;

  stage:
    | "size"
    | "json"
    | "schema"
    | "domain";

  message: string;

  issues: BattlefieldImportIssue[];
}

export interface BattlefieldImportSuccess {
  success: true;

  document: BattlefieldExportDocument;

  template: BattlefieldTemplate;

  warnings: BattlefieldImportIssue[];
}

export type BattlefieldImportResult =
  | BattlefieldImportSuccess
  | BattlefieldImportFailure;

// ==================================================
// Document schema
// ==================================================

export const BattlefieldExportDocumentSchema =
  z.strictObject({
    format: z.literal(
      BATTLEFIELD_FILE_FORMAT,
    ),

    formatVersion: z.literal(
      BATTLEFIELD_FILE_VERSION,
    ),

    exportedAt: TimestampSchema,

    template: BattlefieldTemplateSchema.extend({
      metadata:
        BattlefieldTemplateSchema.shape.metadata.extend({
          schemaVersion: z.literal(
            DOMAIN_SCHEMA_VERSION,
          ),
        }),
    }),
  }) satisfies z.ZodType<BattlefieldExportDocument>;

// ==================================================
// Failure helper
// ==================================================

function failure(
  stage: BattlefieldImportFailure["stage"],
  message: string,
  issues: BattlefieldImportIssue[] = [],
): BattlefieldImportFailure {
  return {
    success: false,
    stage,
    message,
    issues,
  };
}

// ==================================================
// Template domain validation
// ==================================================

function validateTemplate(
  template: BattlefieldTemplate,
  catalog?: CatalogIndex,
) {
  const issues: BattlefieldImportIssue[] = [];

  const warnings: BattlefieldImportIssue[] = [];

  const { columns, rows } =
    template.grid.dimensions;

  if (
    columns > 100 ||
    rows > 100
  ) {
    issues.push({
      path: "template.grid.dimensions",
      message:
        "Battlefield dimensions cannot exceed 100 × 100.",
    });
  }

  if (
    template.name.trim().length === 0 ||
    template.name.trim().length > 80
  ) {
    issues.push({
      path: "template.name",
      message:
        "Battlefield name must contain 1–80 characters.",
    });
  }

  if (template.grid.cellSize !== 2) {
    issues.push({
      path: "template.grid.cellSize",
      message:
        "Battlefield squares must represent 2 m/yd.",
    });
  }

  // Version 1 templates do not contain
  // encounter-specific deployment configuration.

  if (
    template.deployment.zones.length > 0 ||
    template.deployment.spawnPoints.length > 0
  ) {
    issues.push({
      path: "template.deployment",
      message:
        "Version 1 templates require an empty deployment layer.",
    });
  }

  // Validate the original layout before
  // instantiation regenerates its identities.

  const validation = validateBattlefield(
    {
      ...template,

      id: template.id,

      templateId: template.id,

      encounterId: "template-validation",
    },

    catalog,

    new Set<string>(),

    {
      includeWarnings: true,
    },
  );

  for (const issue of validation.issues) {
    const entry = {
      path: issue.path,
      message: issue.message,
    };

    if (issue.severity === "error") {
      issues.push(entry);
    } else {
      warnings.push(entry);
    }
  }

  if (template.backgrounds.length > 0) {
    warnings.push({
      path: "template.backgrounds",
      message:
        "Background asset references are preserved, but image files are not embedded.",
    });
  }

  return {
    issues,
    warnings,
  };
}

// ==================================================
// Safe import
// ==================================================

export function safeImportBattlefield(
  json: string,

  options: BattlefieldImportOptions = {},
): BattlefieldImportResult {
  const size =
    new TextEncoder().encode(json).byteLength;

  if (size > MAX_BATTLEFIELD_FILE_BYTES) {
    return failure(
      "size",
      "Battlefield file exceeds the 10 MiB limit.",
    );
  }

  let raw: unknown;

  try {
    raw = JSON.parse(json);
  } catch {
    return failure(
      "json",
      "Invalid battlefield JSON.",
      [
        {
          path: "$",
          message:
            "The document is not valid JSON.",
        },
      ],
    );
  }

  const parsed =
    BattlefieldExportDocumentSchema.safeParse(
      raw,
    );

  if (!parsed.success) {
    return failure(
      "schema",
      "Invalid or unsupported battlefield document.",
      parsed.error.issues.map((issue) => ({
        path:
          issue.path.length === 0
            ? "$"
            : issue.path.map(String).join("."),

        message: issue.message,
      })),
    );
  }

  const document = parsed.data;

  const validation = validateTemplate(
    document.template,
    options.catalog,
  );

  if (validation.issues.length > 0) {
    return failure(
      "domain",
      "Battlefield failed domain validation.",
      validation.issues,
    );
  }

  return {
    success: true,

    document,

    template: document.template,

    warnings: validation.warnings,
  };
}

// ==================================================
// Error formatting
// ==================================================

export function formatBattlefieldImportError(
  result: BattlefieldImportFailure,
): string {
  const details = result.issues
    .map(
      (issue) =>
        `${issue.path}: ${issue.message}`,
    )
    .join("\n");

  return details
    ? `${result.message}\n${details}`
    : result.message;
}

// ==================================================
// Throwing import convenience function
// ==================================================

export function importBattlefield(
  json: string,

  options: BattlefieldImportOptions = {},
): BattlefieldTemplate {
  const result = safeImportBattlefield(
    json,
    options,
  );

  if (!result.success) {
    throw new Error(
      formatBattlefieldImportError(result),
    );
  }

  return result.template;
}

// ==================================================
// Export
// ==================================================

export function serializeBattlefield(
  template: BattlefieldTemplate,

  exportedAt = new Date().toISOString(),

  options: BattlefieldImportOptions = {},
): string {
  const document: BattlefieldExportDocument = {
    format: BATTLEFIELD_FILE_FORMAT,

    formatVersion: BATTLEFIELD_FILE_VERSION,

    exportedAt,

    template,
  };

  const json = JSON.stringify(
    document,
    null,
    2,
  );

  // Do not produce a file that our own
  // importer would reject.

  const validation = safeImportBattlefield(
    json,
    options,
  );

  if (!validation.success) {
    throw new Error(
      formatBattlefieldImportError(
        validation,
      ),
    );
  }

  return json;
}
