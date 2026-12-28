
import type {
  Encounter,
} from "../../domain/models";

import {
  WAREHOUSE_CONTENT,
} from "../../domain/fixtures";

import {
  createCatalogIndex,
} from "../../domain/validation/catalog";

import {
  serializeBattlefield,
  safeImportBattlefield,
  formatBattlefieldImportError,
} from "../../domain/serialization/battlefield-json";

import {
  createBattlefieldTemplate,
  instantiateBattlefieldTemplate,
} from "./battlefield-template";

export interface BattlefieldFile {
  filename: string;
  json: string;
}

export interface ImportedBattlefield {
  encounter: Encounter;
  templateName: string;
  warnings: string[];
}

// ==================================================
// Filename generation
// ==================================================

export function createBattlefieldFilename(
  name: string,
): string {
  const normalized = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");

  return `${
    normalized || "battlefield"
  }.battlefield.json`;
}

// ==================================================
// Export an encounter's battlefield
// ==================================================

export function exportBattlefieldFile(
  encounter: Encounter,
): BattlefieldFile {
  const template =
    createBattlefieldTemplate(encounter);

  const catalog =
    createCatalogIndex(WAREHOUSE_CONTENT);

  const json = serializeBattlefield(
    template,

    new Date().toISOString(),

    {
      catalog,
    },
  );

  return {
    filename:
      createBattlefieldFilename(
        template.name,
      ),

    json,
  };
}

// ==================================================
// Import a battlefield as a fresh encounter
// ==================================================

export function importBattlefieldFile(
  json: string,
): ImportedBattlefield {
  const catalog =
    createCatalogIndex(WAREHOUSE_CONTENT);

  const result = safeImportBattlefield(
    json,

    {
      catalog,
    },
  );

  if (!result.success) {
    throw new Error(
      formatBattlefieldImportError(result),
    );
  }

  const encounter =
    instantiateBattlefieldTemplate(
      result.template,
    );

  return {
    encounter,

    templateName:
      result.template.name,

    warnings: result.warnings.map(
      (warning) => warning.message,
    ),
  };
}
