
import type {
  BattlefieldObject,
  BattlefieldObjectDefinition,
  BattlefieldObjectRotation,
  BattlefieldObjectPlacement,
  BattlefieldObjectSection,
  CoverDefinition,
  CoverSectionState,
  GridPosition,
} from "../models";

import {
  createEntityId,
  DEFAULT_FACTORY_CONTEXT,
} from "./identity";

import type {
  FactoryContext,
} from "./identity";

export function createCoverSection(
  definition: CoverDefinition,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): CoverSectionState {
  if (
    !Number.isInteger(definition.maximumHP) ||
    definition.maximumHP < 0
  ) {
    throw new RangeError(
      "Cover HP must be a nonnegative integer.",
    );
  }

  return {
    id: createEntityId(context),

    definitionId: definition.id,

    hitPoints: {
      maximum: definition.maximumHP,
      current: definition.maximumHP,
    },
  };
}

export interface CreateBattlefieldObjectInput {
  definition: BattlefieldObjectDefinition;

  anchor: GridPosition;

  placements: BattlefieldObjectPlacement[];

  coverDefinition?: CoverDefinition;

  rotation?: BattlefieldObjectRotation;

  label?: string;
}

export function createBattlefieldObject(
  input: CreateBattlefieldObjectInput,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): BattlefieldObject {
  const {
    definition,
    coverDefinition,
  } = input;

  if (input.placements.length === 0) {
    throw new Error(
      "A battlefield object requires at least one section.",
    );
  }

  if (
    definition.defaultCoverDefinitionId !==
    coverDefinition?.id
  ) {
    throw new Error(
      "Battlefield object cover definition mismatch.",
    );
  }

  if (
    definition.destructible &&
    coverDefinition === undefined
  ) {
    throw new Error(
      "Destructible objects require a cover definition.",
    );
  }

  const sections: BattlefieldObjectSection[] =
    input.placements.map((placement) => ({
      id: createEntityId(context),

      placement: structuredClone(placement),

      cover: coverDefinition
        ? createCoverSection(
            coverDefinition,
            context,
          )
        : null,
    }));

  return {
    id: createEntityId(context),

    definitionId: definition.id,

    anchor: { ...input.anchor },

    rotation: input.rotation ?? 0,

    sections,

    state: {},

    ...(input.label !== undefined
      ? { label: input.label }
      : {}),
  };
}
