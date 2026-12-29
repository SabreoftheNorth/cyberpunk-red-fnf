
import type {
  SkillDefinition,
  RoleDefinition,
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
  rangeTables?: Readonly<Record<string, readonly (number | null)[]>>;
  skills?: readonly SkillDefinition[];
  roles?: readonly RoleDefinition[];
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
  rangeTables?: ValidationCatalog["rangeTables"];
  skills?: Map<string, SkillDefinition>;
  roles?: Map<string, RoleDefinition>;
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
    rangeTables: catalog.rangeTables,
    skills: catalog.skills && indexDefinitions(catalog.skills),
    roles: catalog.roles && indexDefinitions(catalog.roles),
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
    ["skills", catalog.skills ?? []],
    ["roles", catalog.roles ?? []],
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
      group === "skills" ||
      group === "roles" ||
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

  for (const [id, row] of Object.entries(catalog.rangeTables ?? {})) {
    if (row.length !== 8 || row.some(dv => dv !== null && (!Number.isSafeInteger(dv) || dv <= 0))) {
      collector.error("CATALOG_INVALID_RANGE_TABLE", "catalog.rangeTables." + id,
        "Expected eight single-shot bands with positive integer DVs or N/A.");
    }
  }

  catalog.weapons.forEach((weapon, i) => {
    const feed = weapon.ammunitionFeed;
    const core = weapon.source.packId === "core" && weapon.source.origin === "official";
    if (core && (!weapon.attackProfiles.length || ![1, 2].includes(weapon.handsRequired))) {
      collector.error("CATALOG_INVALID_WEAPON", `catalog.weapons[${i}]`, "Missing profile or invalid design.");
    }
    weapon.attackProfiles.forEach((profile, j) => {
      if (index.skills && !index.skills.has(profile.skillId)) {
        collector.error("CATALOG_UNKNOWN_SKILL",
          `catalog.weapons[${i}].attackProfiles[${j}].skillId`,
          "Weapon profile references an unknown skill.");
      }
      if (!core) return;
      const path = `catalog.weapons[${i}].attackProfiles[${j}]`;
      if (!profile.damage || profile.damage.sides !== 6 ||
          !Number.isSafeInteger(profile.damage.count) || profile.damage.count < 1 ||
          ![1, 2].includes(profile.rateOfFire)) {
        collector.error("CATALOG_INVALID_PROFILE", path, "Invalid damage dice or ROF.");
      }
      if (weapon.weaponCategory === "melee") {
        if (profile.mode !== "melee" || profile.rangeTableId || feed.type !== "none" ||
            profile.ammunitionCost !== 0 || profile.compatibleAmmoTypeIds?.length) {
          collector.error("CATALOG_INVALID_MELEE", path, "Invalid melee profile or ammunition feed.");
        }
      } else {
        if (profile.mode !== "single-shot" || !profile.rangeTableId ||
            !Object.hasOwn(catalog.rangeTables ?? {}, profile.rangeTableId)) {
          collector.error("CATALOG_INVALID_RANGE", path, "Missing single-shot range table.");
        }
        if (feed.type !== "magazine" || !feed.capacity || profile.ammunitionCost !== 1 ||
            feed.compatibleAmmoTypeIds.length !== 1 || profile.compatibleAmmoTypeIds?.length !== 1 ||
            profile.compatibleAmmoTypeIds[0] !== feed.compatibleAmmoTypeIds[0] ||
            !catalog.ammunition.some(a => a.ammunitionTypeId === feed.compatibleAmmoTypeIds[0])) {
          collector.error("CATALOG_INVALID_FEED", path, "Invalid or incompatible single-shot ammunition.");
        }
      }
    });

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
