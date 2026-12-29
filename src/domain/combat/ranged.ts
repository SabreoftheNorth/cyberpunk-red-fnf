import { traumaModifiers } from "../rules/trauma";
import { RED_ATTACK_ACTION_CAPACITY } from "../models";
import type {
  AttackDeclarationRecord, BodyDamage, CheckModifier, CombatantInstance, Encounter, RangedPending,
  RangedShot, SectionDamage, ShotCheck, TurnActionState,
} from "../models";
import {
  calculateCheckTotal, resolveCheckModifiers, resolveCriticalRoll,
  resolveSheet, rollCriticalD10, type CriticalRollResult,
} from "../rules";
import type { CatalogIndex } from "../validation";
import { checkCapacity } from "./attack-declaration";
import { participant, requireValid, validateMode, type CombatSession, type CommandContext, type RangedCommand } from "./contracts";
import { validateAttack } from "./targeting";
import { attackBudget, matchReservation } from "./held-attack";
import { weaponState } from "./weapons";

export const shotPages = [130, 169, 170, 171, 172, 173, 186, 342];
export const damagePages = [184, 186, 187];
export const meleePages = [130, 169, 175, 176, 186, 342];
export const meleeDamagePages = [175, 176, ...damagePages];
export const coverPages = [...shotPages, 182];
type Fire = Extract<RangedCommand, { type: "fire" }>;
type Context = Pick<CommandContext, "encounter" | "index" | "catalog">;

