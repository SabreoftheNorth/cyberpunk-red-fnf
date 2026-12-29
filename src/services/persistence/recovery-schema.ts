import { z } from "zod";
import { attackChoiceSchema, declaration, handlingSchema, type CheckReport } from "../../domain/combat/contracts";
import type { EncounterTransaction } from "../../domain/models";
import {
  HealthStateSchema, StabilizationStateSchema, EquipmentLoadoutSchema, WeaponInstanceSchema, AmmunitionStackSchema,
  CheckModifierSchema, CombatActionIntentSchema as intent, EncounterSchema, EncounterStatusSchema,
  EntityIdSchema as id, GridPositionSchema as point, HeldActionStateSchema as hold,
  InitiativeEntrySchema, LuckStateSchema, NonnegativeIntegerSchema as count, OngoingCombatTaskSchema,
  RuleModeSchema, RuleReferenceSchema, SkillModifierSchema, StatKeySchema, StatModifierSchema,
  TimestampSchema as time,
} from "../../domain/validation";

// This is the recovery v1 wire format. Accept only the event variants emitted
// by the playable commands. Encounter and template JSON have their own codecs.
const object = z.strictObject;
const int = z.int();
const refs = z.array(RuleReferenceSchema);
const roll = object({
  id, actorId: id, purpose: z.enum(["initiative", "initiative-tiebreak", "skill-check"]),
  mode: z.enum(["automatic", "manual"]), createdAt: time,
  expression: object({ count: z.literal(1), sides: z.literal(10) }),
  dice: z.array(object({
    sides: z.literal(10), value: z.int().min(1).max(10), includedInTotal: z.literal(true),
    contribution: int, purpose: z.enum(["primary", "critical-success", "critical-failure"]),
  })).min(1).max(2),
  modifiers: z.array(object({ source: z.string(), value: int, sourceId: id.optional() })),
  diceSubtotal: int, total: int,
});
const result = object({
  id, actorId: id, roll, base: object({
    stat: StatKeySchema, statValue: int, skillId: id, skillLevel: int.optional(), baseValue: int,
  }),
  criticalState: z.enum(["none", "critical-success", "critical-failure"]),
  opposition: z.discriminatedUnion("type", [
    object({ type: z.literal("difficulty-value"), difficultyValue: int }),
    object({ type: z.literal("opposed-check"), opponentId: id, opponentRollId: id, opponentTotal: int }),
  ]),
  finalTotal: int, margin: int, outcome: z.enum(["success", "failure"]), ruleReferences: refs,
});

const side = object({
  name: z.string(), input: declaration.shape.actor, luck: LuckStateSchema, pointsToSpend: count,
  skillBase: object({
    skillId: id, specialization: z.string().nullable(), mode: z.enum(["level", "base", "untrained"]),
    stat: StatKeySchema, statResult: object({
      stat: StatKeySchema, baseValue: int, modifiers: z.array(StatModifierSchema),
      modifierTotal: int, rawValue: int, minimum: int.nullable(), maximum: int.nullable(),
      limitAdjustment: int, effectiveValue: int,
    }),
    skillLevel: int.nullable(), recordedBase: int.nullable(), referenceStatValue: int.nullable(),
    statAdjustment: int, baseBeforeModifiers: int, appliedModifiers: z.array(SkillModifierSchema),
    excludedModifierIds: z.array(id), modifierTotal: int, finalBase: int,
  }),
  modifiers: object({
    appliedModifiers: z.array(CheckModifierSchema),
    excludedModifiers: z.array(object({
      modifier: CheckModifierSchema, reason: z.enum(["scope-mismatch", "condition-inactive", "already-included"]),
    })),
    ordinaryModifierTotal: int, extraTimeBonus: int, total: int,
    complementaryBonus: object({ value: int, selectedBonusId: id.nullable(), eligibleBonusIds: z.array(id) }),
  }),
});
const policy = { actionId: id, stateRevision: count, mode: RuleModeSchema };
const violations = z.array(object({
  id, code: id, category: z.literal("gameplay"), message: id, overrideable: z.boolean(), ruleReference: RuleReferenceSchema,
}));
const authorization = z.enum(["explicit-override", "sandbox-policy"]);
export const report = object({
  check: object({
    id, declaration, actor: side, defender: side.optional(),
    authorization: object({
      context: object(policy), violations, override: object({ ...policy, reason: id, violationIds: z.array(id) }).optional(),
    }),
  }),
  actor: result, defender: result.optional(),
  override: object({ ...policy, authorization, reason: id, violations }).nullable(),
}) satisfies z.ZodType<CheckReport>;

function event<K extends string, S extends z.ZodRawShape>(type: K, payload: S) {
  return object({
    id, transactionId: id, actorId: id.optional(), createdAt: time, sequence: count,
    context: object({
      encounterId: id, roundNumber: count, turnId: id.nullable(), activeCombatantId: id.nullable(), elapsedSeconds: count,
    }),
    origin: z.enum(["player", "rule-engine", "system", "manual-override"]), ruleReferences: refs,
    type: z.literal(type), payload: object(payload),
  });
}

