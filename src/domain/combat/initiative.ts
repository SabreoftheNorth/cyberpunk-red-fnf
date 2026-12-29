import type { CombatantInstance, Encounter, InitiativeEntry } from "../models";
import { resolveCheckModifiers, resolveSheet } from "../rules";
import type { CatalogIndex } from "../validation";
import { participant, requireValid, validateMode, type CombatCommand, type CommandContext } from "./contracts";

export const reactionId = "initiative-reaction";

// Core p. 146. Existing allocations persist. Only Initiative Reaction is editable here.
export function soloPoints(actor: CombatantInstance) {
  const rank = actor.roles.roles.find(role => role.roleId === "solo")?.rank ?? 0;
  const allocations = actor.roles.allocations.filter(a => a.roleId === "solo");
  const current = allocations.filter(a => a.abilityId === reactionId);
  const other = allocations.reduce((sum, a) => sum + (a.abilityId === reactionId ? 0 : a.points), 0);
  return { rank, available: rank - other, reaction: current[0]?.points ?? 0, duplicate: current.length > 1 };
}

export function initiativeBase(actor: CombatantInstance, index: CatalogIndex) {
  const stats = resolveSheet(actor, index.armor).stats;
  const reflex = stats.REF.effectiveValue;
  const { reaction, available } = soloPoints(actor);
  requireValid(reaction <= available, "Combat Awareness allocations exceed Solo rank.");
  const { appliedModifiers, total } = resolveCheckModifiers({ kind: "initiative", isAction: false },
    [...actor.checkModifiers, ...actor.statusEffects.flatMap(e => e.checkModifiers)]);
  const modifiers = appliedModifiers.map(({ source, value }) => ({ source, value }));
  if (reaction) modifiers.push({ source: "Initiative Reaction", value: reaction });
  const base = reflex + total + reaction;
  requireValid([reflex + total, base, base + 10].every(Number.isSafeInteger), "Initiative exceeds safe limits.");
  requireValid(stats.MOVE.effectiveValue >= 0, "Review negative MOVE before starting.");
  return { reflex, modifiers, base };
}

export function eligibility(actor: CombatantInstance) {
  if (actor.participation !== "deployed") return actor.participation;
  if (!actor.position) return "Missing position";
  if (actor.controlMode !== "manual") return "Manual control required";
  if (actor.health.lifeState === "dead") return "Dead";
  if (actor.health.hitPoints.current < 1) return "Mortally wounded · Death Saves unavailable";
  if (actor.health.consciousness === "unconscious") return "Unconscious";
  if (soloPoints(actor).duplicate) return "Duplicate Initiative Reaction allocation";
  if (actor.injuries.length) return "Critical Injury handling unavailable";
  return null;
}

export function prepareQueue(ctx: CommandContext, command: Extract<CombatCommand, { type: "prepare" }>) {
  const { encounter } = ctx;
  const deployed = encounter.combatants.filter(c => c.participation === "deployed");
  requireValid(deployed.length, "Deploy at least one combatant in Edit mode.");
  const seen = new Set<string>();
  for (const { actorId, points } of command.reactions) {
    const actor = participant(encounter, actorId);
    const { rank, available, duplicate } = soloPoints(actor);
    requireValid(!duplicate && !seen.has(actorId) && rank > 0 && points <= available, "Invalid Solo point allocation.");
    seen.add(actorId);
    const allocations = actor.roles.allocations;
    const existing = allocations.find(a => a.roleId === "solo" && a.abilityId === reactionId);
    if (existing && points) existing.points = points;
    else if (existing) allocations.splice(allocations.indexOf(existing), 1);
    else if (points) allocations.push({ id: ctx.generateId(), roleId: "solo", abilityId: reactionId, points });
  }
  encounter.settings.ruleMode = command.ruleMode;
  encounter.settings.diceMode = command.diceMode;
  const queue = encounter.combat.initiative;
  queue.status = "rolling";
  queue.entries = deployed.map(actor => {
    const blocker = eligibility(actor);
    requireValid(!blocker, actor.identity.name + " · " + blocker);
    initiativeBase(actor, ctx.index);
    return {
      combatantId: actor.id, initialRoll: null, initiativeValue: 0,
      tieBreakRolls: [], joinedAtRound: 1, enabled: true,
    };
  });
}

