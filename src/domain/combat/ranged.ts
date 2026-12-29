import { RED_ATTACK_ACTION_CAPACITY } from "../models";
import type {
  AttackDeclarationRecord, BodyDamage, CheckModifier, CombatantInstance, Encounter, RangedPending,
  RangedShot, ShotCheck, TurnActionState,
} from "../models";
import {
  calculateCheckTotal, getWoundSummary, resolveCheckModifiers, resolveCriticalRoll,
  resolveSheet, rollCriticalD10, type CriticalRollResult,
} from "../rules";
import type { CatalogIndex } from "../validation";
import { checkCapacity } from "./attack-declaration";
import { participant, requireValid, validateMode, type CombatSession, type CommandContext, type RangedCommand } from "./contracts";
import { validateAttack } from "./targeting";
import { current } from "./turn-actions";
import { weaponState } from "./weapons";

export const shotPages = [130, 169, 170, 171, 172, 173, 186, 342];
export const damagePages = [184, 186, 187];
type Fire = Extract<RangedCommand, { type: "fire" }>;
type Context = Pick<CommandContext, "encounter" | "index" | "catalog">;

// Core pp. 130, 172, 186, 342. Reactive Evasion is a Skill Check outside
// the defender's Action. Recorded Skill Bases already include their STAT.
function side(actor: CombatantInstance, index: CatalogIndex, skill: string, luckSpent: number, excellent: boolean) {
  const attacking = skill !== "evasion";
  const def = index.skills?.get(skill);
  requireValid(def, "Missing attack or Evasion skill.");
  const base = resolveSheet(actor, index.armor).skill(def).finalBase;
  const entry = actor.skills.find(s => s.skillId === skill);
  const additionalModifiers: CheckModifier[] = [];
  if (attacking && getWoundSummary(actor.health).state === "seriously-wounded") {
    additionalModifiers.push({ id: "core:serious", source: "Seriously Wounded", scope: "all-actions", value: -2 });
  }
  if (excellent) {
    additionalModifiers.push({ id: "core:excellent", source: "Excellent quality", scope: "attack", value: 1 });
  }
  const resolved = resolveCheckModifiers({
    kind: attacking ? "ranged-attack" : "skill-check", isAction: attacking,
    excludedModifierIds: entry?.mode === "base" ? entry.includedModifierIds : [],
  }, [...actor.checkModifiers, ...actor.statusEffects.flatMap(e => e.checkModifiers)], { additionalModifiers });
  const modifiers = resolved.appliedModifiers.map(({ source, value }) => ({ source, value }));
  const total = (diceContribution: number) =>
    calculateCheckTotal({ base, modifierTotal: resolved.total, luckBonus: luckSpent, diceContribution }).total;
  total(-9);
  total(20);
  return (mode: ShotCheck["mode"], roll: CriticalRollResult): ShotCheck => ({
    actorId: actor.id, skill, base, modifiers, luckBefore: actor.luck.remaining, luckSpent,
    mode, initialRoll: roll.initialRoll, additionalRoll: roll.additionalRoll, total: total(roll.total),
  });
}

// Shared by command validation and historical consistency checks. The latter
// supply recorded faces only and never invoke the random source.
export function prepareShot(ctx: Context, actorId: string, record: AttackDeclarationRecord, action: TurnActionState) {
  const { choice, declarationId } = record;
  const aim = validateAttack(ctx, actorId, choice);
  checkCapacity(action, aim.rof);
  requireValid(!aim.melee && choice.target.type === "combatant" && aim.dv !== null,
    "Melee and cover resolution are deferred.");
  const actor = participant(ctx.encounter, actorId);
  const targetId = choice.target.combatantId;
  const target = participant(ctx.encounter, targetId);
  const weapon = actor.inventory.weapons.find(w => w.id === choice.weaponId)!;
  const profile = ctx.index.weapons.get(weapon.definitionId)!.attackProfiles.find(p => p.id === choice.profileId)!;
  const attack = side(actor, ctx.index, profile.skillId, choice.luck, weapon.quality === "excellent");
  const evade = choice.defense.type === "evasion" ?
    side(target, ctx.index, "evasion", choice.defense.luck, false) : null;
  const loadedBefore = weapon.loadedAmmo.reduce((sum, stack) => sum + stack.quantity, 0);
  return {
    attack, evade,
    result(a: ShotCheck, b: ShotCheck | null): RangedShot {
      requireValid(!!b === !!evade, "Use the declared defense.");
      const dv = b?.total ?? aim.dv!;
      return {
        declarationId, targetId, weaponId: weapon.id, name: aim.weapon, attack: a, evasion: b, dv,
        hit: a.total > dv, loadedBefore, malfunction: weapon.quality === "poor" && a.initialRoll === 1,
        rof: aim.rof, number: action.status === "attacking" ? 2 : 1, damageDice: profile.damage!.count,
      };
    },
  };
}

// Apply once to a private actor draft. The triggering Poor shot is paid and
// compared normally even when the initial die is 1 (owner ruling).
export function payShot(actor: CombatantInstance, defender: CombatantInstance, shot: RangedShot): TurnActionState {
  const weapon = actor.inventory.weapons.find(w => w.id === shot.weaponId)!;
  const stack = weapon.loadedAmmo.find(s => s.quantity > 0)!;
  stack.quantity--;
  weapon.loadedAmmo = weapon.loadedAmmo.filter(s => s.quantity > 0);
  weapon.malfunctioned = shot.malfunction;
  actor.luck.remaining -= shot.attack.luckSpent;
  if (shot.evasion) defender.luck.remaining -= shot.evasion.luckSpent;
  const spentCapacity = shot.rof === 1 ? RED_ATTACK_ACTION_CAPACITY : shot.number;
  const attackBudget = { spentCapacity, attacksPerformed: shot.number };
  return spentCapacity === RED_ATTACK_ACTION_CAPACITY ? { status: "spent", kind: "attack", attackBudget } : { status: "attacking", attackBudget };
}

