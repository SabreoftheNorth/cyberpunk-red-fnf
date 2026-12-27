
import type {
  BaseEntity,
  FactionId,
} from "./common";

export type FactionDisposition =
  | "friendly"
  | "neutral"
  | "hostile";

export interface Faction extends BaseEntity {
  id: FactionId;

  color: string;

  notes?: string;
}

export interface FactionRelationship {
  fromFactionId: FactionId;
  toFactionId: FactionId;

  disposition: FactionDisposition;
}

export interface FactionState {
  factions: Faction[];
  relationships: FactionRelationship[];
}
