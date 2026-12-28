
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  createCatalogIndex,
} from "../../../src/domain/validation/catalog";

import {
  createBattlefieldTemplate,
} from "../../../src/features/editor/battlefield-template";

import {
  BATTLEFIELD_FILE_FORMAT,
  BATTLEFIELD_FILE_VERSION,
  MAX_BATTLEFIELD_FILE_BYTES,
  serializeBattlefield,
  safeImportBattlefield,
  importBattlefield,
  formatBattlefieldImportError,
} from "../../../src/domain/serialization/battlefield-json";

const EXPORTED_AT =
  "2045-01-01T00:00:00.000Z";

const catalog =
  createCatalogIndex(WAREHOUSE_CONTENT);

function createTemplate() {
  return createBattlefieldTemplate(
    createCombatStateFixture().encounter,
  );
}

function createDocument() {
  return {
    format: BATTLEFIELD_FILE_FORMAT,

    formatVersion:
      BATTLEFIELD_FILE_VERSION,

    exportedAt: EXPORTED_AT,

    template: createTemplate(),
  };
}

describe("Battlefield serialization", () => {
  it("exports valid JSON", () => {
    const json = serializeBattlefield(
      createTemplate(),
    );

    expect(() =>
      JSON.parse(json),
    ).not.toThrow();
  });

  it("uses the correct format identifier", () => {
    const document = JSON.parse(
      serializeBattlefield(createTemplate()),
    );

    expect(document.format).toBe(
      BATTLEFIELD_FILE_FORMAT,
    );
  });

  it("uses the current format version", () => {
    const document = JSON.parse(
      serializeBattlefield(createTemplate()),
    );

    expect(document.formatVersion).toBe(1);
  });

  it("preserves the export timestamp", () => {
    const document = JSON.parse(
      serializeBattlefield(
        createTemplate(),
        EXPORTED_AT,
      ),
    );

    expect(document.exportedAt).toBe(
      EXPORTED_AT,
    );
  });

  it("preserves custom content origin", () => {
    const document = JSON.parse(
      serializeBattlefield(createTemplate()),
    );

    expect(document.template.source.origin)
      .toBe("custom");
  });

  it("does not export combatants", () => {
    const document = JSON.parse(
      serializeBattlefield(createTemplate()),
    );

    expect(document.template)
      .not.toHaveProperty("combatants");
  });

  it("does not export combat state", () => {
    const document = JSON.parse(
      serializeBattlefield(createTemplate()),
    );

    expect(document.template)
      .not.toHaveProperty("combat");
  });

  it("round-trips the entire template", () => {
    const template = createTemplate();

    const json = serializeBattlefield(
      template,
      EXPORTED_AT,
      { catalog },
    );

    const imported = importBattlefield(
      json,
      { catalog },
    );

    expect(imported).toEqual(template);
  });

  it("does not mutate the exported template", () => {
    const template = createTemplate();

    const before = structuredClone(template);

    serializeBattlefield(template);

    expect(template).toEqual(before);
  });

  it("rejects exporting an invalid template", () => {
    const template = createTemplate();

    template.grid.dimensions.columns = 0;

    expect(() =>
      serializeBattlefield(template),
    ).toThrow();
  });
});

