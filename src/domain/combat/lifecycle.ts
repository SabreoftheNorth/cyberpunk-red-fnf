import { applyMedical, openingAction, repeatedDamage, wakeDue } from "./medical";
import { mortal } from "../rules/trauma";
import { finishHold, triggered, expireHolds, promptSlot } from "./holds";
import { interruptionRulings } from "./tasks";
import { RED_ROUND_DURATION_SECONDS, type EncounterStatus, type EncounterTransactionKind } from "../models";
import { resolveSheet } from "../rules";
import { requireValid, participant, type CommandContext, type CombatCommand, type TurnCommand } from "./contracts";
import { prepareQueue, rollInitiative, isLive } from "./initiative";

export type LifecycleCommand = Exclude<CombatCommand, TurnCommand | { type: "death-save" | "consequence" | "strike" | "fire-cover" | "fire" | "damage" | "forgo-attack" | "declare-attack" | "cancel-attack" | "declare" | "resolve" | "cancel-check" }>;

function status(ctx: CommandContext, current: EncounterStatus) {
  const previous = ctx.encounter.status;
  ctx.encounter.status = current;
  ctx.emit("encounter.status-changed", { previous, current }, [], undefined, "player");
}

// Core pp. 126–127, 168. Each turn gets independent movement and Action.
// Keep the initiative slot even if the owner can only end the turn.
function openTurn(ctx: CommandContext, index: number) {
  const { combat } = ctx.encounter;
  const combatantId = combat.initiative.entries[index].combatantId;
  const actor = participant(ctx.encounter, combatantId);
  const deathSave = mortal(actor);
  const grantedSquares = resolveSheet(actor, ctx.index.armor).stats.MOVE.effectiveValue;
  if (index === 0) {
    combat.clock.roundNumber++;
    ctx.emit("round.started", { roundNumber: combat.clock.roundNumber }, [168]);
  }
  const turnId = ctx.generateId();
  combat.initiative.activeCombatantId = combatantId;
  combat.currentTurn = {
    id: turnId, combatantId, roundNumber: combat.clock.roundNumber, stage: deathSave ? "start" : "acting",
    startOfTurnResolved: !deathSave, endOfTurnResolved: false, action: openingAction(ctx.encounter, actor, combat.clock.roundNumber),
    movement: { standard: { grantedSquares, spentSquares: 0, started: false, closed: false }, run: null },
  };
  ctx.emit("turn.started", { combatantId, turnId }, [127, 168], combatantId);
  if (!deathSave) promptSlot(ctx);
}

export function lifecycle(ctx: CommandContext, command: LifecycleCommand): EncounterTransactionKind {
  const { encounter, emit } = ctx;
  const { combat, status: phase } = encounter;
  const { currentTurn, initiative, clock } = combat;
  const inProgress = phase === "active" || phase === "paused";
  switch (command.type) {
    case "prepare":
      requireValid(phase === "preparation" && !encounter.conclusion && !currentTurn &&
        !clock.roundNumber && !clock.totalTurnsCompleted && !clock.completedRounds &&
        !initiative.entries.length && initiative.status === "uninitialized" && !initiative.activeCombatantId &&
        !combat.ongoingTasks.length && !combat.heldActions.length && !combat.pendingHeldAction &&
        !combat.grappling.activeGrapples.length, "Start from a fresh preparation encounter.");
      prepareQueue(ctx, command);
      status(ctx, "initiative");
      return "setup";
    case "initiative":
      requireValid(phase === "initiative", "Initiative is closed.");
      rollInitiative(ctx, command);
      return "initiative";
    case "start":
      requireValid(phase === "initiative" && initiative.status === "ready", "Finish initiative and all ties first.");
      status(ctx, "active");
      openTurn(ctx, 0);
      break;
    case "end-turn": {
      requireValid(phase === "active" && currentTurn?.id === command.turnId &&
        currentTurn.combatantId === command.actorId && initiative.activeCombatantId === command.actorId,
      "Only the current active turn can end.");
      const next = initiative.entries.findIndex(e => e.combatantId === command.actorId) + 1;
      interruptionRulings(ctx, command);
      if (next === initiative.entries.length) expireHolds(ctx);
      const actor = participant(encounter, command.actorId);
      if (repeatedDamage(actor,ctx.footSquares)) applyMedical(ctx,actor,{ kind: "overexertion", squares: ctx.footSquares });
      emit("turn.ended", { turnId: currentTurn.id, combatantId: command.actorId }, [168], command.actorId, "player");
      clock.totalTurnsCompleted++;
      combat.currentTurn = null;
      initiative.activeCombatantId = null;
      const wrap = next === initiative.entries.length;
      if (wrap) {
        clock.completedRounds++;
        emit("round.ended", { roundNumber: clock.roundNumber }, [168]);
        for (const person of encounter.combatants) {
          if (person.participation === "deployed" && wakeDue(person,clock.completedRounds * RED_ROUND_DURATION_SECONDS)) {
            applyMedical(ctx,person,{ kind: "wake" });
          }
        }
      }
      openTurn(ctx, wrap ? 0 : next);
      return wrap ? "round-progression" : "turn-progression";
    }
    case "pause":
      requireValid(phase === "active", "Only active combat can pause.");
      status(ctx, "paused");
      break;
    case "resume":
      requireValid(phase === "paused", "Only paused combat can resume.");
      status(ctx, "active");
      break;
    case "complete":
    case "abandon":
      requireValid(command.type === "complete" ? inProgress : isLive(encounter), "Cannot close this encounter.");
      if (command.type === "complete") {
        encounter.conclusion = { outcome: command.outcome, summary: command.summary, concludedAt: ctx.now() };
      }
      delete combat.rangedPending;
      if (combat.pendingHeldAction?.attack) {
        finishHold(ctx, triggered(encounter,combat.pendingHeldAction.heldActionId), "forgone", false);
      }
      expireHolds(ctx);
      for (const task of combat.ongoingTasks) {
        if (task.status !== "in-progress") continue;
        task.status = "cancelled";
        emit("task.changed", { task, decision: "cancel" }, [], task.actorId, "system");
      }
      status(ctx, command.type === "complete" ? "completed" : "abandoned");
      combat.currentTurn = null;
      initiative.activeCombatantId = null;
      break;
  }
  return "encounter-lifecycle";
}