// Core pp. 126–127, 168. Compare only completed passes within each tied
// prefix. A partial pass cannot split a group or overtake a higher score.
export function initiativeOrder(entries: InitiativeEntry[]) {
  const pending = entries.filter(e => !e.initialRoll);
  if (pending.length) return { ordered: entries, pending };
  const ordered: InitiativeEntry[] = [];
  const groups = [{ entries, depth: 0 }];
  while (groups.length) {
    const { entries: group, depth } = groups.pop()!;
    if (group.length === 1) {
      ordered.push(group[0]);
      continue;
    }
    const missing = group.filter(e => e.tieBreakRolls.length < depth);
    if (missing.length) {
      if (!pending.length) pending.push(...missing);
      ordered.push(...group);
      continue;
    }
    const buckets = new Map<number, InitiativeEntry[]>();
    for (const entry of group) {
      const score = depth ? entry.tieBreakRolls[depth - 1].total : entry.initiativeValue;
      const bucket = buckets.get(score) ?? [];
      bucket.push(entry);
      buckets.set(score, bucket);
    }
    // Stack order visits the highest-scoring unresolved group first.
    for (const score of [...buckets.keys()].sort((a, b) => a - b)) {
      groups.push({ entries: buckets.get(score)!, depth: depth + 1 });
    }
  }
  return { ordered, pending };
}

export function rollInitiative(ctx: CommandContext, command: Extract<CombatCommand, { type: "initiative" }>) {
  const { encounter, emit } = ctx;
  const { actorId, mode, face } = command;
  const queue = encounter.combat.initiative;
  const entry = initiativeOrder(queue.entries).pending.find(e => e.combatantId === actorId);
  requireValid(entry, "This combatant has no pending initiative roll.");
  validateMode(encounter, mode);
  requireValid((mode === "manual") === (face !== undefined), "Enter exactly one manual d10 or roll automatically.");
  const { reflex, modifiers, base } = initiativeBase(participant(encounter, actorId), ctx.index);
  // Owner interpretation of Core pp. 126–127, 130, 168. No critical die or LUCK.
  const expression = { count: 1, sides: 10 };
  const dieResult = face ?? ctx.engine.roll(expression).total;
  const roll = { mode, reflex, modifiers, dieResult, total: base + dieResult };
  const tie = !!entry.initialRoll;
  if (tie) entry.tieBreakRolls.push(roll);
  else {
    entry.initialRoll = roll;
    entry.initiativeValue = roll.total;
  }
  const pages = [126, 127, 146, 168];
  emit("dice.rolled", { roll: {
    id: ctx.generateId(), actorId, mode, purpose: tie ? "initiative-tiebreak" : "initiative",
    expression, dice: [{ sides: 10, value: dieResult, purpose: "primary", includedInTotal: true, contribution: dieResult }],
    diceSubtotal: dieResult, modifiers: [{ source: "Effective REF", value: reflex }, ...modifiers],
    total: roll.total, createdAt: ctx.now(),
  } }, pages, actorId, mode === "manual" ? "player" : "rule-engine");
  emit("initiative.rolled", { entry }, pages, actorId);
  const { ordered, pending } = initiativeOrder(queue.entries);
  queue.entries = ordered;
  queue.status = pending.length ? (pending[0].initialRoll ? "resolving-ties" : "rolling") : "ready";
  if (queue.status === "ready") emit("initiative.order-established", { combatantIds: ordered.map(e => e.combatantId) }, pages);
}

export function isLive(encounter: Encounter) {
  return ["initiative", "active", "paused"].includes(encounter.status);
}