export function pendingDamage(shot: RangedShot): RangedPending | undefined {
  if (shot.hit) return { type: "damage", declarationId: shot.declarationId, targetId: shot.targetId, count: shot.damageDice };
}

export function forfeit(action: TurnActionState): TurnActionState {
  requireValid(action.status === "attacking", "No second attack to forgo.");
  return { status: "spent", kind: "attack", attackBudget: { spentCapacity: RED_ATTACK_ACTION_CAPACITY, attacksPerformed: 1 } };
}

// Core pp. 184, 186–187. Highest body SP stops damage. Penetration ablates
// all worn body layers once. Double sixes apply even if no damage penetrates.
export function bodyDamage(target: CombatantInstance, pending: Extract<RangedPending, { type: "damage" }>,
  mode: BodyDamage["mode"], dice: number[]): BodyDamage {
  requireValid(dice.length === pending.count && dice.every(d => Number.isInteger(d) && d >= 1 && d <= 6),
    "Supply the exact weapon damage dice.");
  const armor = target.inventory.armor.filter(a => a.equipped && a.location === "body");
  const sp = Math.max(0, ...armor.map(a => a.currentSP));
  const total = dice.reduce((n, value) => n + value, 0);
  const hpBefore = target.health.hitPoints.current;
  const hpAfter = hpBefore - Math.max(0, total - sp);
  const ablation = total > sp ? 1 : 0;
  const layers = armor.map(a => ({ id: a.id, before: a.currentSP, after: Math.max(0, a.currentSP - ablation) }));
  return {
    declarationId: pending.declarationId, targetId: target.id, mode, dice, total, sp, layers, hpBefore, hpAfter,
    critical: dice.filter(d => d === 6).length >= 2, mortal: hpAfter < 1,
  };
}

export function applyBodyDamage(target: CombatantInstance, result: BodyDamage): RangedPending | undefined {
  target.health.hitPoints.current = result.hpAfter;
  for (const layer of result.layers) target.inventory.armor.find(a => a.id === layer.id)!.currentSP = layer.after;
  const { critical, mortal, declarationId, targetId } = result;
  if (critical || mortal) return { type: "consequences", declarationId, targetId, critical, mortal };
}

function provider(ctx: CommandContext, input: Fire["attack"]) {
  validateMode(ctx.encounter, input.mode);
  if (input.mode === "automatic") return () => rollCriticalD10(ctx.engine);
  const roll = resolveCriticalRoll(input.initialRoll, input.additionalRoll);
  return () => roll;
}

export function rangedCommand(ctx: CommandContext, session: CombatSession, cmd: RangedCommand): CombatSession {
  const { encounter } = ctx;
  const { actorId, turnId } = cmd;
  const turn = current(encounter, turnId, actorId);
  requireValid(!session.pending, "Finish the pending Skill Check.");
  if (cmd.type === "forgo-attack") {
    turn.action = forfeit(turn.action);
    ctx.emit("attack.forgone", { turnId }, [169], actorId, "player");
    return session;
  }
  if (cmd.type === "damage") {
    const pending = encounter.combat.rangedPending;
    requireValid(pending?.type === "damage" && pending.declarationId === cmd.declarationId, "No matching damage step.");
    const target = participant(encounter, pending.targetId);
    validateMode(encounter, cmd.dice.mode);
    const dice = cmd.dice.mode === "manual" ? cmd.dice.values : ctx.engine.roll({ count: pending.count, sides: 6 }).rolls;
    const result = bodyDamage(target, pending, cmd.dice.mode, dice);
    encounter.combat.rangedPending = applyBodyDamage(target, result);
    ctx.emit("ranged.damage", result, damagePages, actorId);
    return session;
  }
  const lock = session.pendingAttack;
  requireValid(lock && lock.record.declarationId === cmd.declarationId && lock.revision === ctx.revision,
    "Reopen the current declaration.");
  const plan = prepareShot(ctx, actorId, lock.record, turn.action);
  requireValid(!!plan.evade === !!cmd.evasion, "Supply only the declared checks.");
  const attack = provider(ctx, cmd.attack);
  const evade = cmd.evasion && provider(ctx, cmd.evasion);
  // Validate both providers before consuming any automatic dice.
  const attackCheck = plan.attack(cmd.attack.mode, attack());
  const defenseCheck = plan.evade && evade && cmd.evasion ? plan.evade(cmd.evasion.mode, evade()) : null;
  const shot = plan.result(attackCheck, defenseCheck);
  const actor = participant(encounter, actorId);
  if (ctx.firstWeaponChange) shot.initial = structuredClone(weaponState(actor));
  turn.action = payShot(actor, participant(encounter, shot.targetId), shot);
  encounter.combat.rangedPending = pendingDamage(shot);
  ctx.emit("ranged.shot", shot, shotPages, actorId);
  return { ...session, pendingAttack: undefined };
}

export function guardRanged(encounter: Encounter, command: string) {
  const pending = encounter.combat.rangedPending;
  if (pending?.type === "damage") requireValid(command === "damage", "Resolve the committed damage roll first.");
  if (pending?.type === "consequences") requireValid(command === "abandon", "Pending Batch F consequences. Only abandonment is available.");
}
