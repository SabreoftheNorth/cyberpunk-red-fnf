import { RED_ROUND_DURATION_SECONDS as installment, type Encounter, type OngoingCombatTask } from "../models";
import { requireValid, type CombatCommand, type CommandContext, type TurnCommand } from "./contracts";
import { actionResult, makeIntent } from "./turn-actions";

export function activeTasks(encounter: Encounter) {
  const { ongoingTasks, currentTurn } = encounter.combat;
  return ongoingTasks.filter(t => t.status === "in-progress" && t.actorId === currentTurn?.combatantId);
}

export function missedTasks(encounter: Encounter) {
  return activeTasks(encounter).filter(t => t.lastInvestedTurnId !== encounter.combat.currentTurn?.id);
}

export function finalStep(task: OngoingCombatTask) {
  return task.requiredSeconds - task.investedSeconds <= installment;
}

// Core pp. 128, 169. Each payment spends one full Action. Cap recorded
// progress at the duration even when the final installment is shorter.
export function invest(ctx: CommandContext, task: OngoingCombatTask) {
  const turn = ctx.encounter.combat.currentTurn!;
  requireValid(task.lastInvestedTurnId !== turn.id, "This turn already contributed to the task.");
  turn.action = { status: "spent", kind: task.action.kind };
  task.lastInvestedTurnId = turn.id;
  task.investedSeconds = Math.min(task.requiredSeconds, task.investedSeconds + installment);
  if (task.investedSeconds === task.requiredSeconds) task.status = "completed";
  ctx.emit("task.changed", { task, decision: task.status === "completed" ? "completed" : "progress" },
    [128, 169], task.actorId, "player");
}

export function work(ctx: CommandContext, command: Extract<TurnCommand, { type: "begin-task" | "continue-task" }>) {
  if (command.type === "begin-task") {
    const action = makeIntent(ctx, command.actorId, command.action);
    const task: OngoingCombatTask = {
      id: ctx.generateId(), actorId: command.actorId, action, requiredSeconds: command.seconds,
      investedSeconds: 0, status: "in-progress",
    };
    ctx.encounter.combat.ongoingTasks.push(task);
    ctx.emit("action.declared", { intent: action }, [128, 169], command.actorId, "player");
    invest(ctx, task);
    return;
  }
  const task = activeTasks(ctx.encounter).find(t => t.id === command.taskId);
  requireValid(task, "No matching active task.");
  const final = finalStep(task);
  requireValid(!final || task.action.kind === "use-object", "Make the Skill Check with the final installment.");
  requireValid(final === !!command.outcome, "Record a manual object ruling only with the final installment.");
  invest(ctx, task);
  if (final) actionResult(ctx, task.action, "installment", command.outcome);
}

// Interruption handling is an owner decision. Never discard progress silently.
export function interruptionRulings(ctx: CommandContext, command: Extract<CombatCommand, { type: "end-turn" }>) {
  const missed = missedTasks(ctx.encounter);
  const rulings = command.rulings ?? [];
  requireValid(missed.length === rulings.length, "Choose retain or cancel for every missed task.");
  for (const task of missed) {
    const ruling = rulings.find(r => r.taskId === task.id);
    requireValid(ruling, "Missing task ruling.");
    if (ruling.decision === "cancel") task.status = "cancelled";
    ctx.emit("task.changed", { task, decision: ruling.decision }, [], task.actorId, "player");
  }
}
