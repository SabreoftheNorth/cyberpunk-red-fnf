
// Unique identifiers

export type EntityId = string;

export type CombatantId = EntityId;
export type CombatantTemplateId = EntityId;
export type EquipmentId = EntityId;
export type EncounterId = EntityId;
export type BattlefieldId = EntityId;
export type FactionId = EntityId;

// Content provenance

export type ContentOrigin =
  | "official"
  | "homebrew"
  | "custom";

export interface RuleReference {
  book: string;
  pages: number[];
  section?: string;
}

export interface ContentSource {
  origin: ContentOrigin;
  packId: string;
  reference?: RuleReference;
}

// Rule enforcement preferences

export type RuleMode =
  | "strict"
  | "assisted"
  | "sandbox";

// Dice expressions

export interface DiceExpression {
  count: number;
  sides: number;
  modifier?: number;
}

// Battlefield coordinates

export interface GridPosition {
  x: number;
  y: number;
}

// Common entity structure

export interface BaseEntity {
  id: EntityId;
  name: string;
  description?: string;
}

// Persistent entity metadata

export interface EntityMetadata {
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}