// Core pp. 130, 172, 186, 342. Reactive Evasion is a Skill Check outside
// the defender's Action. Recorded Skill Bases already include their STAT.
function side(actor: CombatantInstance, index: CatalogIndex, skill: string, luckSpent: number, excellent: boolean, hands: string[] = []) {
  const attacking = skill !== "evasion";
  const def = index.skills?.get(skill);
  requireValid(def, "Missing attack or Evasion skill.");
  const base = resolveSheet(actor, index.armor).skill(def).finalBase;
  const entry = actor.skills.find(s => s.skillId === skill);
  const additionalModifiers: CheckModifier[] = traumaModifiers(actor, hands);
  if (excellent) {
    additionalModifiers.push({ id: "core:excellent", source: "Excellent quality", scope: "attack", value: 1 });
  }
  const resolved = resolveCheckModifiers({
    kind: skill === "melee-weapon" ? "melee-attack" : attacking ? "ranged-attack" : "skill-check", isAction: attacking,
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
  const operation = aim.melee ? "strike" : choice.target.type === "object" ? "fire-cover" : "fire";
  const actor = participant(ctx.encounter, actorId);
  const targetId = choice.target.type === "combatant" ? choice.target.combatantId : choice.target.objectId;
  const kind = aim.melee ? { melee: true as const } :
    choice.target.type === "object" ? { sectionId: choice.target.sectionId } : {};
  const weapon = actor.inventory.weapons.find(w => w.id === choice.weaponId)!;
  const profile = ctx.index.weapons.get(weapon.definitionId)!.attackProfiles.find(p => p.id === choice.profileId)!;
  const attack = side(actor, ctx.index, profile.skillId, choice.luck, weapon.quality === "excellent", aim.grip);
  const evade = choice.defense.type === "evasion" ?
    side(participant(ctx.encounter, targetId), ctx.index, "evasion", choice.defense.luck, false) : null;
  const loadedBefore = weapon.loadedAmmo.reduce((sum, stack) => sum + stack.quantity, 0);
  return {
    attack, evade, operation,
    result(a: ShotCheck, b: ShotCheck | null): RangedShot {
      requireValid(!!b === !!evade, "Use the declared defense.");
      const dv = b?.total ?? aim.dv!;
      return {
        declarationId, targetId, weaponId: weapon.id, name: aim.weapon, attack: a, evasion: b, dv,
        hit: a.total > dv, loadedBefore, malfunction: weapon.quality === "poor" && a.initialRoll === 1,
        rof: aim.rof, number: action.status === "attacking" ? 2 : 1, damageDice: profile.damage!.count, ...kind,
      };
    },
  };
}

// Apply once to a private actor draft. The triggering Poor shot is paid and
// compared normally even when the initial die is 1 (owner ruling).
export function payShot(actor: CombatantInstance, defender: CombatantInstance | undefined, shot: RangedShot): TurnActionState {
  const weapon = actor.inventory.weapons.find(w => w.id === shot.weaponId)!;
  if (!shot.melee) {
    const stack = weapon.loadedAmmo.find(s => s.quantity > 0)!;
    stack.quantity--;
    weapon.loadedAmmo = weapon.loadedAmmo.filter(s => s.quantity > 0);
  }
  weapon.malfunctioned = shot.malfunction;
  actor.luck.remaining -= shot.attack.luckSpent;
  if (shot.evasion) defender!.luck.remaining -= shot.evasion.luckSpent;
  const spentCapacity = shot.rof === 1 ? RED_ATTACK_ACTION_CAPACITY : shot.number;
  const attackBudget = { spentCapacity, attacksPerformed: shot.number };
  return spentCapacity === RED_ATTACK_ACTION_CAPACITY ? { status: "spent", kind: "attack", attackBudget } : { status: "attacking", attackBudget };
}

export function pendingDamage(shot: RangedShot): RangedPending | undefined {
  if (shot.hit) return { type: "damage", declarationId: shot.declarationId, targetId: shot.targetId, count: shot.damageDice,
    ...(shot.melee ? { melee: true } : {}), ...(shot.sectionId ? { sectionId: shot.sectionId } : {}) };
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
  const highest = Math.max(0, ...armor.map(a => a.currentSP));
  // Core p. 175 example treats SP 11 as 6, then ablates actual SP to 10.
  const sp = pending.melee ? Math.ceil(highest / 2) : highest;
  const total = dice.reduce((n, value) => n + value, 0);
  const hpBefore = target.health.hitPoints.current;
  const hpAfter = hpBefore - Math.max(0, total - sp);
  const ablation = total > sp ? 1 : 0;
  const layers = armor.map(a => ({ id: a.id, before: a.currentSP, after: Math.max(0, a.currentSP - ablation) }));
  return {
    declarationId: pending.declarationId, targetId: target.id, mode, dice, total, sp, layers, hpBefore, hpAfter,
    ...(hpAfter < hpBefore && target.health.stabilization.stabilized ?
      { priorStabilization: structuredClone(target.health.stabilization) } : {}),
    critical: dice.filter(d => d === 6).length >= 2, mortal: hpAfter < 1,
  };
}

export function applyBodyDamage(target: CombatantInstance, result: BodyDamage): RangedPending | undefined {
  target.health.hitPoints.current = result.hpAfter;
  for (const layer of result.layers) target.inventory.armor.find(a => a.id === layer.id)!.currentSP = layer.after;
  const { critical, mortal, declarationId, targetId } = result;
  if (result.priorStabilization) target.health.stabilization.stabilized = false;
  const extra = result.hpBefore < 1 && result.hpAfter < result.hpBefore;
  if (extra) target.health.deathSave.accumulatedPenalty++;
  if (critical || extra || (mortal && result.hpBefore >= 1)) {
    return { type: "consequences", declarationId, targetId, critical, mortal, ...(extra ? { extra: true } : {}) };
  }
}

// Core p. 182. Only the selected section takes damage. Excess is lost.
export function sectionHP(encounter: Encounter, objectId: string, sectionId: string) {
  const object = encounter.battlefield.objectLayer.objects.find(o => o.id === objectId);
  const hp = object?.sections.find(s => s.id === sectionId)?.cover?.hitPoints;
  requireValid(hp, "Missing cover section.");
  return hp;
}

export function damageSection(encounter: Encounter, pending: Extract<RangedPending, { type: "damage" }>,
  mode: BodyDamage["mode"], dice: number[]): SectionDamage {
  const { declarationId, targetId, sectionId } = pending;
  requireValid(sectionId && dice.length === pending.count, "Supply the exact cover damage dice.");
  const hp = sectionHP(encounter, targetId, sectionId);
  const hpBefore = hp.current;
  requireValid(hpBefore > 0 && hpBefore <= hp.maximum, "Invalid section HP.");
  const total = dice.reduce((sum, face) => sum + face, 0);
  hp.current = Math.max(0, hpBefore - total);
  return { declarationId, targetId, sectionId, mode, dice, total, hpBefore, hpAfter: hp.current,
    excess: Math.max(0, total - hpBefore) };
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
  const turn = attackBudget(ctx.encounter, turnId, actorId);
  requireValid(!session.pending, "Finish the pending Skill Check.");
  if (cmd.type === "forgo-attack") {
    turn.action = forfeit(turn.action);
    ctx.emit("attack.forgone", { turnId }, [169], actorId, "player");
    return session;
  }
  if (cmd.type === "damage") {
    const pending = encounter.combat.rangedPending;
    requireValid(pending?.type === "damage" && pending.declarationId === cmd.declarationId, "No matching damage step.");

    validateMode(encounter, cmd.dice.mode);
    const dice = cmd.dice.mode === "manual" ? cmd.dice.values : ctx.engine.roll({ count: pending.count, sides: 6 }).rolls;
    if (pending.sectionId) {
      ctx.emit("cover.damage", damageSection(encounter, pending, cmd.dice.mode, dice), [182], actorId);
      delete encounter.combat.rangedPending;
      return session;
    }
    const target = participant(encounter, pending.targetId);
    const result = bodyDamage(target, pending, cmd.dice.mode, dice);
    encounter.combat.rangedPending = applyBodyDamage(target, result);
    ctx.emit(pending.melee ? "melee.damage" : "ranged.damage", result, pending.melee ? meleeDamagePages : damagePages, actorId);
    return session;
  }
  const lock = session.pendingAttack;
  requireValid(lock && lock.record.declarationId === cmd.declarationId && lock.revision === ctx.revision,
    "Reopen the current declaration.");
  const held = encounter.combat.pendingHeldAction;
  if (held) matchReservation(held.action,lock.record.choice);
  const plan = prepareShot(ctx, actorId, lock.record, turn.action);
  requireValid(cmd.type === plan.operation, "Use the declared attack mode and target.");
  const evasion = "evasion" in cmd ? cmd.evasion : undefined;
  requireValid(!!plan.evade === !!evasion, "Supply only the declared checks.");
  const attack = provider(ctx, cmd.attack);
  const evade = evasion && provider(ctx, evasion);
  // Validate both providers before consuming any automatic dice.
  const attackCheck = plan.attack(cmd.attack.mode, attack());
  const defenseCheck = plan.evade && evade && evasion ? plan.evade(evasion.mode, evade()) : null;
  const shot = plan.result(attackCheck, defenseCheck);
  const actor = participant(encounter, actorId);
  if (ctx.firstWeaponChange) shot.initial = structuredClone(weaponState(actor));
  turn.action = payShot(actor, shot.sectionId ? undefined : participant(encounter, shot.targetId), shot);
  encounter.combat.rangedPending = pendingDamage(shot);
  if (shot.melee) ctx.emit("melee.strike", shot, meleePages, actorId);
  else ctx.emit("ranged.shot", shot, shot.sectionId ? coverPages : shotPages, actorId);
  return { ...session, pendingAttack: undefined };
}

export function guardRanged(encounter: Encounter, command: string) {
  const pending = encounter.combat.rangedPending;
  if (pending?.type === "damage") requireValid(command === "damage", "Resolve the committed damage roll first.");
  if (pending?.type === "consequences") requireValid(command === "consequence" || command === "abandon", "Resolve the pending consequences first.");
}
