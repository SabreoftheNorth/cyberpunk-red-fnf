
import type {
  WeaponDefinition,
  ArmorDefinition,
  ShieldDefinition,
  AmmunitionDefinition,
  AttachmentDefinition,
  CyberwareDefinition,
  EquipmentDefinition,
  TerrainDefinition,
  CoverDefinition,
  BattlefieldObjectDefinition,
} from "../models";

import { ValidationCollector } from "./collector";

import type {
  ValidationResult,
  ValidationOptions,
} from "./types";

export interface ValidationCatalog {
  weapons: readonly WeaponDefinition[];
  armor: readonly ArmorDefinition[];
  ammunition: readonly AmmunitionDefinition[];

  shields?: readonly ShieldDefinition[];
  attachments?: readonly AttachmentDefinition[];
  cyberware?: readonly CyberwareDefinition[];
  generalItems?: readonly EquipmentDefinition[];

  terrain: readonly TerrainDefinition[];
  cover: readonly CoverDefinition[];
  battlefieldObjects:
    readonly BattlefieldObjectDefinition[];
}

export interface CatalogIndex {
  weapons: Map<string, WeaponDefinition>;
  armor: Map<string, ArmorDefinition>;
  shields: Map<string, ShieldDefinition>;
  ammunition: Map<string, AmmunitionDefinition>;
  attachments: Map<string, AttachmentDefinition>;
  cyberware: Map<string, CyberwareDefinition>;
  generalItems: Map<string, EquipmentDefinition>;

  terrain: Map<string, TerrainDefinition>;
  cover: Map<string, CoverDefinition>;
  battlefieldObjects:
    Map<string, BattlefieldObjectDefinition>;
}

function indexDefinitions<T extends { id: string }>(
  definitions: readonly T[],
): Map<string, T> {
  return new Map(
    definitions.map((definition) => [
      definition.id,
      definition,
    ]),
  );
}

export function createCatalogIndex(
  catalog: ValidationCatalog,
): CatalogIndex {
  return {
    weapons: indexDefinitions(catalog.weapons),
    armor: indexDefinitions(catalog.armor),
    ammunition: indexDefinitions(catalog.ammunition),

    shields: indexDefinitions(catalog.shields ?? []),

    attachments:
      indexDefinitions(catalog.attachments ?? []),

    cyberware:
      indexDefinitions(catalog.cyberware ?? []),

    generalItems:
      indexDefinitions(catalog.generalItems ?? []),

    terrain: indexDefinitions(catalog.terrain),
    cover: indexDefinitions(catalog.cover),

    battlefieldObjects:
      indexDefinitions(catalog.battlefieldObjects),
  };
}

export function validateCatalog(
  catalog: ValidationCatalog,
  options: ValidationOptions = {},
): ValidationResult {
  const collector =
    new ValidationCollector(options);

  const equipmentIds = new Set<string>();

  const groups = [
    ["weapons", catalog.weapons],
    ["armor", catalog.armor],
    ["ammunition", catalog.ammunition],
    ["shields", catalog.shields ?? []],
    ["attachments", catalog.attachments ?? []],
    ["cyberware", catalog.cyberware ?? []],
    ["generalItems", catalog.generalItems ?? []],
    ["terrain", catalog.terrain],
    ["cover", catalog.cover],
    ["battlefieldObjects", catalog.battlefieldObjects],
  ] as const;

  for (const [group, definitions] of groups) {
    const ids =
      group === "terrain" ||
      group === "cover" ||
      group === "battlefieldObjects"
        ? new Set<string>()
        : equipmentIds;

    definitions.forEach((definition, index) => {
      const path = `catalog.${group}[${index}].id`;

      if (definition.id.trim().length === 0) {
        collector.error(
          "CATALOG_EMPTY_ID",
          path,
          "Definition ID cannot be empty.",
        );
      }

      if (ids.has(definition.id)) {
        collector.error(
          "CATALOG_DUPLICATE_ID",
          path,
          `Duplicate definition ID: ${definition.id}`,
        );
      }

      ids.add(definition.id);
    });
  }

  const index = createCatalogIndex(catalog);

  catalog.weapons.forEach((weapon, i) => {
    const feed = weapon.ammunitionFeed;

    if (
      feed.type === "magazine" &&
      (
        !Number.isSafeInteger(feed.capacity) ||
        feed.capacity < 0
      )
    ) {
      collector.error(
        "CATALOG_INVALID_MAGAZINE_CAPACITY",
        `catalog.weapons[${i}].ammunitionFeed.capacity`,
        "Magazine capacity must be a nonnegative integer.",
      );
    }
  });

  catalog.cover.forEach((cover, i) => {
    if (
      !Number.isSafeInteger(cover.maximumHP) ||
      cover.maximumHP < 0
    ) {
      collector.error(
        "CATALOG_INVALID_COVER_HP",
        `catalog.cover[${i}].maximumHP`,
        "Cover maximum HP is invalid.",
      );
    }
  });

  catalog.battlefieldObjects.forEach((object, i) => {
    if (
      object.defaultCoverDefinitionId !== undefined &&
      !index.cover.has(object.defaultCoverDefinitionId)
    ) {
      collector.error(
        "CATALOG_UNKNOWN_COVER",
        `catalog.battlefieldObjects[${i}].defaultCoverDefinitionId`,
        "Referenced cover definition does not exist.",
      );
    }
  });

  return collector.result();
}
