import { z } from "zod";
import type { DiceEngine } from "../dice";
import type { FactoryContext } from "../factories";
import type {
  CheckResolutionRecord, CombatEventOrigin, CombatEventPayloadMap, CombatEventType,
  Encounter, EncounterHistoryState, EncounterSnapshot, RuleReference,
} from "../models";
import type { PreparedSkillCheck, RuleOverrideRecord, SkillCheckAuthorization } from "../rules";
import { EncounterConclusionSchema, EncounterSettingsSchema, EntityIdSchema, type CatalogIndex } from "../validation";

const mode = z.enum(["manual", "automatic"]);
const d10 = z.int().min(1).max(10);
const faces = z.strictObject({ initialRoll: d10, additionalRoll: d10.optional() });
const id = EntityIdSchema;
const text = z.string().trim().min(1);
const side = z.strictObject({
  actorId: id, skillId: id, isAction: z.boolean(), specialization: text.optional(), mode, luck: z.int().nonnegative(),
  modifiers: z.array(z.strictObject({ source: text, value: z.int() })),
  complementaryId: id.optional(),
  extraTime: z.strictObject({ normalSeconds: z.number().positive(), actualSeconds: z.number().positive() }).optional(),
});
const declaration = z.strictObject({
  task: text, actor: side,
  opposition: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("difficulty"), dv: z.int() }),
    z.strictObject({ kind: z.literal("opposed"), defender: side }),
  ]),
  improvedOdds: text.optional(), overrideReason: text.optional(),
});

// Strict inputs prevent smuggling a new declaration or LUCK into the dice step.
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("prepare"), ...EncounterSettingsSchema.pick({ ruleMode: true, diceMode: true }).shape,
    reactions: z.array(z.strictObject({ actorId: id, points: z.int().nonnegative() })),
  }),
  z.strictObject({ type: z.literal("initiative"), actorId: id, mode, face: d10.optional() }),
  z.strictObject({ type: z.literal("start") }),
  z.strictObject({ type: z.literal("end-turn"), actorId: id, turnId: id }),
  z.strictObject({ type: z.literal("pause") }),
  z.strictObject({ type: z.literal("resume") }),
  z.strictObject({ type: z.literal("complete"), ...EncounterConclusionSchema.omit({ concludedAt: true }).shape }),
  z.strictObject({ type: z.literal("abandon") }),
  z.strictObject({ type: z.literal("declare"), check: declaration }),
  z.strictObject({ type: z.literal("cancel-check"), checkId: id }),
  z.strictObject({ type: z.literal("resolve"), checkId: id, actor: faces.optional(), defender: faces.optional() }),
]);

export type CombatCommand = z.infer<typeof commandSchema>;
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

export interface CombatSession {
  history: EncounterHistoryState;
  snapshots: EncounterSnapshot[];
  pending: LockedCheck | null;
  reports: CheckReport[];
}
export interface CommandContext extends FactoryContext {
  engine: DiceEngine;
  index: CatalogIndex;
  encounter: Encounter;
  revision: number;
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
