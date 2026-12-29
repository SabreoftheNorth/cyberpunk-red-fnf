import type { AttackChoice } from "../../domain/combat/contracts";
import { WORKSPACE_INDEX } from "../../content/catalog";
import type { CombatActionIntent, GridPosition, Encounter, HeldActionState } from "../../domain/models";

function targetName(encounter: Encounter, intent: CombatActionIntent) {
  const { target } = intent;
  switch (target.type) {
    case "position": return target.position.x + ", " + target.position.y;
    case "object": {
      const obj = encounter.battlefield.objectLayer.objects.find(o => o.id === target.objectId);
      return obj && (obj.label ?? obj.definitionId) + " at " + obj.anchor.x + ", " + obj.anchor.y;
    }
    case "combatant": return encounter.combatants.find(c => c.id === target.combatantId)?.identity.name;
    default: return target.type;
  }
}

export function planLabel(encounter: Encounter, intent: CombatActionIntent) {
  const labels: Partial<Record<CombatActionIntent["kind"], string>> = { "get-up": "Get Up", run: "Run", "use-object": "Use an Object", "use-skill": "Use a Skill" };
  const label = labels[intent.kind] ?? intent.kind;
  const weapons = intent.reservedWeapons?.map(id => {
    const w = encounter.combatants.find(a => a.id === intent.actorId)?.inventory.weapons.find(w => w.id === id);
    return w && (w.customName || WORKSPACE_INDEX.weapons.get(w.definitionId)?.name) || id;
  }).join(" / ");
  return [label, weapons, intent.notes, intent.skillId, intent.specialization, "Target " + targetName(encounter, intent)]
    .filter(Boolean).join(" · ");
}

export function holdLabel(encounter: Encounter, hold: HeldActionState) {
  const owner = encounter.combatants.find(c => c.id === hold.ownerCombatantId)?.identity.name;
  const trigger = hold.trigger.type === "event" ? hold.trigger.description : "Queue #" + hold.trigger.initiativePosition;
  return owner + " · " + planLabel(encounter, hold.intendedAction) + " · " + trigger;
}

type Target = AttackChoice["target"];
export const coordinate = (p: GridPosition) => p.x + ", " + p.y;

export function targets(encounter: Encounter, actorId: string) {
  const rows: { label: string; target: Target }[] = [];
  for (const a of encounter.combatants) {
    if (a.id === actorId || a.participation !== "deployed" || !a.position || a.health.lifeState === "dead") continue;
    rows.push({ label: a.identity.name + " · " + coordinate(a.position),
      target: { type: "combatant", combatantId: a.id } });
  }
  for (const obj of encounter.battlefield.objectLayer.objects) {
    const def = WORKSPACE_INDEX.battlefieldObjects.get(obj.definitionId);
    if (!def?.destructible) continue;
    obj.sections.forEach((s, i) => {
      if (!s.cover || !s.cover.hitPoints.current) return;
      const p = s.placement;
      const position = p.type === "cell" ? coordinate(p.position) :
        coordinate(p.edge.from) + " ↔ " + coordinate(p.edge.to);
      rows.push({ label: "Cover · " + (obj.label || def.name) + " #" + (i + 1) +
        " · " + position + " · " + s.cover.hitPoints.current + " HP",
      target: { type: "object", objectId: obj.id, sectionId: s.id } });
    });
  }
  return rows;
}