const initial = object({
  weapons: z.array(WeaponInstanceSchema), ammunition: z.array(AmmunitionStackSchema), loadout: EquipmentLoadoutSchema,
}).optional();
const mode = z.enum(["manual", "automatic"]);
const face = z.int().min(1).max(10);
const shotCheck = object({
  actorId: id, skill: id, base: int, modifiers: z.array(object({ source: z.string(), value: int })),
  luckBefore: count, luckSpent: count, mode, initialRoll: face, additionalRoll: face.nullable(), total: int,
});
const attackFields = {
  declarationId: id, targetId: id, weaponId: id, name: id, attack: shotCheck, evasion: shotCheck.nullable(),
  dv: int, hit: z.boolean(), loadedBefore: count, malfunction: z.boolean(), rof: z.union([z.literal(1), z.literal(2)]),
  number: count, damageDice: count, initial,
};
const damageFields = {
  declarationId: id, targetId: id, mode, dice: z.array(z.int().min(1).max(6)).min(1).max(5),
  total: count, sp: count, layers: z.array(object({ id, before: count, after: count })),
  hpBefore: int, hpAfter: int, priorStabilization: StabilizationStateSchema.optional(), critical: z.boolean(), mortal: z.boolean(),
};
const transaction = object({
  id, encounterId: id, actorId: id.optional(), createdAt: time, beforeSnapshotId: id, afterSnapshotId: id,
  description: id, kind: z.enum(["setup", "initiative", "movement", "action", "turn-progression",
    "round-progression", "equipment-change", "manual-adjustment", "encounter-lifecycle"]),
  events: z.array(z.discriminatedUnion("type", [
    event("encounter.status-changed", { previous: EncounterStatusSchema, current: EncounterStatusSchema }),
    event("round.started", { roundNumber: count }), event("round.ended", { roundNumber: count }),
    event("turn.started", { turnId: id, combatantId: id }), event("turn.ended", { turnId: id, combatantId: id }),
    event("initiative.rolled", { entry: InitiativeEntrySchema }),
    event("initiative.order-established", { combatantIds: z.array(id) }),
    event("dice.rolled", { roll }),
    event("check.resolved", { result, luck: object({ before: count, spent: count, after: count }) }),
    event("action.declared", { intent }),
    event("action.resolved", { payment: z.enum(["turn", "held", "installment"]), runGranted: count.optional(), result: object({
      id, intent, status: z.literal("resolved"), notes: z.string().optional(), checks: z.array(result),
      combatantDamage: z.array(z.never()), coverDamage: z.array(z.never()), ruleReferences: refs,
    }) }),
    event("attack.declaration", {
      declarationId: id, state: z.enum(["locked", "cancelled"]), choice: attackChoiceSchema,
      weapon: id, targetName: id, distance: count, dv: count.positive().nullable(),
    }),
    event("medical.resolved", {
      before: HealthStateSchema, step: z.discriminatedUnion("kind", [
        object({ kind: z.literal("injury-roll"), mode, dice: z.array(z.int().min(1).max(6)).length(2) }),
        object({ kind: z.literal("apply-injury"), side: z.enum(["left","right"]).optional() }),
        object({ kind: z.literal("mortality") }),
        object({ kind: z.literal("death-save"), mode, face }),
        object({ kind: z.literal("stabilize"), checkId: id, success: z.boolean(), dv: count }),
        object({ kind: z.literal("overexertion"), squares: count }),
        object({ kind: z.literal("wake") }),
      ]), after: HealthStateSchema, message: id, grip: initial, declarationId: id.optional(),
    }),
    event("ranged.shot", { ...attackFields, sectionId: id.optional() }),
    event("melee.strike", { ...attackFields, melee: z.literal(true) }),
    event("ranged.damage", damageFields),
    event("melee.damage", damageFields),
    event("cover.damage", {
      declarationId: id, targetId: id, sectionId: id, mode, dice: z.array(z.int().min(1).max(6)).min(2).max(5),
      total: count, hpBefore: count.positive(), hpAfter: count, excess: count,
    }),
    event("attack.forgone", { turnId: id }),
    event("weapon.handled", {
      weaponId: id, name: z.string(), handling: handlingSchema, position: point,
      cost: z.enum(["use-object", "reload", "clear-malfunction"]).nullable(),
      initial,
      transfer: object({
        ammunitionId: id, loadedBefore: count, loadedAfter: count, reserveBefore: count, reserveAfter: count,
      }).optional(),
    }),
    event("movement.resolved", { result: object({
      id, combatantId: id, origin: point, destination: point,
      path: object({ positions: z.array(point).min(2), movementCost: count }),
      movementBudget: z.enum(["standard", "run"]), movementSpent: count, movementRemaining: count, ruleReferences: refs,
    }) }),
    event("task.changed", { task: OngoingCombatTaskSchema, decision: z.enum(["progress", "completed", "retain", "cancel"]) }),
    event("held-action.changed", {
      hold, heldActionId: id, previous: hold.shape.status.nullable(), current: hold.shape.status,
    }),
    event("rule.overridden", { override: object({
      ...policy, violationId: id, ruleCode: id, description: id, reason: id, authorization, ruleReferences: refs,
    }) }),
    event("system.note", { message: id }),
  ])).min(1),
}) satisfies z.ZodType<EncounterTransaction>;

export const recoverySchema = object({
  version: z.literal(1), revision: count, encounter: EncounterSchema,
  transactions: z.array(transaction), reports: z.array(report),
});