describe("Battlefield import schema validation", () => {
  it("accepts a valid battlefield document", () => {
    const result = safeImportBattlefield(
      JSON.stringify(createDocument()),
      { catalog },
    );

    expect(result.success).toBe(true);
  });

  it("rejects malformed JSON", () => {
    expect(
      safeImportBattlefield("{broken"),
    ).toMatchObject({
      success: false,
      stage: "json",
    });
  });

  it("rejects null documents", () => {
    expect(
      safeImportBattlefield("null"),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects unrelated JSON", () => {
    expect(
      safeImportBattlefield("{}"),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects encounter files", () => {
    const document = {
      ...createDocument(),

      format:
        "cyberpunk-red-fnf-encounter",
    };

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
      ),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects unsupported file versions", () => {
    const document = {
      ...createDocument(),

      formatVersion: 999,
    };

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
      ),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects unsupported domain versions", () => {
    const document = createDocument();

    document.template.metadata.schemaVersion =
      999;

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
      ),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects missing templates", () => {
    const document = {
      format: BATTLEFIELD_FILE_FORMAT,

      formatVersion:
        BATTLEFIELD_FILE_VERSION,

      exportedAt: EXPORTED_AT,
    };

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
      ),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects invalid terrain structures", () => {
    const document = createDocument();

    const invalid = {
      ...document,

      template: {
        ...document.template,
        terrain: null,
      },
    };

    expect(
      safeImportBattlefield(
        JSON.stringify(invalid),
      ),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects the incorrect source property", () => {
    const document = createDocument();

    const invalid = {
      ...document,

      template: {
        ...document.template,

        source: {
          type: "custom",
          packId: "user-battlefields",
        },
      },
    };

    expect(
      safeImportBattlefield(
        JSON.stringify(invalid),
      ),
    ).toMatchObject({
      success: false,
      stage: "schema",
    });
  });

  it("rejects oversized files", () => {
    const json = " ".repeat(
      MAX_BATTLEFIELD_FILE_BYTES + 1,
    );

    expect(
      safeImportBattlefield(json),
    ).toMatchObject({
      success: false,
      stage: "size",
    });
  });
});

describe("Battlefield domain validation", () => {
  it("rejects excessive dimensions", () => {
    const document = createDocument();

    document.template.grid.dimensions.columns =
      101;

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
        { catalog },
      ),
    ).toMatchObject({
      success: false,
      stage: "domain",
    });
  });

  it("rejects whitespace-only names", () => {
    const document = createDocument();

    document.template.name = "   ";

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
      ).success,
    ).toBe(false);
  });

  it("rejects excessively long names", () => {
    const document = createDocument();

    document.template.name = "A".repeat(81);

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
      ).success,
    ).toBe(false);
  });

  it("rejects unknown default terrain", () => {
    const document = createDocument();

    document.template.terrain
      .defaultTerrainDefinitionId =
        "missing-terrain";

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
        { catalog },
      ),
    ).toMatchObject({
      success: false,
      stage: "domain",
    });
  });

  it("rejects unknown object definitions", () => {
    const document = createDocument();

    document.template.objectLayer.objects[0]
      .definitionId = "missing-object";

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
        { catalog },
      ),
    ).toMatchObject({
      success: false,
      stage: "domain",
    });
  });

  it("rejects terrain outside the grid", () => {
    const document = createDocument();

    document.template.terrain.tiles[0]
      .position = {
        x: 999,
        y: 999,
      };

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
        { catalog },
      ),
    ).toMatchObject({
      success: false,
      stage: "domain",
    });
  });

  it("rejects duplicate terrain positions", () => {
    const document = createDocument();

    const tile =
      document.template.terrain.tiles[0];

    document.template.terrain.tiles.push(
      structuredClone(tile),
    );

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
        { catalog },
      ),
    ).toMatchObject({
      success: false,
      stage: "domain",
    });
  });

  it("rejects invalid cover HP", () => {
    const document = createDocument();

    const section =
      document.template.objectLayer.objects
        .flatMap((object) => object.sections)
        .find(
          (section) => section.cover !== null,
        );

    if (!section?.cover) {
      throw new Error(
        "Expected a cover section.",
      );
    }

    section.cover.hitPoints.current =
      section.cover.hitPoints.maximum + 1;

    expect(
      safeImportBattlefield(
        JSON.stringify(document),
        { catalog },
      ).success,
    ).toBe(false);
  });

  it("returns background asset warnings", () => {
    const document = createDocument();

    document.template.backgrounds.push({
      id: "test-background",
      assetId: "test-image",
      offsetX: 0,
      offsetY: 0,
      widthInCells: 10,
      heightInCells: 10,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
    });

    const result = safeImportBattlefield(
      JSON.stringify(document),
      { catalog },
    );

    expect(result.success).toBe(true);

    if (result.success) {
      expect(
        result.warnings.some(
          (warning) =>
            warning.path ===
              "template.backgrounds",
        ),
      ).toBe(true);
    }
  });

  it("throws on invalid input through the convenience importer", () => {
    expect(() =>
      importBattlefield("not-json"),
    ).toThrow();
  });

  it("formats readable import errors", () => {
    const result = safeImportBattlefield(
      "{broken",
    );

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(
        formatBattlefieldImportError(result),
      ).toContain("Invalid battlefield JSON");
    }
  });
});
