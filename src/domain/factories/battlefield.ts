
import type {
  BattlefieldInstance,
  BattlefieldEnvironmentState,
  EncounterId,
  GridDimensions,
  TerrainDefinitionId,
} from "../models";

import {
  DEFAULT_GRID_CONFIGURATION,
} from "../models/grid";

import {
  createEntityId,
  DEFAULT_FACTORY_CONTEXT,
} from "./identity";

import type {
  FactoryContext,
} from "./identity";

export interface CreateBattlefieldInput {
  encounterId: EncounterId;

  name: string;

  dimensions?: GridDimensions;

  defaultTerrainDefinitionId: TerrainDefinitionId;

  environment?: BattlefieldEnvironmentState;
}

export function createBattlefield(
  input: CreateBattlefieldInput,
  context: FactoryContext = DEFAULT_FACTORY_CONTEXT,
): BattlefieldInstance {
  const dimensions = {
    ...(input.dimensions ??
      DEFAULT_GRID_CONFIGURATION.dimensions),
  };

  if (
    !Number.isInteger(dimensions.columns) ||
    !Number.isInteger(dimensions.rows) ||
    dimensions.columns <= 0 ||
    dimensions.rows <= 0
  ) {
    throw new RangeError(
      "Battlefield dimensions must be positive integers.",
    );
  }

  return {
    id: createEntityId(context),

    templateId: null,
    encounterId: input.encounterId,

    name: input.name,

    grid: {
      dimensions,

      cellSize:
        DEFAULT_GRID_CONFIGURATION.cellSize,

      movementMode:
        DEFAULT_GRID_CONFIGURATION.movementMode,
    },

    terrain: {
      defaultTerrainDefinitionId:
        input.defaultTerrainDefinitionId,

      tiles: [],
    },

    objectLayer: {
      objects: [],
    },

    deployment: {
      zones: [],
      spawnPoints: [],
    },

    backgrounds: [],

    environment: structuredClone(
      input.environment ?? {
        type: "indoor",
        lighting: "normal",
      },
    ),
  };
}
