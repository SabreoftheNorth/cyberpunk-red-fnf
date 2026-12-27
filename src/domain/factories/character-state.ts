
import type {
  StatBlock,
  StatState,
  LuckState,
  HumanityState,
  HealthState,
  MaximumHPMode,
  Inventory,
  EquipmentLoadout,
  RoleState,
  CyberwareState,
} from "../models";

export function createStatState(
  base: StatBlock,
): StatState {
  return {
    base: { ...base },
    modifiers: [],
  };
}

export function createLuckState(
  maximum: number,
  available = true,
): LuckState {
  return {
    available,
    maximum,
    remaining: available ? maximum : 0,
  };
}

export function createHumanityState(
  maximum: number,
  current = maximum,
): HumanityState {
  return {
    maximum,
    current,
  };
}

export function createHealthState(
  maximumHP: number,
  maximumMode: MaximumHPMode = "manual",
): HealthState {
  if (
    !Number.isInteger(maximumHP) ||
    maximumHP <= 0
  ) {
    throw new RangeError(
      "Maximum HP must be a positive integer.",
    );
  }

  return {
    hitPoints: {
      maximum: maximumHP,
      current: maximumHP,
      maximumMode,
    },

    lifeState: "alive",
    consciousness: "conscious",

    deathSave: {
      basePenalty: 0,
      accumulatedPenalty: 0,
      successfulSaves: 0,
      failedSaves: 0,
      lastRoll: null,
      lastResult: null,
    },

    stabilization: {
      stabilized: false,
    },
  };
}

export function createEmptyInventory(): Inventory {
  return {
    weapons: [],
    armor: [],
    shields: [],
    ammunition: [],
    attachments: [],
    generalItems: [],
  };
}

export function createEmptyLoadout(): EquipmentLoadout {
  return {
    hands: [],
    activeWeaponId: null,
  };
}

export function createEmptyRoleState(): RoleState {
  return {
    roles: [],
    resources: [],
    allocations: [],
  };
}

export function createEmptyCyberwareState(): CyberwareState {
  return {
    installedCyberware: [],
  };
}
