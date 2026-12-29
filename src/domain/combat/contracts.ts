import { z } from "zod";
import type { DiceEngine } from "../dice";
import type { FactoryContext } from "../factories";
import type {
  AttackDeclarationRecord, CheckResolutionRecord, CombatEventOrigin, CombatEventPayloadMap, CombatEventType,
  Encounter, EncounterHistoryState, EncounterSnapshot, EncounterTransaction, RuleReference,
} from "../models";
import type { PreparedSkillCheck, RuleOverrideRecord, SkillCheckAuthorization } from "../rules";
import { GridPositionSchema, SingleActionTargetSchema, HeldActionTriggerSchema, EncounterConclusionSchema, EncounterSettingsSchema, EntityIdSchema, type CatalogIndex } from "../validation";

const mode = z.enum(["manual", "automatic"]);
const d10 = z.int().min(1).max(10);
const faces = z.strictObject({ initialRoll: d10, additionalRoll: d10.optional() });
const shotDiceSchema = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("manual"), ...faces.shape }),
  z.strictObject({ mode: z.literal("automatic") }),
]);
const id = EntityIdSchema;
const text = z.string().trim().min(1);
const turn = { actorId: id, turnId: id };
const target = SingleActionTargetSchema;
const object = z.strictObject({ kind: z.literal("use-object"), notes: text, target });
const skill = z.strictObject({
  kind: z.literal("use-skill"), notes: text, target, skillId: id, specialization: text.optional(),
});
const longAction = z.discriminatedUnion("kind", [object, skill]);
export const reservedAttack = z.strictObject({
  kind: z.literal("attack"), reservedWeapons: z.array(id).min(1).max(2),
  target: z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("combatant"), combatantId: id }),
    z.strictObject({ type: z.literal("object"), objectId: id, sectionId: id }),
  ]),
});
const heldAction = z.discriminatedUnion("kind", [
  object, skill, reservedAttack, z.strictObject({ kind: z.literal("get-up"), target: z.strictObject({ type: z.literal("self") }) }),
]);
const useSkill = z.discriminatedUnion("source", [
  z.strictObject({ source: z.literal("stabilize"), turnId: id, targetId: id }),
  z.strictObject({ source: z.literal("quick"), turnId: id }),
  z.strictObject({ source: z.literal("task"), turnId: id, taskId: id }),
  z.strictObject({ source: z.literal("held"), turnId: id, heldId: id }),
]);
const side = z.strictObject({
  actorId: id, skillId: id, isAction: z.boolean(), specialization: text.optional(), mode, luck: z.int().nonnegative(),
  modifiers: z.array(z.strictObject({ source: text, value: z.int() })),
  hand: z.enum(["left", "right", "both"]).optional(),
  complementaryId: id.optional(),
  extraTime: z.strictObject({ normalSeconds: z.number().positive(), actualSeconds: z.number().positive() }).optional(),
});
export const declaration = z.strictObject({
  task: text, actor: side, useSkill: useSkill.optional(),
  opposition: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("difficulty"), dv: z.int() }),
    z.strictObject({ kind: z.literal("opposed"), defender: side }),
  ]),
  improvedOdds: text.optional(), overrideReason: text.optional(),
});

export const attackTargetSchema = reservedAttack.shape.target;
export const attackChoiceSchema = z.strictObject({
  weaponId: id, profileId: id, target: attackTargetSchema,
  luck: z.int().nonnegative(),
  defense: z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("range") }),
    z.strictObject({ type: z.literal("evasion"), luck: z.int().nonnegative() }),
  ]),
});
export type AttackChoice = AttackDeclarationRecord["choice"];

export const handlingSchema = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("draw"), accessible: z.literal(true),
    grip: z.enum(["left", "right", "both"]) }),
  z.strictObject({ operation: z.enum(["select", "stow", "drop", "clear-malfunction"]) }),
  z.strictObject({ operation: z.literal("reload"), ammunitionId: id }),
]);

