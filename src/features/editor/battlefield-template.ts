import type {
  BattlefieldData,
  BattlefieldTemplate,
  BattlefieldInstance,
  Encounter,
} from "../../domain/models";

import {
  createEncounter,
} from "../../domain/factories";

import {
  createEntityId,
  createMetadata,
  DEFAULT_FACTORY_CONTEXT,
} from "../../domain/factories/identity";

import type {
  FactoryContext,
} from "../../domain/factories/identity";

import {
  validateNewBattlefield,
} from "./battlefield-editor";

// ==================================================
// Template creation options
// ==================================================

export interface CreateBattlefieldTemplateOptions {
  name?: string;
  tags?: readonly string[];
}

export interface InstantiateBattlefieldTemplateOptions {
  encounterName?: string;
}

// ==================================================
// Battlefield layout validation
// ==================================================

function validateLayout(
  battlefield: BattlefieldData,
  name: string,
): void {
  const errors = validateNewBattlefield({
    name,
    columns: battlefield.grid.dimensions.columns,
    rows: battlefield.grid.dimensions.rows,
  });

  if (errors.length > 0) {
    throw new RangeError(errors.join(" "));
  }
}

// ==================================================
// Extract reusable battlefield data
// ==================================================

function extractBattlefieldData(
  battlefield: BattlefieldData,
  name: string,
  context: FactoryContext,
): BattlefieldData {
  return {
    name,

    ...(battlefield.description !== undefined
      ? {
          description: battlefield.description,
        }
      : {}),

    grid: structuredClone(battlefield.grid),

    terrain: structuredClone(
      battlefield.terrain,
    ),

    objectLayer: {
      objects: battlefield.objectLayer.objects.map(
        (sourceObject) => {
          const object = structuredClone(
            sourceObject,
          );

          return {
            ...object,

            id: createEntityId(context),

            sections: object.sections.map(
              (section) => ({
                ...section,

                id: createEntityId(context),

                cover: section.cover
                  ? {
                      ...section.cover,

                      id: createEntityId(context),

                      hitPoints: {
                        maximum:
                          section.cover.hitPoints
                            .maximum,

                        current:
                          section.cover.hitPoints
                            .maximum,
                      },
                    }
                  : null,
              }),
            ),

            // Do not retain transient object state
            // from a previous encounter.

            state: {},
          };
        },
      ),
    },

    // Deployment zones may reference encounter
    // factions. Until reusable faction mappings
    // are implemented, start with an empty layer.

    deployment: {
      zones: [],
      spawnPoints: [],
    },

    backgrounds: battlefield.backgrounds.map(
      (background) => ({
        ...structuredClone(background),

        id: createEntityId(context),
      }),
    ),

    environment: structuredClone(
      battlefield.environment,
    ),

    ...(battlefield.notes !== undefined
      ? {
          notes: battlefield.notes,
        }
      : {}),
  };
}

// ==================================================
// Create a reusable battlefield template
// ==================================================

export function createBattlefieldTemplate(
  encounter: Encounter,

  options: CreateBattlefieldTemplateOptions = {},

  context: FactoryContext =
    DEFAULT_FACTORY_CONTEXT,
): BattlefieldTemplate {
  const name = (
    options.name ?? encounter.battlefield.name
  ).trim();

  validateLayout(
    encounter.battlefield,
    name,
  );

  const data = extractBattlefieldData(
    encounter.battlefield,
    name,
    context,
  );

  return {
    ...data,

    id: createEntityId(context),

    source: {
      origin: "custom",
      packId: "user-battlefields",
    },

    metadata: createMetadata(context),

    tags: [
      ...new Set(
        (options.tags ?? [])
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      ),
    ],
  };
}

// ==================================================
// Create a new encounter from a template
// ==================================================

export function instantiateBattlefieldTemplate(
  template: BattlefieldTemplate,

  options: InstantiateBattlefieldTemplateOptions = {},

  context: FactoryContext =
    DEFAULT_FACTORY_CONTEXT,
): Encounter {
  const battlefieldName = template.name.trim();

  validateLayout(
    template,
    battlefieldName,
  );

  const encounterName = (
    options.encounterName ?? battlefieldName
  ).trim();

  validateLayout(
    template,
    encounterName,
  );

  const encounter = createEncounter(
    {
      name: encounterName,

      battlefieldName,

      dimensions: template.grid.dimensions,

      defaultTerrainDefinitionId:
        template.terrain
          .defaultTerrainDefinitionId,
    },

    context,
  );

  const data = extractBattlefieldData(
    template,
    battlefieldName,
    context,
  );

  const battlefield: BattlefieldInstance = {
    ...data,

    id: encounter.battlefield.id,

    templateId: template.id,

    encounterId: encounter.id,
  };

  return {
    ...encounter,

    battlefield,
  };
}
