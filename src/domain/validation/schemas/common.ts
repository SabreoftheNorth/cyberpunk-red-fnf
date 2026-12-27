
import { z } from "zod";

import type {
  GridPosition,
  RuleReference,
  ContentSource,
  EntityMetadata,
  DiceExpression,
} from "../../models";

// Shared identifiers.

export const EntityIdSchema = z
  .string()
  .min(1)
  .refine(
    (value) => value.trim().length > 0,
    "Entity ID cannot be blank.",
  );

// Numeric primitives.

export const FiniteNumberSchema = z.number();

export const IntegerSchema = z.number().int();

export const NonnegativeIntegerSchema =
  IntegerSchema.nonnegative();

export const PositiveIntegerSchema =
  IntegerSchema.positive();

// Shared text fields.

export const NonemptyStringSchema = z
  .string()
  .min(1)
  .refine(
    (value) => value.trim().length > 0,
    "Text cannot be blank.",
  );

export const TimestampSchema =
  z.iso.datetime({ offset: true });

// Spatial coordinates.

export const GridPositionSchema =
  z.strictObject({
    x: IntegerSchema,
    y: IntegerSchema,
  }) satisfies z.ZodType<GridPosition>;

// Rule references.

export const RuleReferenceSchema =
  z.strictObject({
    book: NonemptyStringSchema,

    pages: z.array(PositiveIntegerSchema),

    section: z.string().optional(),
  }) satisfies z.ZodType<RuleReference>;

// Content provenance.

export const ContentSourceSchema =
  z.strictObject({
    origin: z.enum([
      "official",
      "homebrew",
      "custom",
    ]),

    packId: EntityIdSchema,

    reference: RuleReferenceSchema.optional(),
  }) satisfies z.ZodType<ContentSource>;

// Entity metadata.

export const EntityMetadataSchema =
  z.strictObject({
    createdAt: TimestampSchema,

    updatedAt: TimestampSchema,

    schemaVersion: PositiveIntegerSchema,
  }) satisfies z.ZodType<EntityMetadata>;

// Application rule modes.

export const RuleModeSchema = z.enum([
  "strict",
  "assisted",
  "sandbox",
]);

// Dice expressions.

export const DiceExpressionSchema =
  z.strictObject({
    count: PositiveIntegerSchema,

    sides: PositiveIntegerSchema,

    modifier: IntegerSchema.optional(),
  }) satisfies z.ZodType<DiceExpression>;
