
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
} from "../../../src/domain/fixtures";

import {
  GridConfigurationSchema,
  GridEdgeSchema,
  SpatialBlockingPropertiesSchema,
  BlockingOverrideSchema,
  TerrainHazardSchema,
  TerrainTileSchema,
  TerrainLayerSchema,
  CoverHitPointStateSchema,
  CoverSectionStateSchema,
  BattlefieldObjectPlacementSchema,
  BattlefieldObjectSchema,
  BattlefieldObjectStateSchema,
  DoorStateSchema,
  DeploymentZoneSchema,
  SpawnPointSchema,
  BattlefieldBackgroundSchema,
  BattlefieldEnvironmentStateSchema,
  BattlefieldTemplateSchema,
  BattlefieldInstanceSchema,
  validateBattlefield,
} from "../../../src/domain/validation";

function setup() {
  const { encounter } =
    createWarehouseFixture();

  return encounter.battlefield;
}

function createZone() {
  return {
    id: "test-zone",
    name: "Deployment Zone",
    type: "starting-position",
    cells: [{ x: 1, y: 1 }],
    allowedFactionIds: [],
    maximumCombatants: 4,
    color: "#0891b2",
    visible: true,
  };
}

function createSpawnPoint() {
  return {
    id: "test-spawn",
    name: "Spawn Point",
    position: { x: 1, y: 1 },
    allowedFactionIds: [],
    deploymentZoneId: "test-zone",
    enabled: true,
  };
}

function createBackground() {
  return {
    id: "test-background",
    assetId: "test-image",
    offsetX: 0,
    offsetY: 0,
    widthInCells: 15,
    heightInCells: 12,
    rotation: 0,
    opacity: 0.8,
    visible: true,
    locked: true,
  };
}

// ==================================================
// GRID — 7 TESTS
// ==================================================

