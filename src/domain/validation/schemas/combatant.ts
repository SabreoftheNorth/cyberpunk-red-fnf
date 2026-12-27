
import { z } from "zod";

import type {
  CombatantIdentity,
  CombatantData,
  CombatantTemplate,
  CombatantInstance,
} from "../../models";

import {
  EntityIdSchema,
  NonemptyStringSchema,
  NonnegativeIntegerSchema,
  GridPositionSchema,
  ContentSourceSchema,
  EntityMetadataSchema,
} from "./common";

import {
  StatStateSchema,
  SkillBlockSchema,
  SkillModifierSchema,
  CheckModifierSchema,
  RoleStateSchema,
  LuckStateSchema,
  HumanityStateSchema,
} from "./character-attributes";

import {
  HealthStateSchema,
  CriticalInjuryInstanceSchema,
  StatusEffectInstanceSchema,
} from "./character-health";

import {
  InventorySchema,
  EquipmentLoadoutSchema,
  CyberwareStateSchema,
} from "./equipment";

// ==================================================
// CHARACTER IDENTITY
// ==================================================

export const CombatantIdentitySchema =
  z.strictObject({
    name: NonemptyStringSchema,

    handle: z.string().optional(),

    description: z.string().optional(),

    age: NonnegativeIntegerSchema.optional(),

    gender: z.string().optional(),

    origin: z.string().optional(),

    portraitAssetId:
      EntityIdSchema.optional(),

    tokenAssetId:
      EntityIdSchema.optional(),

    notes: z.string().optional(),
  }) satisfies z.ZodType<CombatantIdentity>;

// ==================================================
// SHARED CHARACTER DATA
// ==================================================

export const CombatantDataSchema =
  z.strictObject({
    identity: CombatantIdentitySchema,

    creationMode: z.enum([
      "quick",
      "advanced",
    ]),

    classification: z.enum([
      "player-character",
      "non-player-character",
    ]),

    stats: StatStateSchema,

    skills: SkillBlockSchema,

    skillModifiers:
      z.array(SkillModifierSchema),

    checkModifiers:
      z.array(CheckModifierSchema),

    roles: RoleStateSchema,

    luck: LuckStateSchema,

    humanity:
      HumanityStateSchema.nullable(),

    health: HealthStateSchema,

    injuries:
      z.array(CriticalInjuryInstanceSchema),

    inventory: InventorySchema,

    loadout: EquipmentLoadoutSchema,

    cyberware: CyberwareStateSchema,
  }) satisfies z.ZodType<CombatantData>;

// ==================================================
// REUSABLE CHARACTER TEMPLATE
// ==================================================

export const CombatantTemplateSchema =
  CombatantDataSchema.extend({
    id: EntityIdSchema,

    defaultFactionId:
      EntityIdSchema.nullable(),

    source: ContentSourceSchema,

    metadata: EntityMetadataSchema,

    tags: z.array(z.string()),
  }) satisfies z.ZodType<CombatantTemplate>;

// ==================================================
// ENCOUNTER COMBATANT INSTANCE
// ==================================================

export const CombatantInstanceSchema =
  CombatantDataSchema.extend({
    id: EntityIdSchema,

    templateId:
      EntityIdSchema.nullable(),

    encounterId: EntityIdSchema,

    factionId:
      EntityIdSchema.nullable(),

    position:
      GridPositionSchema.nullable(),

    posture: z.enum([
      "standing",
      "prone",
    ]),

    participation: z.enum([
      "reserve",
      "deployed",
      "removed",
    ]),

    controlMode: z.enum([
      "manual",
      "automated",
    ]),

    statusEffects:
      z.array(StatusEffectInstanceSchema),

    joinedAtRound:
      NonnegativeIntegerSchema,

    notes: z.string().optional(),
  }) satisfies z.ZodType<CombatantInstance>;
