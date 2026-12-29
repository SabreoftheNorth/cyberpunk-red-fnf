
import { z } from "zod";

import type {
  EquipmentCondition,
  EquipmentInstance,
  StackableEquipmentInstance,
  WeaponQuality,
  LoadedAmmunition,
  WeaponInstance,
  HitLocation,
  ArmorInstance,
  ShieldInstance,
  AmmunitionStack,
  AttachmentInstance,
  CyberwareInstance,
  CyberwareState,
  Inventory,
  HandAssignment,
  EquipmentLoadout,
} from "../../models";

import {
  EntityIdSchema, GridPositionSchema,
  FiniteNumberSchema,
  NonnegativeIntegerSchema,
} from "./common";

// ==================================================
// SHARED EQUIPMENT
// ==================================================

export const EquipmentConditionSchema =
  z.enum([
    "functional",
    "damaged",
    "destroyed",
  ]) satisfies z.ZodType<EquipmentCondition>;

export const EquipmentInstanceSchema =
  z.strictObject({
    id: EntityIdSchema,

    definitionId: EntityIdSchema,

    customName: z.string().optional(),

    condition: EquipmentConditionSchema,

    notes: z.string().optional(),
  }) satisfies z.ZodType<EquipmentInstance>;

export const StackableEquipmentInstanceSchema =
  EquipmentInstanceSchema.extend({
    quantity: NonnegativeIntegerSchema,
  }) satisfies z.ZodType<StackableEquipmentInstance>;

// ==================================================
// WEAPONS
// ==================================================

export const WeaponQualitySchema =
  z.enum([
    "poor",
    "standard",
    "excellent",
  ]) satisfies z.ZodType<WeaponQuality>;

export const LoadedAmmunitionSchema =
  z.strictObject({
    ammunitionDefinitionId: EntityIdSchema,

    quantity: NonnegativeIntegerSchema,
  }) satisfies z.ZodType<LoadedAmmunition>;

export const WeaponInstanceSchema =
  EquipmentInstanceSchema.extend({
    quality: WeaponQualitySchema,
    droppedAt: GridPositionSchema.optional(),

    loadedAmmo: z.array(
      LoadedAmmunitionSchema,
    ),

    malfunctioned: z.boolean(),

    attachmentInstanceIds: z.array(
      EntityIdSchema,
    ),

    magazineCapacityOverride:
      NonnegativeIntegerSchema.optional(),
  }) satisfies z.ZodType<WeaponInstance>;

// ==================================================
// ARMOR AND SHIELDS
// ==================================================

export const HitLocationSchema =
  z.enum([
    "head",
    "body",
  ]) satisfies z.ZodType<HitLocation>;

export const ArmorInstanceSchema =
  EquipmentInstanceSchema.extend({
    location: HitLocationSchema,

    maximumSP: NonnegativeIntegerSchema,

    currentSP: NonnegativeIntegerSchema,

    equipped: z.boolean(),
  }) satisfies z.ZodType<ArmorInstance>;

export const ShieldInstanceSchema =
  EquipmentInstanceSchema.extend({
    maximumHP: NonnegativeIntegerSchema,

    currentHP: NonnegativeIntegerSchema,

    equipped: z.boolean(),
  }) satisfies z.ZodType<ShieldInstance>;

// ==================================================
// AMMUNITION AND ATTACHMENTS
// ==================================================

export const AmmunitionStackSchema =
  StackableEquipmentInstanceSchema satisfies z.ZodType<AmmunitionStack>;

export const AttachmentInstanceSchema =
  EquipmentInstanceSchema.extend({
    enabled: z.boolean(),
  }) satisfies z.ZodType<AttachmentInstance>;

// ==================================================
// CYBERWARE
// ==================================================

export const CyberwareInstanceSchema =
  EquipmentInstanceSchema.extend({
    installed: z.boolean(),

    enabled: z.boolean(),

    parentCyberwareInstanceId:
      EntityIdSchema.optional(),

    remainingUses:
      NonnegativeIntegerSchema.optional(),

    cooldownUntilElapsedSeconds:
      FiniteNumberSchema
        .nonnegative()
        .optional(),
  }) satisfies z.ZodType<CyberwareInstance>;

export const CyberwareStateSchema =
  z.strictObject({
    installedCyberware: z.array(
      CyberwareInstanceSchema,
    ),
  }) satisfies z.ZodType<CyberwareState>;

// ==================================================
// INVENTORY
// ==================================================

export const InventorySchema =
  z.strictObject({
    weapons: z.array(
      WeaponInstanceSchema,
    ),

    armor: z.array(
      ArmorInstanceSchema,
    ),

    shields: z.array(
      ShieldInstanceSchema,
    ),

    ammunition: z.array(
      AmmunitionStackSchema,
    ),

    attachments: z.array(
      AttachmentInstanceSchema,
    ),

    generalItems: z.array(
      StackableEquipmentInstanceSchema,
    ),
  }) satisfies z.ZodType<Inventory>;

// ==================================================
// EQUIPMENT LOADOUT
// ==================================================

export const HandAssignmentSchema =
  z.strictObject({
    hand: z.enum([
      "left",
      "right",
    ]),

    equipmentInstanceId: EntityIdSchema,
  }) satisfies z.ZodType<HandAssignment>;

export const EquipmentLoadoutSchema =
  z.strictObject({
    hands: z.array(
      HandAssignmentSchema,
    ),

    activeWeaponId:
      EntityIdSchema.nullable(),
  }) satisfies z.ZodType<EquipmentLoadout>;