// Strict inputs prevent smuggling a new declaration or LUCK into the dice step.
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("prepare"), ...EncounterSettingsSchema.pick({ ruleMode: true, diceMode: true }).shape,
    reactions: z.array(z.strictObject({ actorId: id, points: z.int().nonnegative() })),
  }),
  z.strictObject({ type: z.literal("initiative"), actorId: id, mode, face: d10.optional() }),
  z.strictObject({ type: z.literal("start") }),
  z.strictObject({
    type: z.literal("end-turn"), ...turn,
    rulings: z.array(z.strictObject({ taskId: id, decision: z.enum(["retain", "cancel"]) })).optional(),
  }),
  z.strictObject({ type: z.literal("consequence"), ...turn, declarationId: id, step: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("mortality") }),
    z.strictObject({ kind: z.literal("apply-injury"), side: z.enum(["left", "right"]).optional() }),
    z.strictObject({ kind: z.literal("injury-roll"), mode, dice: z.array(z.int().min(1).max(6)).length(2).optional() }),
  ]) }),
  z.strictObject({ type: z.literal("death-save"), ...turn, mode, face: d10.optional() }),
  z.strictObject({ type: z.literal("move"), ...turn, destination: GridPositionSchema, budget: z.enum(["standard", "run"]) }),
  z.strictObject({ type: z.literal("strike"), ...turn, declarationId: id, attack: shotDiceSchema, evasion: shotDiceSchema }),
  z.strictObject({ type: z.literal("fire-cover"), ...turn, declarationId: id, attack: shotDiceSchema }),
  z.strictObject({ type: z.literal("fire"), ...turn, declarationId: id, attack: shotDiceSchema, evasion: shotDiceSchema.optional() }),
  z.strictObject({ type: z.literal("damage"), ...turn, declarationId: id, dice: z.discriminatedUnion("mode", [
    z.strictObject({ mode: z.literal("manual"), values: z.array(z.int().min(1).max(6)).min(1).max(5) }),
    z.strictObject({ mode: z.literal("automatic") }),
  ]) }),
  z.strictObject({ type: z.literal("forgo-attack"), ...turn }),
  z.strictObject({ type: z.literal("declare-attack"), ...turn, choice: attackChoiceSchema }),
  z.strictObject({ type: z.literal("cancel-attack"), ...turn, declarationId: id }),
  z.strictObject({ type: z.literal("weapon"), ...turn, weaponId: id, handling: handlingSchema }),
  z.strictObject({ type: z.literal("run"), ...turn }),
  z.strictObject({ type: z.literal("get-up"), ...turn }),
  z.strictObject({ type: z.literal("object"), ...turn, action: object, outcome: text }),
  z.strictObject({ type: z.literal("begin-task"), ...turn, action: longAction, seconds: z.int().min(4) }),
  z.strictObject({ type: z.literal("continue-task"), ...turn, taskId: id, outcome: text.optional() }),
  z.strictObject({ type: z.literal("hold"), ...turn, action: heldAction, trigger: HeldActionTriggerSchema }),
  z.strictObject({ type: z.literal("trigger"), ...turn, heldId: id }),
  z.strictObject({ type: z.literal("forgo"), ...turn, heldId: id }),
  z.strictObject({ type: z.literal("execute-held"), ...turn, heldId: id, outcome: text.optional() }),
  z.strictObject({ type: z.literal("pause") }),
  z.strictObject({ type: z.literal("resume") }),
  z.strictObject({ type: z.literal("complete"), ...EncounterConclusionSchema.omit({ concludedAt: true }).shape }),
  z.strictObject({ type: z.literal("abandon") }),
  z.strictObject({ type: z.literal("declare"), check: declaration }),
  z.strictObject({ type: z.literal("cancel-check"), checkId: id }),
  z.strictObject({ type: z.literal("resolve"), checkId: id, actor: faces.optional(), defender: faces.optional() }),
]);

export type CombatCommand = z.infer<typeof commandSchema>;
export type RangedCommand = Extract<CombatCommand, { type: "strike" | "fire-cover" | "fire" | "damage" | "forgo-attack" }>;
export type MedicalCommand = Extract<CombatCommand, { type: "death-save" | "consequence" }>;
export type TurnCommand = Exclude<Extract<CombatCommand, { turnId: string }>, MedicalCommand | RangedCommand | { type: "end-turn" | "declare-attack" | "cancel-attack" }>;
export type SkillUse = z.infer<typeof useSkill>;
export type ActionPlan = z.infer<typeof heldAction>;
export type CheckDeclaration = z.infer<typeof declaration>;
export type CheckSide = z.infer<typeof side>;
export type LockedSide = PreparedSkillCheck & { input: CheckSide; name: string };
export interface LockedCheck {
  id: string;
  declaration: CheckDeclaration;
  actor: LockedSide;
  defender?: LockedSide;
  authorization: SkillCheckAuthorization;
}
export interface CheckReport {
  check: LockedCheck;
  override: RuleOverrideRecord | null;
  actor: CheckResolutionRecord;
  defender?: CheckResolutionRecord;
}

export function committedTransactions(session: CombatSession) {
  return [...(session.archivedTransactions ?? []), ...session.history.transactions];
}

export interface CombatSession {
  // Immutable prefix from recovery. Only the latest snapshot is needed to resume.
  archivedTransactions?: EncounterTransaction[];
  history: EncounterHistoryState;
  snapshots: EncounterSnapshot[];
  pending: LockedCheck | null;
  pendingAttack?: {
    revision: number;
    record: AttackDeclarationRecord;
    assessment: ReturnType<typeof import("./targeting").validateAttack>;
  };
  reports: CheckReport[];
}
export interface CommandContext extends FactoryContext {
  transactionId: string;
  footSquares: number;
  engine: DiceEngine;
  index: CatalogIndex;
  catalog: import("../geometry").SpatialCatalog;
  encounter: Encounter;
  revision: number;
  firstWeaponChange: boolean;
  emit: <K extends CombatEventType>(
    type: K, payload: CombatEventPayloadMap[K], pages: number[], actorId?: string, origin?: CombatEventOrigin,
  ) => void;
}

export function core(pages: number[]): RuleReference[] {
  return pages.length ? [{ book: "Cyberpunk RED Core Rulebook", pages }] : [];
}

export function requireValid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function participant(encounter: Encounter, id: string) {
  const actor = encounter.combatants.find(c => c.id === id);
  requireValid(actor?.participation === "deployed" && actor.position, "Choose a deployed combatant.");
  return actor;
}

export function validateMode(encounter: Encounter, source: CheckSide["mode"]) {
  const mode = encounter.settings.diceMode;
  requireValid(mode === "mixed" || mode === source, "Use the encounter's dice mode.");
}
