
import type {
  WeaponDefinition,
  WeaponInstance,
  ArmorDefinition,
  ArmorInstance,
  ShieldDefinition,
  ShieldInstance,
  AmmunitionDefinition,
  AmmunitionStack,
  HitLocation,
} from "../models";

import {
  createEntityId,
  DEFAULT_FACTORY_CONTEXT,
} from "./identity";

import type {
  FactoryContext,
} from "./identity";

export function createWeaponInstance(
  definition: WeaponDefinition,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): WeaponInstance {
  return {
    id: createEntityId(context),
    definitionId: definition.id,

    condition: "functional",
    quality: definition.defaultQuality,

    loadedAmmo: [],
    malfunctioned: false,
    attachmentInstanceIds: [],
  };
}

export function createArmorInstance(
  definition: ArmorDefinition,
  location: HitLocation,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): ArmorInstance {
  if (!definition.supportedLocations.includes(location)) {
    throw new Error(
      `Armor does not support location: ${location}`,
    );
  }

  return {
    id: createEntityId(context),
    definitionId: definition.id,

    condition: "functional",
    location,

    maximumSP: definition.stoppingPower,
    currentSP: definition.stoppingPower,

    equipped: false,
  };
}

export function createShieldInstance(
  definition: ShieldDefinition,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): ShieldInstance {
  return {
    id: createEntityId(context),
    definitionId: definition.id,

    condition: "functional",

    maximumHP: definition.maximumHP,
    currentHP: definition.maximumHP,

    equipped: false,
  };
}

export function createAmmunitionStack(
  definition: AmmunitionDefinition,
  quantity: number,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): AmmunitionStack {
  if (
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    throw new RangeError(
      "Ammunition quantity must be a positive integer.",
    );
  }

  return {
    id: createEntityId(context),
    definitionId: definition.id,

    condition: "functional",
    quantity,
  };
}