describe("Grid runtime schemas", () => {
  it("accepts the Warehouse grid", () => {
    const { grid } = setup();

    expect(
      GridConfigurationSchema.parse(grid),
    ).toEqual(grid);
  });

  it("preserves the default two-meter scale", () => {
    expect(
      GridConfigurationSchema.parse(
        setup().grid,
      ).cellSize,
    ).toBe(2);
  });

  it("accepts custom positive cell sizes", () => {
    expect(
      GridConfigurationSchema.safeParse({
        ...setup().grid,
        cellSize: 1,
      }).success,
    ).toBe(true);
  });

  it.each([0, -1, 1.5])(
    "rejects invalid grid dimensions: %s",
    (columns) => {
      expect(
        GridConfigurationSchema.safeParse({
          ...setup().grid,
          dimensions: {
            columns,
            rows: 10,
          },
        }).success,
      ).toBe(false);
    },
  );

  it("rejects unsupported movement modes", () => {
    expect(
      GridConfigurationSchema.safeParse({
        ...setup().grid,
        movementMode: "hexagonal",
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// TERRAIN — 9 TESTS
// ==================================================

describe("Terrain runtime schemas", () => {
  it("accepts complete blocking properties", () => {
    const blocking = {
      blocksMovement: true,
      blocksVision: false,
      blocksAttacks: true,
    };

    expect(
      SpatialBlockingPropertiesSchema.parse(
        blocking,
      ),
    ).toEqual(blocking);
  });

  it("rejects incomplete blocking properties", () => {
    expect(
      SpatialBlockingPropertiesSchema.safeParse({
        blocksMovement: true,
      }).success,
    ).toBe(false);
  });

  it("accepts partial blocking overrides", () => {
    expect(
      BlockingOverrideSchema.safeParse({
        blocksVision: true,
      }).success,
    ).toBe(true);
  });

  it("accepts terrain hazards", () => {
    expect(
      TerrainHazardSchema.safeParse({
        type: "fire",
        description: "Burning floor",
      }).success,
    ).toBe(true);
  });

  it("rejects unknown hazard types", () => {
    expect(
      TerrainHazardSchema.safeParse({
        type: "unknown-hazard",
      }).success,
    ).toBe(false);
  });

  it("accepts negative elevation", () => {
    const tile = {
      ...setup().terrain.tiles[0]!,
      elevation: -2,
    };

    expect(
      TerrainTileSchema.parse(tile),
    ).toEqual(tile);
  });

  it("rejects negative movement costs", () => {
    expect(
      TerrainTileSchema.safeParse({
        ...setup().terrain.tiles[0]!,
        movementCostOverride: -1,
      }).success,
    ).toBe(false);
  });

  it("accepts the complete terrain layer", () => {
    const { terrain } = setup();

    expect(
      TerrainLayerSchema.parse(terrain),
    ).toEqual(terrain);
  });

  it("rejects malformed terrain tiles", () => {
    expect(
      TerrainLayerSchema.safeParse({
        ...setup().terrain,
        tiles: [{}],
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// COVER AND OBJECTS — 13 TESTS
// ==================================================

describe("Cover and object runtime schemas", () => {
  it("accepts intact cover", () => {
    expect(
      CoverHitPointStateSchema.safeParse({
        maximum: 25,
        current: 25,
      }).success,
    ).toBe(true);
  });

  it("accepts destroyed cover", () => {
    expect(
      CoverHitPointStateSchema.safeParse({
        maximum: 25,
        current: 0,
      }).success,
    ).toBe(true);
  });

  it("accepts zero-HP cover", () => {
    expect(
      CoverHitPointStateSchema.safeParse({
        maximum: 0,
        current: 0,
      }).success,
    ).toBe(true);
  });

  it("rejects negative cover HP", () => {
    expect(
      CoverHitPointStateSchema.safeParse({
        maximum: 25,
        current: -1,
      }).success,
    ).toBe(false);
  });

  it("accepts complete cover sections", () => {
    const cover =
      setup().objectLayer.objects[0]!
        .sections[0]!.cover;

    expect(cover).not.toBeNull();

    expect(
      CoverSectionStateSchema.parse(cover),
    ).toEqual(cover);
  });

  it("accepts cell-based placement", () => {
    expect(
      BattlefieldObjectPlacementSchema.safeParse({
        type: "cell",
        position: { x: 1, y: 1 },
      }).success,
    ).toBe(true);
  });

  it("accepts edge-based placement", () => {
    const edge = {
      from: { x: 1, y: 1 },
      to: { x: 2, y: 1 },
    };

    expect(
      GridEdgeSchema.safeParse(edge).success,
    ).toBe(true);

    expect(
      BattlefieldObjectPlacementSchema.safeParse({
        type: "edge",
        edge,
      }).success,
    ).toBe(true);
  });

  it("rejects mixed placement representations", () => {
    expect(
      BattlefieldObjectPlacementSchema.safeParse({
        type: "cell",
        position: { x: 1, y: 1 },
        edge: {
          from: { x: 1, y: 1 },
          to: { x: 2, y: 1 },
        },
      }).success,
    ).toBe(false);
  });

  it("accepts door state", () => {
    expect(
      DoorStateSchema.safeParse({
        position: "closed",
        lockState: "locked",
      }).success,
    ).toBe(true);
  });

  it("rejects unknown door states", () => {
    expect(
      DoorStateSchema.safeParse({
        position: "destroyed",
        lockState: "unlocked",
      }).success,
    ).toBe(false);
  });

  it("accepts primitive custom object state", () => {
    const state = {
      disabled: false,
      customState: {
        powered: true,
        securityLevel: 3,
        label: "Terminal",
        owner: null,
      },
    };

    expect(
      BattlefieldObjectStateSchema.parse(state),
    ).toEqual(state);
  });

  it("rejects nested custom object state", () => {
    expect(
      BattlefieldObjectStateSchema.safeParse({
        customState: {
          nested: { powered: true },
        },
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported object rotation", () => {
    expect(
      BattlefieldObjectSchema.safeParse({
        ...setup().objectLayer.objects[0]!,
        rotation: 45,
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// DEPLOYMENT — 5 TESTS
// ==================================================

describe("Deployment runtime schemas", () => {
  it("accepts deployment zones", () => {
    const zone = createZone();

    expect(
      DeploymentZoneSchema.parse(zone),
    ).toEqual(zone);
  });

  it("rejects unknown deployment zone types", () => {
    expect(
      DeploymentZoneSchema.safeParse({
        ...createZone(),
        type: "invalid-zone",
      }).success,
    ).toBe(false);
  });

  it("rejects negative deployment capacity", () => {
    expect(
      DeploymentZoneSchema.safeParse({
        ...createZone(),
        maximumCombatants: -1,
      }).success,
    ).toBe(false);
  });

  it("accepts spawn points", () => {
    const spawn = createSpawnPoint();

    expect(
      SpawnPointSchema.parse(spawn),
    ).toEqual(spawn);
  });

  it("rejects malformed faction references", () => {
    expect(
      SpawnPointSchema.safeParse({
        ...createSpawnPoint(),
        allowedFactionIds: [123],
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// BACKGROUNDS AND ENVIRONMENT — 7 TESTS
// ==================================================

describe("Background and environment schemas", () => {
  it("accepts complete background metadata", () => {
    const background = createBackground();

    expect(
      BattlefieldBackgroundSchema.parse(
        background,
      ),
    ).toEqual(background);
  });

  it("accepts fractional background positioning", () => {
    expect(
      BattlefieldBackgroundSchema.safeParse({
        ...createBackground(),
        offsetX: -0.5,
        offsetY: 1.25,
        rotation: 15,
      }).success,
    ).toBe(true);
  });

  it.each([-0.1, 1.1])(
    "rejects invalid background opacity: %s",
    (opacity) => {
      expect(
        BattlefieldBackgroundSchema.safeParse({
          ...createBackground(),
          opacity,
        }).success,
      ).toBe(false);
    },
  );

  it("rejects zero background width", () => {
    expect(
      BattlefieldBackgroundSchema.safeParse({
        ...createBackground(),
        widthInCells: 0,
      }).success,
    ).toBe(false);
  });

  it("accepts environmental metadata", () => {
    const environment = {
      type: "outdoor",
      lighting: "dim",
      weather: "Heavy rain",
    };

    expect(
      BattlefieldEnvironmentStateSchema.parse(
        environment,
      ),
    ).toEqual(environment);
  });

  it("rejects unsupported lighting states", () => {
    expect(
      BattlefieldEnvironmentStateSchema.safeParse({
        type: "indoor",
        lighting: "unknown",
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// COMPLETE BATTLEFIELDS — 9 TESTS
// ==================================================

describe("Complete battlefield runtime schemas", () => {
  it("accepts every Warehouse object", () => {
    for (const object of setup().objectLayer.objects) {
      expect(
        BattlefieldObjectSchema.parse(object),
      ).toEqual(object);
    }
  });

  it("accepts the complete Warehouse battlefield", () => {
    const battlefield = setup();

    expect(
      BattlefieldInstanceSchema.parse(
        battlefield,
      ),
    ).toEqual(battlefield);
  });

  it("accepts reusable battlefield templates", () => {
    const {
      encounterId,
      templateId,
      ...data
    } = setup();

    expect(encounterId).toBeDefined();
    expect(templateId).toBeNull();

    const template = {
      ...data,
      source: {
        origin: "custom",
        packId: "test",
      },
      metadata: {
        createdAt: "2045-01-01T00:00:00.000Z",
        updatedAt: "2045-01-01T00:00:00.000Z",
        schemaVersion: 1,
      },
      tags: ["warehouse"],
    };

    expect(
      BattlefieldTemplateSchema.parse(template),
    ).toEqual(template);
  });

  it("accepts populated deployment and backgrounds", () => {
    const battlefield = {
      ...setup(),
      deployment: {
        zones: [createZone()],
        spawnPoints: [createSpawnPoint()],
      },
      backgrounds: [createBackground()],
    };

    expect(
      BattlefieldInstanceSchema.parse(
        battlefield,
      ),
    ).toEqual(battlefield);
  });

  it("rejects missing object layers", () => {
    const {
      objectLayer,
      ...incomplete
    } = setup();

    expect(objectLayer).toBeDefined();

    expect(
      BattlefieldInstanceSchema.safeParse(
        incomplete,
      ).success,
    ).toBe(false);
  });

  it("rejects unknown battlefield properties", () => {
    expect(
      BattlefieldInstanceSchema.safeParse({
        ...setup(),
        unexpectedField: true,
      }).success,
    ).toBe(false);
  });

  it("preserves battlefield JSON round trips", () => {
    const battlefield = setup();

    const parsed: unknown = JSON.parse(
      JSON.stringify(battlefield),
    );

    expect(
      BattlefieldInstanceSchema.parse(parsed),
    ).toEqual(battlefield);
  });

  it("does not mutate battlefield data", () => {
    const battlefield = setup();

    const before = structuredClone(battlefield);

    BattlefieldInstanceSchema.parse(battlefield);

    expect(battlefield).toEqual(before);
  });

  it("separates schema and domain validity", () => {
    const battlefield = setup();

    battlefield.terrain.tiles[0]!.position = {
      x: battlefield.grid.dimensions.columns + 1,
      y: 0,
    };

    expect(
      BattlefieldInstanceSchema.safeParse(
        battlefield,
      ).success,
    ).toBe(true);

    expect(
      validateBattlefield(battlefield).valid,
    ).toBe(false);
  });
});
