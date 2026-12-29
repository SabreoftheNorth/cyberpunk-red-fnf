import { validateReservation } from "./held-attack";
import type { Encounter, HeldActionState, HeldActionStatus } from "../models";
import { conscious } from "../rules/trauma";
import { participant, requireValid, type CommandContext, type TurnCommand } from "./contracts";
import { actionResult, makeIntent } from "./turn-actions";

export function waiting(encounter: Encounter) {
  const { clock, heldActions } = encounter.combat;
  return heldActions.filter(h => h.status === "waiting" && h.declaredAtRound === clock.roundNumber);
}

// Core pp. 127, 169. Positions are one-based queue slots, not scores.
// At a shared slot the owner chooses the order of interruptions.
export function dueHolds(encounter: Encounter) {
  const { initiative } = encounter.combat;
  const slot = initiative.entries.findIndex(e => e.combatantId === initiative.activeCombatantId) + 1;
  return waiting(encounter).filter(h => h.trigger.type === "initiative-position" && h.trigger.initiativePosition === slot);
}

function change(ctx: CommandContext, hold: HeldActionState, status: HeldActionStatus) {
  const previous = hold.status;
  hold.status = status;
  ctx.emit("held-action.changed", { hold, heldActionId: hold.id, previous, current: status },
    [127, 169], hold.ownerCombatantId);
}

export function holdAction(ctx: CommandContext, command: Extract<TurnCommand, { type: "hold" }>) {
  const { actorId, trigger, turnId } = command;
  const combat = ctx.encounter.combat;
  if (trigger.type === "initiative-position") {
    const entries = combat.initiative.entries;
    const slot = entries.findIndex(e => e.combatantId === actorId) + 1;
    requireValid(trigger.initiativePosition > slot && trigger.initiativePosition <= entries.length,
      "Choose a later queue position in this round.");
  } else {
    requireValid(trigger.description.trim() && !trigger.eventType && !trigger.relatedCombatantId,
      "Describe the specific event to mark manually.");
  }
  const intendedAction = makeIntent(ctx, actorId, command.action);
  if (intendedAction.kind === "attack") validateReservation(ctx,intendedAction);
  const id = ctx.generateId();
  const hold: HeldActionState = {
    id, trigger, intendedAction, ownerCombatantId: actorId, status: "waiting",
    declaredAtRound: combat.clock.roundNumber, declaredDuringTurnId: turnId,
  };
  combat.heldActions.push(hold);
  combat.currentTurn!.action = { status: "held", heldActionId: id };
  ctx.emit("action.declared", { intent: intendedAction }, [127, 169], actorId, "player");
  ctx.emit("held-action.changed", { hold, heldActionId: id, previous: null, current: "waiting" }, [127, 169], actorId, "player");
}

export function triggerHold(ctx: CommandContext, id: string) {
  const { encounter } = ctx;
  const due = dueHolds(encounter);
  const hold = waiting(encounter).find(h => h.id === id);
  requireValid(!encounter.combat.pendingHeldAction && hold &&
    (due.length ? due.includes(hold) : hold.trigger.type === "event"), "This Held Action cannot trigger now.");
  change(ctx, hold, "triggered");
  encounter.combat.pendingHeldAction = {
    ...(hold.intendedAction.kind === "attack" ? { attack: { action: { status: "available" as const } } } : {}),
    heldActionId: id, interruptedTurnId: encounter.combat.currentTurn!.id, action: hold.intendedAction,
  };
}

export function promptSlot(ctx: CommandContext) {
  const due = dueHolds(ctx.encounter);
  if (due.length === 1) triggerHold(ctx, due[0].id);
}

export function triggered(encounter: Encounter, id: string) {
  const { pendingHeldAction: pending, currentTurn, heldActions } = encounter.combat;
  const hold = heldActions.find(h => h.id === id);
  requireValid(hold?.status === "triggered" && pending?.heldActionId === id &&
    pending.interruptedTurnId === currentTurn?.id, "No matching interrupted turn.");
  return hold;
}

export function finishHold(ctx: CommandContext, hold: HeldActionState, status: "resolved" | "forgone", prompt = true) {
  const combat = ctx.encounter.combat;
  const turn = combat.currentTurn!;
  hold.resolvedDuringTurnId = turn.id;
  change(ctx, hold, status);
  combat.pendingHeldAction = null;
  if (turn.action.status === "held" && turn.action.heldActionId === hold.id) {
    turn.action = { status: "spent", kind: "hold-action" };
  }
  if (prompt) promptSlot(ctx);
}

export function resolveHold(ctx: CommandContext, command: Extract<TurnCommand, { type: "execute-held" | "forgo" }>) {
  const hold = triggered(ctx.encounter, command.heldId);
  const attack = ctx.encounter.combat.pendingHeldAction?.attack;
  if (attack) {
    const complete = attack.action.status === "spent";
    requireValid(complete === (command.type === "execute-held") && !("outcome" in command),
      "Finish the paid attack or forgo unused capacity.");
    return finishHold(ctx, hold, complete ? "resolved" : "forgone");
  }
  if (command.type === "forgo") return finishHold(ctx, hold, "forgone");
  requireValid(conscious(participant(ctx.encounter, hold.ownerCombatantId)), "Incapacitated owner must forgo.");
  const intent = hold.intendedAction;
  if (intent.kind === "get-up") {
    const actor = participant(ctx.encounter, hold.ownerCombatantId);
    requireValid(actor.posture === "prone" && !command.outcome, "Get Up requires a prone actor.");
    actor.posture = "standing";
  } else requireValid(intent.kind === "use-object" && command.outcome, "Supply the object ruling or use the locked Skill Check.");
  actionResult(ctx, intent, "held", command.outcome);
  finishHold(ctx, hold, "resolved");
}

export function expireHolds(ctx: CommandContext) {
  for (const hold of waiting(ctx.encounter)) change(ctx, hold, "expired");
}
