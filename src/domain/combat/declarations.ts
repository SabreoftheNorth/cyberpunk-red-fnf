import { conscious, disabledHand, traumaModifiers } from "../rules/trauma";
import type { CheckModifier } from "../models";
import {
  authorizeRuleOverride, calculateCheckTotal, evaluateRuleEnforcement,
  resolveCheckModifiers, resolveLuckExpenditure, resolveSheet, type RuleViolation, type SkillCheckAuthorization,
} from "../rules";
import {
  core, participant, requireValid, validateMode, type CheckDeclaration, type CheckReport,
  type CheckSide, type CommandContext, type LockedCheck, type LockedSide,
} from "./contracts";

// Core p. 130 leaves task identity and improved chances to the GM. Match the
// owner's task label per initiating actor, across changes of skill or DV.
export function isRetry(reports: CheckReport[], actorId: string, task: string) {
  const key = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
  return reports.findLast(r => r.actor.actorId === actorId && key(r.check.declaration.task) === key(task))
    ?.actor.outcome === "failure";
}

export function availableBonuses(reports: CheckReport[]) {
  const used = new Set(reports.flatMap(({ check }) =>
    [check.actor.input.complementaryId, check.defender?.input.complementaryId]));
  return reports.flatMap(({ check, actor, defender }) => {
    const result = actor.outcome === "success" ? actor : defender;
    return result && !used.has(result.id) ? [{ ...result, task: check.declaration.task }] : [];
  });
}

function lockSide(ctx: CommandContext, input: CheckSide, reports: CheckReport[]): LockedSide {
  const actor = participant(ctx.encounter, input.actorId);
  requireValid(conscious(actor), "Only a conscious, living combatant can make a Skill Check.");
  validateMode(ctx.encounter, input.mode);
  const definition = ctx.index.skills?.get(input.skillId);
  requireValid(definition, "Unknown skill.");
  const expenditure = resolveLuckExpenditure(actor.luck, input.luck, "before-roll");
  if (!expenditure.success) throw new Error(expenditure.message);
  const entry = actor.skills.find(s => s.skillId === definition.id &&
    s.specialization?.trim().toLowerCase() === input.specialization?.toLowerCase());
  const skillBase = resolveSheet(actor, ctx.index.armor).skill(definition, entry?.specialization ?? input.specialization);
  const additionalModifiers: CheckModifier[] = input.modifiers.map(({ source, value }, i) =>
    ({ source, value, id: "owner:" + i, scope: "skill-check" }));
  // Core p. 186. Only apply all-Action modifiers where the owner identifies an Action.
  const hands = input.hand === "both" ? ["left","right"] : input.hand ? [input.hand] : [];
  requireValid(!hands.some(h => disabledHand(actor,h)), "This hand is unusable.");
  additionalModifiers.push(...traumaModifiers(actor, hands));
  const bonus = input.complementaryId;
  if (bonus) requireValid(availableBonuses(reports).some(r => r.id === bonus), "Choose an unused successful check.");
  const modifiers = resolveCheckModifiers({
    kind: "skill-check", isAction: input.isAction, excludedModifierIds: entry?.mode === "base" ? entry.includedModifierIds : [],
  }, [...actor.checkModifiers, ...actor.statusEffects.flatMap(e => e.checkModifiers)], {
    additionalModifiers,
    complementaryBonuses: bonus ? [{ id: bonus, approved: true, consumed: false, source: bonus }] : [],
    extraTime: input.extraTime && { ...input.extraTime, approved: true },
  });
  requireValid(!input.extraTime || modifiers.extraTimeBonus, "Extra time requires at least four times the normal duration.");
  return { name: actor.identity.name, input, skillBase, modifiers, luck: actor.luck, pointsToSpend: input.luck };
}

export function declareCheck(ctx: CommandContext, declaration: CheckDeclaration, reports: CheckReport[]): LockedCheck {
  const actor = lockSide(ctx, declaration.actor, reports);
  const opposition = declaration.opposition;
  const defender = opposition.kind === "opposed" ? lockSide(ctx, opposition.defender, reports) : undefined;
  requireValid(actor.input.actorId !== defender?.input.actorId, "Choose a different defender.");
  requireValid(!actor.input.complementaryId || actor.input.complementaryId !== defender?.input.complementaryId,
    "A complementary check can be used only once.");
  // Verify the full numerical range including opposed margins before RNG.
  function total(side: LockedSide, diceContribution: number) {
    return calculateCheckTotal({ base: side.skillBase.finalBase, modifierTotal: side.modifiers.total,
      luckBonus: side.pointsToSpend, diceContribution }).total;
  }
  for (const [low, high] of [[-9, 20], [20, -9]]) {
    const target = opposition.kind === "difficulty" ? opposition.dv : total(defender!, high);
    requireValid(Number.isSafeInteger(total(actor, low) - target), "Check margin exceeds safe limits.");
  }
  const id = ctx.generateId();
  // Bind the authorization to the locked revision. Any intervening command
  // must cancel this declaration and invalidate its authorization first.
  const context = { actionId: id, stateRevision: ctx.revision + 1, mode: ctx.encounter.settings.ruleMode };
  const { authorization } = checkPolicy(context, declaration, reports);
  ctx.emit("system.note", { message: "Check locked · " + declaration.task }, [130], actor.input.actorId, "player");
  return { id, declaration, actor, defender, authorization };
}

// Recovery verifies the same authorization against the prior resolved checks.
export function checkPolicy(context: SkillCheckAuthorization["context"], declaration: CheckDeclaration, reports: CheckReport[]) {
  const violations: RuleViolation[] = [];
  if (isRetry(reports, declaration.actor.actorId, declaration.task) && !declaration.improvedOdds) {
    violations.push({
      id: "retry", code: "RETRY_WITHOUT_IMPROVEMENT", category: "gameplay", overrideable: true,
      message: "Explain how the chance of success improved before retrying.", ruleReference: core([130])[0],
    });
  }
  const authorization: SkillCheckAuthorization = { context, violations };
  const decision = evaluateRuleEnforcement(context, violations);
  if (declaration.overrideReason) {
    authorization.override = { ...context, reason: declaration.overrideReason, violationIds: violations.map(v => v.id) };
    const approval = authorizeRuleOverride(context, violations, authorization.override);
    if (!approval.success) throw new Error(approval.message);
    return { authorization, override: approval.decision.overrideRecord };
  } else if (!decision.allowed) throw new Error(violations[0].message);
  return { authorization, override: decision.overrideRecord };
}
