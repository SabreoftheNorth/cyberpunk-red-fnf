import {
  createSpatialIndex, getGridDistance, gridEdgeKey, resolveSectionBlocking, squaresToMeters,
  traceAttackLine, traceVisibility, type LineTraceResult, type SpatialCatalog,
} from "../geometry";
import { RED_GRID_CELL_SIZE, type CombatantInstance, type Encounter, type GridEdge, type GridPosition } from "../models";
import { canDodge, disabledHand } from "../rules/trauma";
import { rangeDV } from "../rules/attack-range";
import { resolveLuckExpenditure, resolveSheet } from "../rules";
import { participant, requireValid, type AttackChoice } from "./contracts";
import { canUseOneHand } from "../rules/weapon-preparation";
import type { CatalogIndex } from "../validation";

// Owner convention. Combat distance always counts a diagonal as one 2 m/yd
// square, regardless of path costs, movement mode or ruler settings.
export function attackDistance(from: GridPosition, to: GridPosition) {
  return squaresToMeters(getGridDistance(from, to), RED_GRID_CELL_SIZE);
}

// Core pp. 169–173, 175–176, 342. Selection is a convenience. Verify the
// declared instance and grip even when it is already selected in the loadout.
export function readyWeapon(actor: CombatantInstance, index: CatalogIndex, weaponId: string, profileId: string) {
  const weapon = actor.inventory.weapons.find(w => w.id === weaponId);
  requireValid(weapon && !weapon.droppedAt, "Choose a carried weapon belonging to the active combatant.");
  const def = index.weapons.get(weapon.definitionId);
  const profile = def?.attackProfiles.find(p => p.id === profileId);
  requireValid(def?.source.origin === "official" && def.source.packId === "core" && !def.exotic &&
    profile?.damage && (profile.mode === "single-shot" || profile.mode === "melee"),
  "Choose a supported Core single-shot or melee profile. Training gear is preview-only.");
  requireValid(weapon.condition !== "destroyed", "Destroyed weapons cannot attack.");
  requireValid(!weapon.malfunctioned, "Clear the weapon malfunction first.");
  const sheet = resolveSheet(actor, index.armor);
  const hands = actor.loadout.hands.filter(h => h.equipmentInstanceId === weaponId);
  requireValid(!hands.some(h => disabledHand(actor,h.hand)), "This hand is unusable.");
  requireValid(hands.length >= def.handsRequired ||
    (hands.length === 1 && canUseOneHand(def, sheet.stats.BODY.effectiveValue)),
  "Draw the weapon with a legal grip first.");
  const skill = index.skills?.get(profile.skillId);
  requireValid(skill, "Unknown attack Skill.");
  const feed = def.ammunitionFeed;
  if (profile.mode === "single-shot") {
    requireValid(def.weaponCategory === "ranged" && feed.type === "magazine" && profile.ammunitionCost === 1,
      "Unsupported firearm profile.");
    const loaded = weapon.loadedAmmo.reduce((n, stack) => n + stack.quantity, 0);
    requireValid(loaded >= profile.ammunitionCost, "Empty magazine. Reload first.");
    requireValid(loaded <= (weapon.magazineCapacityOverride ?? feed.capacity) &&
      weapon.loadedAmmo.every(stack => {
        const ammo = index.ammunition.get(stack.ammunitionDefinitionId);
        return ammo?.variantId === "basic" && feed.compatibleAmmoTypeIds.includes(ammo.ammunitionTypeId) &&
          profile.compatibleAmmoTypeIds?.includes(ammo.ammunitionTypeId) &&
          stack.ammunitionDefinitionId === weapon.loadedAmmo[0].ammunitionDefinitionId;
      }), "Use compatible basic ammunition.");
  } else {
    requireValid(def.weaponCategory === "melee" && feed.type === "none" && !profile.ammunitionCost,
      "Unsupported melee profile.");
  }
  return {
    name: weapon.customName || def.name, profile, skill: skill.name, base: sheet.skill(skill).finalBase,
    quality: weapon.quality, hands: hands.map(h => h.hand),
  };
}

type Target = AttackChoice["target"];

export function targetPosition(encounter: Encounter, index: CatalogIndex, origin: GridPosition, target: Target) {
  if (target.type === "combatant") {
    const defender = participant(encounter, target.combatantId);
    requireValid(defender.health.lifeState === "alive", "Choose a living combatant.");
    return { name: defender.identity.name, destination: defender.position!, defender };
  }

  const object = encounter.battlefield.objectLayer.objects.find(o => o.id === target.objectId);
  const def = object && index.battlefieldObjects.get(object.definitionId);
  const section = object?.sections.find(s => s.id === target.sectionId);
  requireValid(object && def?.destructible && section?.cover && section.cover.hitPoints.current > 0,
    "Choose an intact destructible cover section.");
  requireValid(resolveSectionBlocking(object, section, def).blocksAttacks, "This section provides no attack obstruction.");
  const placement = section.placement;
  const name = object.label || def.name;
  if (placement.type === "cell") return { name, destination: placement.position };
  const { from, to } = placement.edge;
  const axis = from.x === to.x ? "y" : "x";
  const destination = Math.abs(origin[axis] - from[axis]) > Math.abs(origin[axis] - to[axis]) ? from : to;
  return { name, destination, edge: placement.edge };
}

