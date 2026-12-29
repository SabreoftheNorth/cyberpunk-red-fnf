import type { CombatActionIntent, Encounter, EncounterTransactionKind } from "../models";
import {
  requireValid, type CheckDeclaration, type CheckReport, type CombatCommand,
  type CommandContext, type TurnCommand,
} from "./contracts";
import { applyMedical, validateCare } from "./medical";
import { dueHolds, finishHold, holdAction, resolveHold, triggered, triggerHold } from "./holds";
import { handleWeapon } from "./weapons";
import { move } from "./movement";
import { activeTasks, finalStep, invest, work } from "./tasks";
import { actionResult, available, basicAction, current, makeIntent } from "./turn-actions";

export function guardInterruption(encounter: Encounter, command: CombatCommand) {
  if (command.type === "pause" || command.type === "resume") return;
  if (encounter.combat.pendingHeldAction?.attack) {
    requireValid(["declare-attack","cancel-attack","fire","strike","fire-cover","damage","consequence",
      "execute-held","forgo"].includes(command.type) ||
      (command.type === "abandon" && encounter.combat.rangedPending?.type === "consequences"),
      "Resolve or forgo the Held Attack first.");
  } else if (encounter.combat.pendingHeldAction) {
    requireValid(command.type === "forgo" || command.type === "execute-held" ||
      command.type === "resolve" || command.type === "cancel-check" ||
      (command.type === "declare" && command.check.useSkill?.source === "held"),
    "Resolve or forgo the triggered Held Action first.");
  } else if (dueHolds(encounter).length) {
    requireValid(command.type === "trigger", "Choose the next Held Action at this queue position.");
  }
}

export function turnCommand(ctx: CommandContext, command: TurnCommand): EncounterTransactionKind {
  const { actorId, turnId } = command;
  const turn = current(ctx.encounter, turnId, actorId);
  switch (command.type) {
    case "weapon":
      handleWeapon(ctx, turn, command);
      return "equipment-change";
    case "move":
      move(ctx, command);
      return "movement";
    case "trigger":
      triggerHold(ctx, command.heldId);
      return "action";
    case "execute-held":
    case "forgo":
      resolveHold(ctx, command);
      return "action";
  }
  available(turn);
  switch (command.type) {
    case "get-up":
    case "run":
      basicAction(ctx, turn, command.type);
      break;
    case "hold":
      holdAction(ctx, command);
      break;
    case "begin-task":
    case "continue-task":
      work(ctx, command);
      break;
    case "object":
      actionResult(ctx, makeIntent(ctx, actorId, command.action), "turn", command.outcome);
      turn.action = { status: "spent", kind: "use-object" };
      break;
  }
  return "action";
}

// Bind a declaration to the existing Action or task. The pre-roll lock blocks
// other commands. Only a committed roll pays for the final installment.
export function skillIntent(encounter: Encounter, check: CheckDeclaration): CombatActionIntent | undefined {
  const use = check.useSkill;
  if (!use) return;
  const { actor, opposition } = check;
  const turn = current(encounter, use.turnId, use.source === "held" ?
    encounter.combat.currentTurn!.combatantId : actor.actorId);
  requireValid(actor.isAction, "Use a Skill requires Action modifiers.");
  let intent: CombatActionIntent | undefined;
  let seconds = 3;
  if (use.source === "held") {
    intent = triggered(encounter, use.heldId).intendedAction;
  } else {
    available(turn);
    if (use.source === "task") {
      const task = activeTasks(encounter).find(t => t.id === use.taskId);
      requireValid(task && finalStep(task), "Only the last installment permits a Skill Check.");
      seconds = task.requiredSeconds;
      intent = task.action;
    }
  }
  requireValid(!actor.extraTime || actor.extraTime.actualSeconds <= seconds,
    "Extra time must fit the paid duration. Start a longer task if needed.");
  if (intent) {
    requireValid(intent.kind === "use-skill" && intent.actorId === actor.actorId &&
      intent.skillId === actor.skillId && intent.specialization === actor.specialization && intent.notes === check.task,
    "Use the declared actor, task, skill and specialization.");
    if (opposition.kind === "opposed") {
      requireValid(intent.target.type === "combatant" && intent.target.combatantId === opposition.defender.actorId,
        "The defender must match the original target.");
    }
  }
  return intent;
}

export function completeSkill(ctx: CommandContext, report: CheckReport) {
  const { declaration, id } = report.check;
  const use = declaration.useSkill;
  if (!use) return;
  const { actor, opposition } = declaration;
  if (use.source === "stabilize") {
    const { patient, dv } = validateCare(ctx.encounter, ctx.catalog, declaration);
    ctx.encounter.combat.currentTurn!.action = { status: "spent", kind: "stabilize" };
    applyMedical(ctx, patient, { kind: "stabilize", dv, checkId: report.actor.id, success: report.actor.outcome === "success" });
    return;
  }
  const intent: CombatActionIntent = skillIntent(ctx.encounter, declaration) ?? {
    id, actorId: actor.actorId, kind: "use-skill", notes: declaration.task,
    skillId: actor.skillId, specialization: actor.specialization,
    target: opposition.kind === "opposed" ? { type: "combatant", combatantId: opposition.defender.actorId } : { type: "self" },
  };
  if (use.source === "task") {
    invest(ctx, activeTasks(ctx.encounter).find(t => t.id === use.taskId)!);
  } else if (use.source === "quick") {
    ctx.encounter.combat.currentTurn!.action = { status: "spent", kind: "use-skill" };
  }
  actionResult(ctx, intent, use.source === "task" ? "installment" : use.source === "quick" ? "turn" : "held", report.actor.outcome,
    report.defender ? [report.actor, report.defender] : [report.actor]);
  if (use.source === "held") finishHold(ctx, triggered(ctx.encounter, use.heldId), "resolved");
}
