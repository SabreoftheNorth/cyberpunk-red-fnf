
import { z } from "zod";

import type {
  Faction,
  FactionRelationship,
  FactionState,
  EncounterStatus,
  EncounterSettings,
  EncounterNarrative,
  EncounterConclusion,
  Encounter,
} from "../../models";

import {
  EntityIdSchema,
  NonemptyStringSchema,
  PositiveIntegerSchema,
  EntityMetadataSchema,
  TimestampSchema,
  RuleModeSchema,
} from "./common";

import {
  CombatantInstanceSchema,
} from "./combatant";

import {
  BattlefieldInstanceSchema,
} from "./battlefield";

import {
  EncounterCombatStateSchema,
} from "./combat-state";

// ==================================================
// FACTIONS
// ==================================================

export const FactionSchema =
  z.strictObject({
    id: EntityIdSchema,

    name: NonemptyStringSchema,

    description: z.string().optional(),

    color: z.string(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<Faction>;

export const FactionRelationshipSchema =
  z.strictObject({
    fromFactionId: EntityIdSchema,

    toFactionId: EntityIdSchema,

    disposition: z.enum([
      "friendly",
      "neutral",
      "hostile",
    ]),
  }) satisfies z.ZodType<FactionRelationship>;

export const FactionStateSchema =
  z.strictObject({
    factions: z.array(FactionSchema),

    relationships:
      z.array(FactionRelationshipSchema),
  }) satisfies z.ZodType<FactionState>;

// ==================================================
// ENCOUNTER LIFECYCLE
// ==================================================

export const EncounterStatusSchema =
  z.enum([
    "preparation",
    "initiative",
    "active",
    "paused",
    "completed",
    "abandoned",
  ]) satisfies z.ZodType<EncounterStatus>;

// ==================================================
// ENCOUNTER SETTINGS
// ==================================================

export const EncounterSettingsSchema =
  z.strictObject({
    ruleMode: RuleModeSchema,

    diceMode: z.enum([
      "automatic",
      "manual",
      "mixed",
    ]),

    allowHomebrew: z.boolean(),
  }) satisfies z.ZodType<EncounterSettings>;

// ==================================================
// NARRATIVE INFORMATION
// ==================================================

export const EncounterNarrativeSchema =
  z.strictObject({
    campaignName: z.string().optional(),

    missionName: z.string().optional(),

    location: z.string().optional(),

    description: z.string().optional(),

    objectives: z.array(z.string()),

    notes: z.string().optional(),
  }) satisfies z.ZodType<EncounterNarrative>;

// ==================================================
// ENCOUNTER CONCLUSION
// ==================================================

export const EncounterConclusionSchema =
  z.strictObject({
    outcome: z.enum([
      "victory",
      "defeat",
      "retreat",
      "negotiated",
      "custom",
    ]),

    summary: z.string().optional(),

    concludedAt: TimestampSchema,
  }) satisfies z.ZodType<EncounterConclusion>;

// ==================================================
// COMPLETE ENCOUNTER
// ==================================================

export const EncounterSchema =
  z.strictObject({
    id: EntityIdSchema,

    schemaVersion: PositiveIntegerSchema,

    name: NonemptyStringSchema,

    status: EncounterStatusSchema,

    settings: EncounterSettingsSchema,

    narrative: EncounterNarrativeSchema,

    battlefield: BattlefieldInstanceSchema,

    combatants:
      z.array(CombatantInstanceSchema),

    factions: FactionStateSchema,

    combat: EncounterCombatStateSchema,

    conclusion:
      EncounterConclusionSchema.nullable(),

    metadata: EntityMetadataSchema,

    tags: z.array(z.string()),
  }) satisfies z.ZodType<Encounter>;
