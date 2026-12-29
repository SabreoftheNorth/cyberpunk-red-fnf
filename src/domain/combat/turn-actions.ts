import { isWithinGrid } from "../geometry";
import type {
  CombatEventPayloadMap, CheckResolutionRecord, CombatActionIntent, CombatTurnState, Encounter,
} from "../models";
import { resolveSheet } from "../rules";
import { core, participant, requireValid, type ActionPlan, type CommandContext } from "./contracts";

export function current(encounter: Encounter, turnId: string, actorId: string) {
  const { currentTurn: turn, initiative } = encounter.combat;
  requireValid(encounter.status === "active" && turn?.stage === "acting" &&
    turn.id === turnId && turn.combatantId === actorId && initiative.activeCombatantId === actorId,
  "This command requires the active combatant and turn.");
  return turn;
}

export function available(turn: CombatTurnState) {
  requireValid(turn.action.status === "available", "The Action has already been used this turn.");
}

export function makeIntent(ctx: CommandContext, actorId: string, plan: ActionPlan): CombatActionIntent {
  const actor = participant(ctx.encounter, actorId);
  const { target } = plan;
  if (target.type === "combatant") participant(ctx.encounter, target.combatantId);
  if (target.type === "position") {
    requireValid(isWithinGrid(target.position, ctx.encounter.battlefield.grid.dimensions), "Target is outside the grid.");
  }
  if (target.type === "object") {
    const object = ctx.encounter.battlefield.objectLayer.objects.find(o => o.id === target.objectId);
    requireValid(object && (!target.sectionId || object.sections.some(s => s.id === target.sectionId)), "Unknown object or section.");
  }
  if (plan.kind === "use-skill") {
    const skill = ctx.index.skills?.get(plan.skillId);
    requireValid(skill, "Choose a known skill.");
    resolveSheet(actor, ctx.index.armor).skill(skill, plan.specialization);
  }
  if (plan.kind === "get-up") requireValid(actor.posture === "prone", "Only a prone actor can Get Up.");
  return { id: ctx.generateId(), actorId, ...plan };
}

export function actionResult(ctx: CommandContext, intent: CombatActionIntent,
  payment: CombatEventPayloadMap["action.resolved"]["payment"], notes?: string, checks: CheckResolutionRecord[] = []) {
  const pages = intent.kind === "use-skill" || intent.kind === "use-object" ? [128, 169] : [127, 169];
  const runGranted = intent.kind === "run" ? ctx.encounter.combat.currentTurn?.movement.run?.grantedSquares : undefined;
  ctx.emit("action.resolved", { payment, runGranted, result: {
    id: ctx.generateId(), intent, status: "resolved", notes, checks, combatantDamage: [], coverDamage: [], ruleReferences: core(pages),
  } }, pages, intent.actorId, "player");
}

// Core pp. 127, 169. Owner decision: a committed step qualifies. Grant
// the additional pool separately, retaining the original unspent squares.
export function basicAction(ctx: CommandContext, turn: CombatTurnState, kind: "run" | "get-up") {
  const actorId = turn.combatantId;
  const actor = participant(ctx.encounter, actorId);
  const intent: CombatActionIntent = { id: ctx.generateId(), actorId, kind, target: { type: "self" } };
  if (kind === "run") {
    requireValid(actor.posture === "standing", "Get Up before using Run.");
    const { standard, run } = turn.movement;
    const grantedSquares = resolveSheet(actor, ctx.index.armor).stats.MOVE.effectiveValue;
    requireValid(!run && standard.started && standard.spentSquares > 0 && grantedSquares > 0,
      "Commit at least one square of standard movement before Run.");
    turn.movement.run = { grantedSquares, spentSquares: 0, started: false, closed: false };
  } else {
    requireValid(actor.posture === "prone", "Only a prone actor can Get Up.");
    actor.posture = "standing";
  }
  turn.action = { status: "spent", kind };
  actionResult(ctx, intent, "turn");
}
