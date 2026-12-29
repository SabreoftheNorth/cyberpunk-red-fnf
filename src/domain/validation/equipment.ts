import { getEffectiveStat } from "../rules/effective-stats";
import { canUseOneHand } from "../rules/weapon-preparation";

import type {
  CombatantInstance,
  EquipmentInstance,
} from "../models";

import type { CatalogIndex } from "./catalog";

import { ValidationCollector } from "./collector";

import type {
  ValidationOptions,
  ValidationResult,
} from "./types";

function isNonnegativeInteger(
  value: number,
): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

export function validateEquipment(
  combatant: CombatantInstance,
  catalog?: CatalogIndex,
  path = "combatant",
  options: ValidationOptions = {},
): ValidationResult {
  const collector =
    new ValidationCollector(options);

  const inventory = combatant.inventory;

  const ownedIds = new Set<string>();

  const groups = [
    ["weapons", inventory.weapons],
    ["armor", inventory.armor],
    ["shields", inventory.shields],
    ["ammunition", inventory.ammunition],
    ["attachments", inventory.attachments],
    ["generalItems", inventory.generalItems],
  ] as const;

  function registerItem(
    item: EquipmentInstance,
    itemPath: string,
  ): void {
    if (item.id.trim().length === 0) {
      collector.error(
        "EQUIPMENT_EMPTY_ID",
        `${itemPath}.id`,
        "Equipment ID cannot be empty.",
      );
    }

    if (ownedIds.has(item.id)) {
      collector.error(
        "EQUIPMENT_DUPLICATE_ID",
        `${itemPath}.id`,
        "Equipment instance ID is duplicated.",
      );
    }

    ownedIds.add(item.id);
  }

  // INVENTORY IDENTIFIERS AND DEFINITIONS

  for (const [group, items] of groups) {
    items.forEach((item, index) => {
      const itemPath =
        `${path}.inventory.${group}[${index}]`;

      registerItem(item, itemPath);

      if (
        catalog &&
        !catalog[group].has(item.definitionId)
      ) {
        collector.error(
          "EQUIPMENT_UNKNOWN_DEFINITION",
          `${itemPath}.definitionId`,
          `Unknown definition: ${item.definitionId}`,
        );
      }
    });
  }

  // INSTALLED CYBERWARE

  const installedCyberware =
    combatant.cyberware.installedCyberware;

  const cyberwareIds = new Set(
    installedCyberware.map((item) => item.id),
  );

  installedCyberware.forEach((item, index) => {
    const itemPath =
      `${path}.cyberware.installedCyberware[${index}]`;

    registerItem(item, itemPath);

    if (
      catalog &&
      !catalog.cyberware.has(item.definitionId)
    ) {
      collector.error(
        "CYBERWARE_UNKNOWN_DEFINITION",
        `${itemPath}.definitionId`,
        "Cyberware definition does not exist.",
      );
    }

    if (
      item.parentCyberwareInstanceId !== undefined &&
      (
        !cyberwareIds.has(
          item.parentCyberwareInstanceId,
        ) ||
        item.parentCyberwareInstanceId === item.id
      )
    ) {
      collector.error(
        "CYBERWARE_INVALID_PARENT",
        `${itemPath}.parentCyberwareInstanceId`,
        "Cyberware parent reference is invalid.",
      );
    }
  });

  // LOADOUT REFERENCES

  const activeWeaponId =
    combatant.loadout.activeWeaponId;

  if (
    activeWeaponId !== null &&
    !inventory.weapons.some(
      (weapon) => weapon.id === activeWeaponId,
    )
  ) {
    collector.error(
      "LOADOUT_UNKNOWN_ACTIVE_WEAPON",
      `${path}.loadout.activeWeaponId`,
      "Active weapon is not in the inventory.",
    );
  }

  const occupiedHands = new Set<string>();

  combatant.loadout.hands.forEach(
    (assignment, index) => {
      const handPath =
        `${path}.loadout.hands[${index}]`;

      if (occupiedHands.has(assignment.hand)) {
        collector.error(
          "LOADOUT_DUPLICATE_HAND",
          `${handPath}.hand`,
          "Hand has multiple equipment assignments.",
        );
      }

      occupiedHands.add(assignment.hand);

      if (!ownedIds.has(assignment.equipmentInstanceId)) {
        collector.error(
          "LOADOUT_UNKNOWN_EQUIPMENT",
          `${handPath}.equipmentInstanceId`,
          "Assigned equipment is not owned.",
        );
      }
    },
  );

  // STACK QUANTITIES

  const stackGroups = [
    ["ammunition", inventory.ammunition],
    ["generalItems", inventory.generalItems],
  ] as const;

  for (const [group, stacks] of stackGroups) {
    stacks.forEach((stack, index) => {
      if (!isNonnegativeInteger(stack.quantity)) {
        collector.error(
          "EQUIPMENT_INVALID_QUANTITY",
          `${path}.inventory.${group}[${index}].quantity`,
          "Stack quantity must be a nonnegative integer.",
        );
      }
    });
  }

  // WEAPON STATE

  const assignedAttachments = new Set<string>();

  inventory.weapons.forEach((weapon, index) => {
    const weaponPath =
      `${path}.inventory.weapons[${index}]`;

    const definition =
      catalog?.weapons.get(weapon.definitionId);

    let totalLoaded = 0;

    weapon.loadedAmmo.forEach((ammo, ammoIndex) => {
      const ammoPath =
        `${weaponPath}.loadedAmmo[${ammoIndex}]`;

      if (!isNonnegativeInteger(ammo.quantity)) {
        collector.error(
          "AMMO_INVALID_LOADED_QUANTITY",
          `${ammoPath}.quantity`,
          "Loaded ammunition quantity is invalid.",
        );
      } else {
        totalLoaded += ammo.quantity;
      }

      const ammoDefinition =
        catalog?.ammunition.get(
          ammo.ammunitionDefinitionId,
        );

      if (catalog && !ammoDefinition) {
        collector.error(
          "AMMO_UNKNOWN_DEFINITION",
          `${ammoPath}.ammunitionDefinitionId`,
          "Loaded ammunition definition does not exist.",
        );
      }

      const feed = definition?.ammunitionFeed;

      if (
        feed &&
        feed.type !== "none" &&
        ammoDefinition &&
        !feed.compatibleAmmoTypeIds.includes(
          ammoDefinition.ammunitionTypeId,
        )
      ) {
        collector.error(
          "AMMO_INCOMPATIBLE_TYPE",
          `${ammoPath}.ammunitionDefinitionId`,
          "Ammunition is incompatible with this weapon.",
        );
      }
    });

    if (
      weapon.magazineCapacityOverride !== undefined &&
      !isNonnegativeInteger(
        weapon.magazineCapacityOverride,
      )
    ) {
      collector.error(
        "WEAPON_INVALID_CAPACITY_OVERRIDE",
        `${weaponPath}.magazineCapacityOverride`,
        "Magazine capacity override is invalid.",
      );
    }

    if (definition) {
      const feed = definition.ammunitionFeed;

      if (definition.source.packId === "core" && definition.source.origin === "official") {
        const hands = combatant.loadout.hands.filter(h => h.equipmentInstanceId === weapon.id).length;
        let body = 0;
        if (hands === 1 && definition.handsRequired === 2 && definition.weaponCategory === "melee") {
          try {
            body = getEffectiveStat(combatant.stats, "BODY");
          } catch {
            collector.error("WEAPON_INVALID_BODY", weaponPath, "Cannot determine effective BODY.");
          }
        }
        if (hands === 1 && !canUseOneHand(definition, body)) {
          collector.error("WEAPON_INVALID_HANDS", weaponPath,
            definition.name + " needs its design grip or must be stowed. BODY 8+ permits one hand for two-handed melee.");
        }
        if (feed.type === "none" && (weapon.magazineCapacityOverride !== undefined || weapon.loadedAmmo.length)) {
          collector.error("WEAPON_INVALID_FEED", weaponPath, "Melee weapons cannot have a magazine.");
        }
        if (new Set(weapon.loadedAmmo.map(a => a.ammunitionDefinitionId)).size > 1) {
          collector.error("WEAPON_MIXED_AMMO", weaponPath, "Use one ammunition type per magazine.");
        }
      }

      if (
        feed.type !== "magazine" &&
        totalLoaded > 0
      ) {
        collector.error(
          "WEAPON_UNEXPECTED_LOADED_AMMO",
          `${weaponPath}.loadedAmmo`,
          "Weapon does not use a loaded magazine.",
        );
      }

      if (feed.type === "magazine") {
        const capacity =
          weapon.magazineCapacityOverride ??
          feed.capacity;

        if (totalLoaded > capacity) {
          collector.error(
            "WEAPON_MAGAZINE_OVER_CAPACITY",
            `${weaponPath}.loadedAmmo`,
            "Loaded ammunition exceeds magazine capacity.",
          );
        }
      }
    }

    weapon.attachmentInstanceIds.forEach(
      (attachmentId, attachmentIndex) => {
        const attachmentPath =
          `${weaponPath}.attachmentInstanceIds[${attachmentIndex}]`;

        if (
          !inventory.attachments.some(
            (attachment) =>
              attachment.id === attachmentId,
          )
        ) {
          collector.error(
            "WEAPON_UNKNOWN_ATTACHMENT",
            attachmentPath,
            "Weapon attachment is not owned.",
          );
        }

        if (assignedAttachments.has(attachmentId)) {
          collector.error(
            "WEAPON_DUPLICATE_ATTACHMENT",
            attachmentPath,
            "Attachment is assigned more than once.",
          );
        }

        assignedAttachments.add(attachmentId);
      },
    );
  });

  // ARMOR STATE

  // Core p. 350. Pair tracks in inventory order within each location.
  for (const definition of catalog?.armor.values() ?? []) {
    if (!definition.pairedSuit) continue;
    const pieces = inventory.armor.filter((item) => item.definitionId === definition.id);
    const heads = pieces.filter((item) => item.location === "head");
    const bodies = pieces.filter((item) => item.location === "body");
    if (heads.length !== bodies.length ||
        heads.some((head, i) => head.equipped !== bodies[i]?.equipped) ||
        heads.filter((item) => item.equipped).length > 1) {
      collector.error("ARMOR_INVALID_SUIT", path + ".inventory.armor",
        definition.name + " requires both locations and only one worn suit (Core p. 350).");
    }
  }

  inventory.armor.forEach((armor, index) => {
    const armorPath =
      `${path}.inventory.armor[${index}]`;

    if (
      !isNonnegativeInteger(armor.maximumSP) ||
      !isNonnegativeInteger(armor.currentSP) ||
      armor.currentSP > armor.maximumSP
    ) {
      collector.error(
        "ARMOR_INVALID_SP",
        armorPath,
        "Armor stopping power is inconsistent.",
      );
    }

    const definition =
      catalog?.armor.get(armor.definitionId);

    if (
      definition &&
      !definition.supportedLocations.includes(
        armor.location,
      )
    ) {
      collector.error(
        "ARMOR_UNSUPPORTED_LOCATION",
        `${armorPath}.location`,
        "Armor definition does not support this location.",
      );
    }
  });

  // SHIELD STATE

  inventory.shields.forEach((shield, index) => {
    if (
      !isNonnegativeInteger(shield.maximumHP) ||
      !isNonnegativeInteger(shield.currentHP) ||
      shield.currentHP > shield.maximumHP
    ) {
      collector.error(
        "SHIELD_INVALID_HP",
        `${path}.inventory.shields[${index}]`,
        "Shield HP is inconsistent.",
      );
    }
  });

  return collector.result();
}
