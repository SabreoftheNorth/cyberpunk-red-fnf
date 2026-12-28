
import {
  createCombatantTemplate,
  createWeaponInstance,
  createArmorInstance,
  createAmmunitionStack,
  createEmptyInventory,
} from "../../domain/factories";

import type {
  CombatantTemplate,
  CombatantClassification,
} from "../../domain/models";

import {
  WAREHOUSE_STATS,
  WAREHOUSE_PISTOL,
  WAREHOUSE_ARMOR,
  WAREHOUSE_AMMUNITION,
} from "../../domain/fixtures/warehouse-content";

export type DevelopmentCombatantKind =
  | "edgerunner"
  | "security"
  | "civilian";

export function createDevelopmentTemplate(
  kind: DevelopmentCombatantKind,
  name: string,
): CombatantTemplate {
  const inventory = createEmptyInventory();

  const classification: CombatantClassification =
    kind === "edgerunner"
      ? "player-character"
      : "non-player-character";

  const armed = kind !== "civilian";

  const weapon = armed
    ? createWeaponInstance(WAREHOUSE_PISTOL)
    : null;

  if (weapon) {
    const armor =
      createArmorInstance(
        WAREHOUSE_ARMOR,
        "body",
      );

    weapon.loadedAmmo = [
      {
        ammunitionDefinitionId:
          WAREHOUSE_AMMUNITION.id,

        quantity: 8,
      },
    ];

    armor.equipped = true;

    inventory.weapons.push(weapon);

    inventory.armor.push(armor);

    inventory.ammunition.push(
      createAmmunitionStack(
        WAREHOUSE_AMMUNITION,
        16,
      ),
    );
  }

  return createCombatantTemplate({
    identity: {
      name: name.trim(),
    },

    stats: { ...WAREHOUSE_STATS },

    maximumHP: 35,

    classification,

    inventory,

    loadout: {
      hands: weapon
        ? [
            {
              hand: "right",
              equipmentInstanceId: weapon.id,
            },
          ]
        : [],

      activeWeaponId: weapon?.id ?? null,
    },

    source: {
      origin: "custom",
      packId: "development-deployment",
    },

    tags: [
      "development",
      kind,
    ],
  });
}
