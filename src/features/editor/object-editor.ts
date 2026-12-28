
import type {
  Encounter,
  GridPosition,
  BattlefieldObject,
  BattlefieldObjectDefinition,
  CoverDefinition,
} from "../../domain/models";

import {
  createBattlefieldObject,
} from "../../domain/factories";

import {
  isEditableCell,
} from "./terrain-editor";

export interface ObjectEditorCatalog {
  battlefieldObjects:
    readonly BattlefieldObjectDefinition[];

  cover: readonly CoverDefinition[];
}

function samePosition(
  first: GridPosition,
  second: GridPosition,
): boolean {
  return (
    first.x === second.x &&
    first.y === second.y
  );
}

export function getObjectsAtCell(
  encounter: Encounter,
  position: GridPosition,
): BattlefieldObject[] {
  return encounter.battlefield.objectLayer.objects.filter(
    (object) =>
      object.sections.some(
        (section) =>
          section.placement.type === "cell" &&
          samePosition(
            section.placement.position,
            position,
          ),
      ),
  );
}

function replaceObjects(
  encounter: Encounter,
  objects: BattlefieldObject[],
): Encounter {
  return {
    ...encounter,

    battlefield: {
      ...encounter.battlefield,

      objectLayer: {
        ...encounter.battlefield.objectLayer,
        objects,
      },
    },
  };
}

export function placeObjectAtCell(
  encounter: Encounter,
  position: GridPosition,
  definitionId: string,
  catalog: ObjectEditorCatalog,
): Encounter {
  if (!isEditableCell(encounter, position)) {
    throw new RangeError(
      "Object position is outside the battlefield.",
    );
  }

  const definition = catalog.battlefieldObjects.find(
    (item) => item.id === definitionId,
  );

  if (!definition) {
    throw new Error(
      `Unknown battlefield object: ${definitionId}`,
    );
  }

  if (
    definition.footprint.width !== 1 ||
    definition.footprint.height !== 1
  ) {
    throw new Error(
      "This editor currently supports single-cell objects only.",
    );
  }

  // Existing objects are never silently replaced.

  if (
    getObjectsAtCell(encounter, position).length > 0
  ) {
    return encounter;
  }

  // Do not place objects over deployed tokens.

  const occupied = encounter.combatants.some(
    (combatant) =>
      combatant.participation === "deployed" &&
      combatant.position !== null &&
      samePosition(
        combatant.position,
        position,
      ),
  );

  if (occupied) {
    return encounter;
  }

  const coverDefinition =
    definition.defaultCoverDefinitionId
      ? catalog.cover.find(
          (item) =>
            item.id ===
            definition.defaultCoverDefinitionId,
        )
      : undefined;

  if (
    definition.defaultCoverDefinitionId &&
    !coverDefinition
  ) {
    throw new Error(
      "Required cover definition is missing.",
    );
  }

  const object = createBattlefieldObject({
    definition,

    anchor: position,

    placements: [
      {
        type: "cell",
        position,
      },
    ],

    ...(coverDefinition
      ? { coverDefinition }
      : {}),
  });

  return replaceObjects(
    encounter,
    [
      ...encounter.battlefield.objectLayer.objects,
      object,
    ],
  );
}

export function removeObjectById(
  encounter: Encounter,
  objectId: string,
): Encounter {
  const current =
    encounter.battlefield.objectLayer.objects;

  const objects = current.filter(
    (object) => object.id !== objectId,
  );

  if (objects.length === current.length) {
    return encounter;
  }

  return replaceObjects(encounter, objects);
}

export function removeObjectAtCell(
  encounter: Encounter,
  position: GridPosition,
): Encounter {
  if (!isEditableCell(encounter, position)) {
    throw new RangeError(
      "Object position is outside the battlefield.",
    );
  }

  const objects =
    getObjectsAtCell(encounter, position);

  if (objects.length === 0) {
    return encounter;
  }

  // Remove only the most recently placed object.

  const object = objects[objects.length - 1];

  return removeObjectById(
    encounter,
    object.id,
  );
}
