import type { CombatActionIntent, Encounter, HeldActionState } from "../../domain/models";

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
  return [label, intent.notes, intent.skillId, intent.specialization, "Target " + targetName(encounter, intent)]
    .filter(Boolean).join(" · ");
}

export function holdLabel(encounter: Encounter, hold: HeldActionState) {
  const owner = encounter.combatants.find(c => c.id === hold.ownerCombatantId)?.identity.name;
  const trigger = hold.trigger.type === "event" ? hold.trigger.description : "Queue #" + hold.trigger.initiativePosition;
  return owner + " · " + planLabel(encounter, hold.intendedAction) + " · " + trigger;
}
