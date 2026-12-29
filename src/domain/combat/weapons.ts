import type {
  CombatantInstance, CombatTurnState, GridPosition, WeaponDefinition, WeaponHandling,
  WeaponHandlingRecord, WeaponInstance, WeaponState,
} from "../models";
import type { CatalogIndex } from "../validation";
import { disabledHand } from "../rules/trauma";
import { getEffectiveStat } from "../rules/effective-stats";
import { canUseOneHand } from "../rules/weapon-preparation";
import { participant, requireValid, type CommandContext, type TurnCommand } from "./contracts";
import { available } from "./turn-actions";

export function weaponState(actor: CombatantInstance): WeaponState {
  const { weapons, ammunition } = actor.inventory;
  return { weapons, ammunition, loadout: actor.loadout };
}

export function drawGrips(actor: CombatantInstance, def: WeaponDefinition) {
  const free = (["left", "right"] as const).filter(side => !disabledHand(actor, side) && !actor.loadout.hands.some(h => h.hand === side));
  const grips: ("left" | "right" | "both")[] = canUseOneHand(def, getEffectiveStat(actor.stats, "BODY")) ? free : [];
  if (def.handsRequired === 2 && free.length === 2) grips.push("both");
  return grips;
}

// Core pp. 169–170. Owner accounting retains the current load and takes
// the deficit in inventory order. Only one ammunition definition may be loaded.
export function reloadPlan(state: WeaponState, weapon: WeaponInstance, ammunitionId: string, index: CatalogIndex) {
  const feed = index.weapons.get(weapon.definitionId)?.ammunitionFeed;
  const ammo = index.ammunition.get(ammunitionId);
  requireValid(feed?.type === "magazine" && ammo && feed.compatibleAmmoTypeIds.includes(ammo.ammunitionTypeId),
    "Choose compatible magazine ammunition.");
  requireValid(weapon.loadedAmmo.every(a => a.ammunitionDefinitionId === ammunitionId), "Cannot mix ammunition.");
  const capacity = weapon.magazineCapacityOverride ?? feed.capacity;
  const loadedBefore = weapon.loadedAmmo.reduce((n, a) => n + a.quantity, 0);
  const reserveBefore = state.ammunition.reduce((n, a) => n + (a.definitionId === ammunitionId ? a.quantity : 0), 0);
  requireValid(Number.isSafeInteger(reserveBefore) && Number.isSafeInteger(loadedBefore), "Unsafe ammunition count.");
  const moved = Math.min(capacity - loadedBefore, reserveBefore);
  requireValid(moved > 0, "Magazine full or no compatible reserve.");
  return { ammunitionId, loadedBefore, loadedAfter: loadedBefore + moved, reserveBefore, reserveAfter: reserveBefore - moved };
}

export function handlingCost(op: WeaponHandling["operation"]): WeaponHandlingRecord["cost"] {
  if (op === "stow") return "use-object";
  return op === "reload" || op === "clear-malfunction" ? op : null;
}

export function handlingPages(op: WeaponHandling["operation"]) {
  if (op === "select") return [];
  if (op === "clear-malfunction") return [342];
  return op === "draw" ? [128, 169, 170, 176] : [169, 170];
}

// Mutates only a private command draft or isolated journal validation copy.
export function applyHandling(actor: CombatantInstance, index: CatalogIndex, position: GridPosition,
  weaponId: string, handling: WeaponHandling): WeaponHandlingRecord {
  const { loadout, inventory } = actor;
  const weapon = inventory.weapons.find(w => w.id === weaponId);
  requireValid(weapon && !weapon.droppedAt, "Choose a carried weapon belonging to the active combatant.");
  const def = index.weapons.get(weapon.definitionId);
  requireValid(def, "Unknown weapon.");
  const held = loadout.hands.filter(h => h.equipmentInstanceId === weaponId);
  const op = handling.operation;
  const record: WeaponHandlingRecord = { weaponId, name: weapon.customName || def.name,
    handling, position, cost: handlingCost(op) };

  // Core pp. 128, 169–170, 176. Accessibility is an explicit owner declaration.
  if (handling.operation === "draw") {
    requireValid(handling.accessible && !held.length && drawGrips(actor, def).includes(handling.grip),
      "Confirm accessibility and choose a free, legal grip.");
    for (const hand of ["left", "right"] as const) {
      if (handling.grip === hand || handling.grip === "both") loadout.hands.push({ hand, equipmentInstanceId: weaponId });
    }
    loadout.activeWeaponId = weaponId;
    return record;
  }

  requireValid(held.length && (held.length >= def.handsRequired ||
    canUseOneHand(def, getEffectiveStat(actor.stats, "BODY"))), "Hold the weapon legally first.");
  switch (handling.operation) {
    case "select":
      requireValid(loadout.activeWeaponId !== weaponId, "Weapon already selected.");
      loadout.activeWeaponId = weaponId;
      break;
    case "drop":
    case "stow":
      loadout.hands = loadout.hands.filter(h => h.equipmentInstanceId !== weaponId);
      if (loadout.activeWeaponId === weaponId) loadout.activeWeaponId = null;
      if (op === "drop") weapon.droppedAt = { ...position };
      break;
    case "clear-malfunction":
      // Core p. 342. No roll and no alteration to quality or ammunition.
      requireValid(weapon.malfunctioned && weapon.condition !== "destroyed", "No clearable malfunction.");
      weapon.malfunctioned = false;
      break;
    case "reload": {
      requireValid(weapon.condition !== "destroyed", "Weapon is destroyed.");
      const { ammunitionId } = handling;
      const plan = reloadPlan(weaponState(actor), weapon, ammunitionId, index);
      let remaining = plan.loadedAfter - plan.loadedBefore;
      inventory.ammunition = inventory.ammunition.filter(stack => {
        if (!remaining || stack.definitionId !== ammunitionId || !stack.quantity) return true;
        const taken = Math.min(remaining, stack.quantity);
        stack.quantity -= taken;
        remaining -= taken;
        return stack.quantity > 0;
      });
      requireValid(!remaining, "Reload transfer incomplete.");
      weapon.loadedAmmo = [{ ammunitionDefinitionId: ammunitionId, quantity: plan.loadedAfter }];
      record.transfer = plan;
      break;
    }
  }
  return record;
}

export function handleWeapon(ctx: CommandContext, turn: CombatTurnState, command: Extract<TurnCommand, { type: "weapon" }>) {
  const { actorId, weaponId, handling } = command;
  const actor = participant(ctx.encounter, actorId);
  const cost = handlingCost(handling.operation);
  if (cost) available(turn);
  const initial = ctx.firstWeaponChange ? structuredClone(weaponState(actor)) : undefined;
  const record = applyHandling(actor, ctx.index, actor.position!, weaponId, handling);
  if (initial) record.initial = initial;
  if (cost) turn.action = { status: "spent", kind: cost };
  ctx.emit("weapon.handled", record, handlingPages(handling.operation), actorId, "player");
}
