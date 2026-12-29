import { holdLabel, planLabel } from "../combat/turn-presentation";
import type { CombatEvent, CombatLogEntry, CombatLogState, Encounter } from "../../domain/models";
import type { CombatSession } from "../../domain/combat/contracts";

function describe(event: CombatEvent, name: (id: string) => string, encounter: Encounter):
  Pick<CombatLogEntry, "category" | "message" | "details"> {
  const actor = event.actorId ? name(event.actorId) + " · " : "";
  switch (event.type) {
    case "encounter.status-changed":
      return { category: "system", message: "Encounter " + event.payload.current };
    case "round.started":
    case "round.ended":
      return { category: "turn", message: "Round " + event.payload.roundNumber + " " + event.type.split(".")[1] };
    case "turn.started":
    case "turn.ended":
      return { category: "turn", message: actor + "Turn " + event.type.split(".")[1] };
    case "initiative.order-established":
      return { category: "initiative", message: "Queue · " + event.payload.combatantIds.map(name).join(" → ") };
    case "initiative.rolled": {
      const { initiativeValue, tieBreakRolls } = event.payload.entry;
      return { category: "initiative", message: actor + "Initiative " + initiativeValue +
        tieBreakRolls.map(r => " · tie " + r.total).join("") };
    }
    case "movement.resolved": {
      const { result: r } = event.payload;
      return { category: "movement", message: actor + r.movementBudget + " · " + r.movementSpent +
        " sq spent · " + r.movementRemaining + " left · stopped at " + r.destination.x + ", " + r.destination.y,
        details: [r.path.positions.map(p => p.x + ", " + p.y).join(" → ")] };
    }
    case "action.declared":
      return { category: "action", message: actor + "Declared · " + planLabel(encounter, event.payload.intent) };
    case "action.resolved": {
      const { intent, notes } = event.payload.result;
      return { category: "action", message: actor + [intent.kind, intent.notes, notes].filter(Boolean).join(" · "),
        details: [planLabel(encounter, intent)] };
    }
    case "task.changed": {
      const { task, decision } = event.payload;
      const label = { retain: "Retain progress", cancel: "Cancelled", progress: "Progress", completed: "Completed" };
      return { category: "action", message: actor + label[decision] + " · " + task.action.notes + " · " +
        task.investedSeconds + "/" + task.requiredSeconds + " s", details: [planLabel(encounter, task.action)] };
    }
    case "held-action.changed": {
      const held = encounter.combat.heldActions.find(h => h.id === event.payload.heldActionId);
      return { category: "action", message: "Held Action " + event.payload.current + " · " +
        (held ? holdLabel(encounter, held) : actor) };
    }
    case "check.resolved": {
      const { result } = event.payload;
      const opposition = result.opposition;
      const target = opposition.type === "difficulty-value" ? "DV " + opposition.difficultyValue
        : opposition.type === "opposed-check" ? name(opposition.opponentId) + " " + opposition.opponentTotal : "";
      return { category: "dice", message: actor + result.base.skillId + " " + result.finalTotal + " vs " + target + " · " + result.outcome };
    }
    case "dice.rolled": {
      const { roll } = event.payload;
      return { category: "dice", message: actor + roll.mode + " " + roll.purpose + " · d10 " +
        roll.dice.map(d => d.contribution).join(" / ") + " · total " + roll.total,
        details: roll.modifiers.map(m => m.source + " " + m.value) };
    }
    case "rule.overridden":
      return { category: "warning", message: actor + event.payload.override.ruleCode + " · " + event.payload.override.reason };
    case "system.note":
      return { category: "system", message: actor + event.payload.message };
    default:
      return { category: "system", message: event.type };
  }
}

export function sessionLog(encounter: Encounter, session: CombatSession | null): CombatLogState {
  const names = new Map(encounter.combatants.map(c => [c.id, c.identity.name]));
  return {
    encounterId: encounter.id,
    entries: session?.history.transactions.flatMap(t => t.events.map((event): CombatLogEntry => ({
      id: event.id, eventId: event.id, encounterId: encounter.id, transactionId: t.id,
      actorId: event.actorId, eventType: event.type, sequence: event.sequence, createdAt: event.createdAt,
      roundNumber: event.context.roundNumber, turnId: event.context.turnId, targetIds: [],
      severity: event.type === "rule.overridden" ? "warning" : "info",
      ...describe(event, id => names.get(id) ?? id, encounter),
    }))) ?? [],
  };
}
