import type { CheckModifier, CombatantInstance, Encounter } from "../models";

// Core pp. 187, 221. Table positions are the unmodified sum of two d6.
export const bodyTable = [
  { id: "dismembered-arm", name: "Dismembered Arm", effect: "Lose arm and drop grip", base: 1, limb: true, disables: true },
  { id: "dismembered-hand", name: "Dismembered Hand", effect: "Lose hand and drop grip", base: 1, limb: true, disables: true },
  { id: "collapsed-lung", name: "Collapsed Lung", effect: "−2 MOVE", base: 1, move: 2 },
  { id: "broken-ribs", name: "Broken Ribs", effect: "5 HP at turn end after moving over 4 m/yd", repeat: true },
  { id: "broken-arm", name: "Broken Arm", effect: "Arm unusable, drop grip", limb: true, disables: true },
  { id: "foreign-object", name: "Foreign Object", effect: "5 HP at turn end after moving over 4 m/yd", repeat: true },
  { id: "broken-leg", name: "Broken Leg", effect: "−4 MOVE", move: 4, limb: true },
  { id: "torn-muscle", name: "Torn Muscle", effect: "−2 melee attacks" },
  { id: "spinal-injury", name: "Spinal Injury", effect: "No Action next turn", base: 1 },
  { id: "crushed-fingers", name: "Crushed Fingers", effect: "−4 Actions using this hand", limb: true },
  { id: "dismembered-leg", name: "Dismembered Leg", effect: "−6 MOVE and cannot dodge", base: 1, move: 6, limb: true },
];

export function injuries(actor: CombatantInstance) {
  return actor.injuries.flatMap(i => {
    const definition = bodyTable.find(d => d.id === i.definitionId);
    return definition && i.treatmentState === "untreated" ? [{ ...definition, side: i.side }] : [];
  });
}

export function disabledHand(actor: CombatantInstance, hand: string) {
  return injuries(actor).some(i => i.disables && i.side === hand);
}

export function conscious(actor: CombatantInstance) {
  return actor.health.lifeState === "alive" && actor.health.consciousness === "conscious";
}

export function canDodge(actor: CombatantInstance) {
  return conscious(actor) && !injuries(actor).some(i => i.id === "dismembered-leg");
}

export function mortal(actor: CombatantInstance) {
  return actor.health.lifeState === "alive" && actor.health.hitPoints.current < 1;
}

export function moveLoss(actor: CombatantInstance) {
  return injuries(actor).reduce((n, i) => n + (i.move ?? 0), mortal(actor) ? 6 : 0);
}

// Use the interrupted slot for Held Attacks. Initiative slots are
// fixed, so the next turn is later this round or in the following round.
export function spinalTurn(encounter: Encounter, actor: CombatantInstance, round: number) {
  const entries = encounter.combat.initiative.entries;
  const slot = (id?: string) => entries.findIndex(e => e.combatantId === id);
  return actor.injuries.some(i => i.definitionId === "spinal-injury" && i.treatmentState === "untreated" &&
    round === (i.inflictedAtRound ?? 0) + Number(slot(actor.id) <= slot(i.interruptedActorId ?? i.inflictedByCombatantId)));
}

export function traumaModifiers(actor: CombatantInstance, hands: string[] = []): CheckModifier[] {
  const out: CheckModifier[] = [];
  const hp = actor.health.hitPoints;
  if (mortal(actor)) out.push({ id: "core:mortal", source: "Mortally Wounded", scope: "all-actions", value: -4 });
  else if (hp.current < Math.ceil(hp.maximum / 2)) {
    out.push({ id: "core:serious", source: "Seriously Wounded", scope: "all-actions", value: -2 });
  }
  for (const i of injuries(actor)) {
    if (i.id === "torn-muscle") out.push({ id: "core:torn", source: i.name!, scope: "melee-attack", value: -2 });
    if (i.id === "crushed-fingers" && hands.includes(i.side!)) {
      out.push({ id: "core:fingers", source: i.name!, scope: "all-actions", value: -4 });
    }
  }
  return out;
}
