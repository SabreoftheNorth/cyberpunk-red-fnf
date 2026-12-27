
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  createCatalogIndex,
  validateBattlefield,
} from "../../../src/domain/validation";

function setup() {
  const { encounter } = createWarehouseFixture();

  const battlefield = encounter.battlefield;

  const catalog =
    createCatalogIndex(WAREHOUSE_CONTENT);

  const factions = new Set(
    encounter.factions.factions.map(
      (faction) => faction.id,
    ),
  );

  const object = battlefield.objectLayer.objects[0]!;

  return {
    battlefield,
    object,

    section: object.sections[0]!,
    cover: object.sections[0]!.cover!,

    validate: () =>
      validateBattlefield(
        battlefield,
        catalog,
        factions,
      ),
  };
}

describe("Battlefield validation", () => {
  it("accepts the complete Warehouse map", () => {
    const { validate } = setup();

    expect(validate().valid).toBe(true);
  });

  it("rejects invalid grid dimensions", () => {
    const { battlefield, validate } = setup();

    battlefield.grid.dimensions.columns = 0;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "BATTLEFIELD_INVALID_DIMENSIONS",
      }),
    );
  });

  it("rejects invalid cell size", () => {
    const { battlefield, validate } = setup();

    battlefield.grid.cellSize = 0;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "BATTLEFIELD_INVALID_CELL_SIZE",
      }),
    );
  });

  it("rejects unknown default terrain", () => {
    const { battlefield, validate } = setup();

    battlefield.terrain.defaultTerrainDefinitionId =
      "missing-terrain";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "TERRAIN_UNKNOWN_DEFAULT_DEFINITION",
      }),
    );
  });

  it("rejects duplicate terrain coordinates", () => {
    const { battlefield, validate } = setup();

    battlefield.terrain.tiles.push(
      structuredClone(
        battlefield.terrain.tiles[0]!,
      ),
    );

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "TERRAIN_DUPLICATE_POSITION",
      }),
    );
  });

  it("rejects out-of-bounds terrain", () => {
    const { battlefield, validate } = setup();

    battlefield.terrain.tiles[0]!.position.x = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "BATTLEFIELD_POSITION_OUT_OF_BOUNDS",
      }),
    );
  });

  it("rejects unknown object definitions", () => {
    const { object, validate } = setup();

    object.definitionId = "missing-object";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "OBJECT_UNKNOWN_DEFINITION",
      }),
    );
  });

  it("rejects objects without sections", () => {
    const { object, validate } = setup();

    object.sections = [];

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "OBJECT_MISSING_SECTIONS",
      }),
    );
  });

  it("rejects duplicate object IDs", () => {
    const { battlefield, object, validate } = setup();

    battlefield.objectLayer.objects[1]!.id =
      object.id;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "BATTLEFIELD_DUPLICATE_ID",
      }),
    );
  });

  it("rejects negative cover HP", () => {
    const { cover, validate } = setup();

    cover.hitPoints.current = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COVER_INVALID_HP",
      }),
    );
  });

  it("allows destroyed cover at zero HP", () => {
    const { cover, validate } = setup();

    cover.hitPoints.current = 0;

    expect(validate().valid).toBe(true);
  });

  it("rejects unknown cover definitions", () => {
    const { cover, validate } = setup();

    cover.definitionId = "missing-cover";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COVER_UNKNOWN_DEFINITION",
      }),
    );
  });

  it("accepts an orthogonally adjacent edge", () => {
    const { section, validate } = setup();

    section.placement = {
      type: "edge",

      edge: {
        from: { x: 4, y: 4 },
        to: { x: 5, y: 4 },
      },
    };

    expect(validate().valid).toBe(true);
  });

  it("rejects nonadjacent edge placements", () => {
    const { section, validate } = setup();

    section.placement = {
      type: "edge",

      edge: {
        from: { x: 4, y: 4 },
        to: { x: 8, y: 4 },
      },
    };

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "OBJECT_INVALID_EDGE",
      }),
    );
  });

  it("does not mutate battlefield state", () => {
    const { battlefield, validate } = setup();

    const before = structuredClone(battlefield);

    validate();

    expect(battlefield).toEqual(before);
  });
});
