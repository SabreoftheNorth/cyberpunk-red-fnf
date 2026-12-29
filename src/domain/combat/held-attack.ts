import type { CombatActionIntent, Encounter } from "../models";
import { conscious } from "../rules/trauma";
import { participant, reservedAttack, requireValid, type AttackChoice, type CommandContext } from "./contracts";
import { readyWeapon, targetPosition } from "./targeting";
import { current } from "./turn-actions";

// Core pp. 127, 169. The interrupt borrows the turn ID, never its Action.
export function attackActor(encounter: Encounter) {
  const { pendingHeldAction: held, currentTurn } = encounter.combat;
  return held?.attack ? held.action.actorId : currentTurn!.combatantId;
}

export function attackBudget(encounter: Encounter, turnId: string, actorId: string) {
  const held = encounter.combat.pendingHeldAction;
  const active = encounter.combat.currentTurn;
  requireValid(active, "No active turn.");
  const turn = current(encounter, turnId, active.combatantId);
  requireValid(actorId === attackActor(encounter) && conscious(participant(encounter,actorId)),
    "Use the conscious owner of this Attack Action.");
  return held?.attack ?? turn;
}

export function matchReservation(intent: CombatActionIntent, choice: AttackChoice) {
  const { target, reservedWeapons } = intent;
  const aim = choice.target;
  requireValid(intent.kind === "attack" && reservedWeapons?.includes(choice.weaponId) &&
    (target.type === "combatant" && aim.type === "combatant" ? target.combatantId === aim.combatantId :
      target.type === "object" && aim.type === "object" && target.objectId === aim.objectId && target.sectionId === aim.sectionId),
    "Use the reserved target and weapons.");
}

export function validateReservation(ctx: Pick<CommandContext,"index"|"encounter">, intent: CombatActionIntent) {
  const { actorId, id, ...plan } = intent;
  const { target, reservedWeapons } = reservedAttack.parse(plan);
  const actor = participant(ctx.encounter, actorId);
  requireValid(id && conscious(actor) && new Set(reservedWeapons).size === reservedWeapons.length,
    "Choose distinct ready weapons.");
  requireValid(target.type !== "combatant" || target.combatantId !== actorId, "Choose another combatant.");
  targetPosition(ctx.encounter,ctx.index,actor.position!,target);
  for (const weaponId of reservedWeapons) {
    const weapon = actor.inventory.weapons.find(w => w.id === weaponId);
    const profile = weapon && ctx.index.weapons.get(weapon.definitionId)?.attackProfiles[0];
    requireValid(profile && (target.type !== "object" || profile.mode !== "melee"), "Choose a supported weapon for this target.");
    readyWeapon(actor,ctx.index,weaponId,profile.id);
  }
}

// Owner ruling for Core pp. 169, 186–187. A reduced grant cannot erase
// movement already paid. Close each exhausted pool independently.
export function cappedGrant(grant: number, spent: number, move: number) {
  return Math.max(spent, Math.min(grant, move));
}
