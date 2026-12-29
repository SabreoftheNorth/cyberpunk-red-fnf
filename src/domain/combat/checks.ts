import { validateCare } from "./medical";
import { completeSkill, skillIntent } from "./execution";
import type { CheckResolutionRecord, DiceRollRecord } from "../models";
import {
  createAutomaticCheckDice, createManualCheckDice, executeDifficultySkillCheck, executeOpposedSkillCheck,
  type CheckDiceRecord, type ManualCheckDiceInput,
} from "../rules";
import { declareCheck } from "./declarations";
import {
  core, participant, requireValid, type CheckReport, type CombatCommand, type CombatSession,
  type CommandContext, type LockedCheck, type LockedSide,
} from "./contracts";

type Resolve = Extract<CombatCommand, { type: "resolve" }>;
const pages = [128, 129, 130];

function provider(ctx: CommandContext, side: LockedSide, faces?: ManualCheckDiceInput) {
  if (side.input.mode === "automatic") {
    requireValid(!faces, "Automatic rolls do not accept manual dice.");
    return createAutomaticCheckDice(ctx.engine);
  }
  requireValid(faces, "Enter the manual dice.");
  // Validate both manual records before a mixed check can draw any random die.
  const record = createManualCheckDice(() => faces)();
  return () => record;
}

function record(ctx: CommandContext, side: LockedSide, dice: CheckDiceRecord,
  total: number, success: boolean, margin: number): CheckResolutionRecord {
  const { skillBase: base, modifiers, input } = side;
  const { roll } = dice;
  const criticalState = roll.classification === "normal" ? "none" : roll.classification;
  const diceRoll: DiceRollRecord = {
    id: ctx.generateId(), actorId: input.actorId, purpose: "skill-check", mode: dice.source,
    expression: { count: 1, sides: 10 }, createdAt: ctx.now(), diceSubtotal: roll.total, total,
    dice: [{ sides: 10, purpose: "primary", includedInTotal: true, value: roll.initialRoll, contribution: roll.initialRoll }],
    modifiers: [
      { source: "Skill Base", sourceId: base.skillId, value: base.finalBase },
      ...modifiers.appliedModifiers.map(m => ({ source: m.source, value: m.value, sourceId: m.id })),
    ],
  };
  if (criticalState !== "none") diceRoll.dice.push({
    sides: 10, purpose: criticalState, includedInTotal: true, value: roll.additionalRoll!, contribution: roll.adjustment,
  });
  if (input.complementaryId) diceRoll.modifiers.push({ source: "Complementary", value: 1, sourceId: input.complementaryId });
  if (modifiers.extraTimeBonus) diceRoll.modifiers.push({ source: "Extra time", value: modifiers.extraTimeBonus });
  if (input.luck) diceRoll.modifiers.push({ source: "LUCK", value: input.luck });
  return {
    id: ctx.generateId(), actorId: input.actorId, criticalState, roll: diceRoll, finalTotal: total, margin,
    base: { baseValue: base.finalBase, skillId: base.skillId, stat: base.stat,
      statValue: base.statResult.effectiveValue, skillLevel: base.skillLevel ?? undefined },
    opposition: { type: "unopposed" }, outcome: success ? "success" : "failure", ruleReferences: core(pages),
  };
}

function against(other: CheckResolutionRecord) {
  return { type: "opposed-check" as const, opponentId: other.actorId, opponentRollId: other.roll.id, opponentTotal: other.finalTotal };
}

function resolve(ctx: CommandContext, check: LockedCheck, command: Resolve): CheckReport {
  const { actor, defender, authorization, declaration } = check;
  const { opposition } = declaration;
  requireValid(authorization.context.stateRevision === ctx.revision, "Stale check authorization.");
  requireValid(defender || !command.defender, "Unexpected defender dice.");
  const dice = provider(ctx, actor, command.actor);
  const result = opposition.kind === "difficulty"
    ? executeDifficultySkillCheck({ authorization, participant: actor, dv: opposition.dv, dice })
    : executeOpposedSkillCheck({ authorization, attacker: actor, defender: defender!,
        attackerDice: dice, defenderDice: provider(ctx, defender!, command.defender) });
  requireValid(result.executed, "Cannot authorize this check or spend the declared LUCK.");
  const override = result.decision.overrideRecord;
  if (override) for (const violation of override.violations) {
    ctx.emit("rule.overridden", { override: {
      ruleCode: violation.code, reason: override.reason, actionId: check.id,
      description: violation.message, stateRevision: override.stateRevision, mode: override.mode,
      authorization: override.authorization, violationId: violation.id, ruleReferences: core([130]),
    } }, [130], actor.input.actorId, "manual-override");
  }
  const { success, margin } = result.resolution;
  const acting = participant(ctx.encounter, actor.input.actorId);
  let a: CheckResolutionRecord;
  let b: CheckResolutionRecord | undefined;
  if (result.kind === "difficulty") {
    acting.luck = result.expenditure.nextState;
    a = record(ctx, actor, result.dice, result.resolution.check.total, success, margin);
    a.opposition = { type: "difficulty-value", difficultyValue: result.resolution.dv };
  } else {
    acting.luck = result.attackerExpenditure.nextState;
    participant(ctx.encounter, defender!.input.actorId).luck = result.defenderExpenditure.nextState;
    a = record(ctx, actor, result.attackerDice, result.resolution.attacker.total, success, margin);
    b = record(ctx, defender!, result.defenderDice, result.resolution.defender.total, !success, -margin || 0);
    a.opposition = against(b);
    b.opposition = against(a);
  }
  for (const side of b ? [a, b] : [a]) {
    ctx.emit("dice.rolled", { roll: side.roll }, pages, side.actorId, side.roll.mode === "manual" ? "player" : "rule-engine");
    const locked = side === a ? actor : defender!;
    const luck = {
      before: locked.luck.remaining, spent: locked.pointsToSpend,
      after: participant(ctx.encounter, side.actorId).luck.remaining,
    };
    ctx.emit("check.resolved", { result: side, luck }, [...pages, 186, 412], side.actorId);
  }
  return { actor: a, defender: b, check, override };
}

export function checkCommand(ctx: CommandContext, session: CombatSession,
  command: Resolve | Extract<CombatCommand, { type: "declare" | "cancel-check" }>): CombatSession {
  requireValid(ctx.encounter.status === "active", "Checks require active combat.");
  const { pending, reports } = session;
  if (command.type === "declare") {
    requireValid(!pending, "Finish the current check first.");
    skillIntent(ctx.encounter, command.check);
    if (command.check.useSkill?.source === "stabilize") validateCare(ctx.encounter, ctx.catalog, command.check);
    return { ...session, pending: declareCheck(ctx, command.check, reports) };
  }
  requireValid(pending?.id === command.checkId, "No matching locked declaration.");
  if (command.type === "cancel-check") {
    ctx.emit("system.note", { message: "Check cancelled · " + pending.declaration.task }, [], pending.actor.input.actorId, "player");
    return { ...session, pending: null };
  }
  skillIntent(ctx.encounter, pending.declaration);
  const report = resolve(ctx, pending, command);
  completeSkill(ctx, report);
  return { ...session, pending: null, reports: [...reports, report] };
}
