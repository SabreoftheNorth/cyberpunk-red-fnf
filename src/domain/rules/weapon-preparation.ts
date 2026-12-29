import type { WeaponDefinition } from "../models";

// Core p. 176. This exception never changes the design or applies to firearms.
export function canUseOneHand(weapon: WeaponDefinition, body: number) {
  return weapon.handsRequired === 1 || (weapon.weaponCategory === "melee" &&
    weapon.handsRequired === 2 && body >= 8);
}
