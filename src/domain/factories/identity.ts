
import type {
  EntityId,
  EntityMetadata,
} from "../models/common";

export const DOMAIN_SCHEMA_VERSION = 1;

export interface FactoryContext {
  generateId: () => EntityId;
  now: () => string;
}

export const DEFAULT_FACTORY_CONTEXT: FactoryContext = {
  generateId: () => crypto.randomUUID(),
  now: () => new Date().toISOString(),
};

export function createEntityId(
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): EntityId {
  return context.generateId();
}

export function createMetadata(
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): EntityMetadata {
  const timestamp = context.now();

  return {
    createdAt: timestamp,
    updatedAt: timestamp,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  };
}