// An intact target section is the endpoint. Never skip another section of
// the same object, a different object at the endpoint, or blocking terrain.
function obstruction(trace: LineTraceResult, target: Target, edge?: GridEdge) {
  const end = edge && gridEdgeKey(edge);
  const stop = end ? trace.elements.findIndex(e => e.type === "edge" && gridEdgeKey(e.edge) === end) : -1;
  for (const hit of trace.hits) {
    // Transparent cover can be absent from the sight hits. Clip using the
    // traversal itself so a wall beyond that edge never hides the target.
    if (stop >= 0 && trace.elements.indexOf(hit.element) > stop) break;
    const blocker = hit.obstructions.find(o => target.type !== "object" ||
      o.objectId !== target.objectId || o.sectionId !== target.sectionId);
    if (blocker) return blocker.name;
  }
  return null;
}

type Query = Pick<AttackChoice, "weaponId" | "profileId" | "target">;
type TargetContext = { encounter: Encounter; catalog: SpatialCatalog; index: CatalogIndex };

// Same pure assessment for previews and authoritative command validation.
// Core pp. 172–173, 176, 182. No path, distances or DVs come from the client.
export function assessTarget(ctx: TargetContext, actorId: string, query: Query) {
  const { encounter, catalog, index } = ctx;
  const actor = participant(encounter, actorId);
  const origin = actor.position!;
  const weapon = readyWeapon(actor, index, query.weaponId, query.profileId);
  const { profile } = weapon;
  const melee = profile.mode === "melee";
  const { target } = query;
  requireValid(target.type !== "combatant" || target.combatantId !== actorId, "Choose another combatant.");
  requireValid(!melee || target.type === "combatant", "Melee attacks on cover are deferred.");
  const { destination, name, defender, edge } = targetPosition(encounter, index, origin, target);
  const distance = attackDistance(origin, destination);
  const spatial = createSpatialIndex(encounter, catalog);
  const sight = traceVisibility(spatial, origin, destination);
  const line = traceAttackLine(spatial, origin, destination);
  const sightBlocker = obstruction(sight, target, edge);
  const attackBlocker = obstruction(line, target, edge);
  const issues: string[] = [];
  if (edge && !line.elements.some(e => e.type === "edge" && gridEdgeKey(e.edge) === gridEdgeKey(edge))) {
    issues.push("The trace does not cross the selected edge.");
  }
  if (sightBlocker) issues.push("Sight blocked by " + sightBlocker + ".");
  if (attackBlocker) issues.push("Attack blocked by " + attackBlocker + ".");
  let dv: number | null = null;
  if (melee) {
    if (distance !== 2) issues.push("Melee requires an adjacent square (2 m/yd).");
  } else {
    const row = profile.rangeTableId && index.rangeTables?.[profile.rangeTableId];
    requireValid(row, "Missing single-shot range table.");
    dv = rangeDV(row, distance);
    if (dv === null) issues.push("No single-shot DV at this distance.");
  }
  const sheet = defender && resolveSheet(defender, index.armor);
  const reflex = sheet?.stats.REF.effectiveValue;
  const canEvade = !!defender && canDodge(defender) && (melee || (reflex !== undefined && reflex >= 8));
  if (melee && !canEvade) issues.push("Melee against a target unable to dodge awaits a ruling.");
  return {
    weapon: weapon.name, quality: weapon.quality, grip: weapon.hands,
    skill: weapon.skill, base: weapon.base, mode: profile.mode, rof: profile.rateOfFire,
    ammunitionCost: profile.ammunitionCost, targetName: name, origin: { ...origin }, destination: { ...destination },
    distance, dv, reflex, canEvade, melee, sightBlocker, attackBlocker, issues,
  };
}

// Core p. 130. Declare both amounts before rolling. Discard the proposed
// balances. Neither a preview nor a lock applies expenditure.
export function validateAttack(ctx: TargetContext, actorId: string, choice: AttackChoice) {
  const aim = assessTarget(ctx, actorId, choice);
  requireValid(!aim.issues.length, aim.issues.join(" "));
  const attacker = participant(ctx.encounter, actorId);
  const luck = resolveLuckExpenditure(attacker.luck, choice.luck, "before-roll");
  if (!luck.success) throw new Error("Attacker · " + luck.message);
  if (choice.defense.type === "evasion") {
    requireValid(aim.canEvade && choice.target.type === "combatant", "Evasion is unavailable against this attack.");
    const defender = participant(ctx.encounter, choice.target.combatantId);
    const reaction = resolveLuckExpenditure(defender.luck, choice.defense.luck, "before-roll");
    if (!reaction.success) throw new Error("Defender · " + reaction.message);
  } else requireValid(!aim.melee, "Melee requires opposed Evasion.");
  return aim;
}
