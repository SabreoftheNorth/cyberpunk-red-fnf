
import {
  STAT_KEYS,
  STAT_LABELS,
} from "../../../domain/models";

import type {
  CombatantInstance,
  StatKey,
} from "../../../domain/models";

import {
  resolveSheet,
} from "../../../domain/rules";

import { WORKSPACE_INDEX } from "../../../content/catalog";

export interface InspectorDefinition {
  id: string;
  name: string;
}

export interface InspectorCatalog {
  weapons?: readonly InspectorDefinition[];
  armor?: readonly InspectorDefinition[];
  ammunition?: readonly InspectorDefinition[];
  skills?: readonly InspectorDefinition[];
  roles?: readonly (
    InspectorDefinition & {
      abilityName?: string;
    }
  )[];
  injuries?: readonly InspectorDefinition[];
  statusEffects?: readonly InspectorDefinition[];
}

export interface InspectorStat {
  key: StatKey;
  label: string;
  base: number;
  effective: number;
  difference: number;
}

export function resolveInspectorName(
  id: string,
  definitions: readonly InspectorDefinition[] = [],
): string {
  return (
    definitions.find(
      (definition) => definition.id === id,
    )?.name ?? id
  );
}

export function getInspectorStats(
  combatant: CombatantInstance,
): InspectorStat[] {
  const { stats } = resolveSheet(combatant, WORKSPACE_INDEX.armor);
  return STAT_KEYS.map((key) => {
    const result = stats[key];

    return {
      key,
      label: STAT_LABELS[key],
      base: result.baseValue,
      effective: result.effectiveValue,
      difference:
        result.effectiveValue -
        result.baseValue,
    };
  });
}

export function getEquippedArmor(
  combatant: CombatantInstance,
  location: "head" | "body",
) {
  return combatant.inventory.armor.filter(
    (armor) =>
      armor.equipped &&
      armor.location === location,
  );
}

export function getActiveWeapon(
  combatant: CombatantInstance,
) {
  return (
    combatant.inventory.weapons.find(
      (weapon) =>
        weapon.id ===
        combatant.loadout.activeWeaponId,
    ) ?? null
  );
}

export function getWeaponAmmunition(
  combatant: CombatantInstance,
  weaponId: string,
) {
  const weapon =
    combatant.inventory.weapons.find(
      (item) => item.id === weaponId,
    );

  if (!weapon) {
    return [];
  }

  return weapon.loadedAmmo.map((ammo) => ({
    definitionId:
      ammo.ammunitionDefinitionId,

    loaded: ammo.quantity,

    reserve:
      combatant.inventory.ammunition
        .filter(
          (stack) =>
            stack.definitionId ===
            ammo.ammunitionDefinitionId,
        )
        .reduce(
          (total, stack) =>
            total + stack.quantity,
          0,
        ),
  }));
}

export function getInspectorSkills(
  combatant: CombatantInstance,
  catalog: InspectorCatalog = {},
) {
  return combatant.skills.map((skill) => ({
    id: skill.skillId,

    name: resolveInspectorName(
      skill.skillId,
      catalog.skills,
    ),

    specialization:
      skill.specialization ?? null,

    mode: skill.mode,

    value:
      skill.mode === "level"
        ? skill.level
        : skill.base,
  }));
}
