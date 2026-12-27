
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
  WAREHOUSE_CONTENT,
  WAREHOUSE_PISTOL,
  WAREHOUSE_AMMUNITION,
} from "../../../src/domain/fixtures";

import {
  createCatalogIndex,
  validateCatalog,
  validateEncounter,
} from "../../../src/domain/validation";

describe("Catalog validation", () => {
  it("accepts the Warehouse content catalog", () => {
    expect(
      validateCatalog(WAREHOUSE_CONTENT).valid,
    ).toBe(true);
  });

  it("indexes equipment definitions", () => {
    const index =
      createCatalogIndex(WAREHOUSE_CONTENT);

    expect(
      index.weapons.get(WAREHOUSE_PISTOL.id),
    ).toEqual(WAREHOUSE_PISTOL);
  });

  it("rejects duplicate weapon definitions", () => {
    const catalog = structuredClone(
      WAREHOUSE_CONTENT,
    );

    catalog.weapons.push(
      structuredClone(WAREHOUSE_PISTOL),
    );

    expect(validateCatalog(catalog).issues)
      .toContainEqual(
        expect.objectContaining({
          code: "CATALOG_DUPLICATE_ID",
        }),
      );
  });

  it("rejects shared equipment definition IDs", () => {
    const catalog = structuredClone(
      WAREHOUSE_CONTENT,
    );

    catalog.ammunition.push({
      ...WAREHOUSE_AMMUNITION,
      id: WAREHOUSE_PISTOL.id,
    });

    expect(validateCatalog(catalog).issues)
      .toContainEqual(
        expect.objectContaining({
          code: "CATALOG_DUPLICATE_ID",
        }),
      );
  });

  it("rejects missing object cover definitions", () => {
    const catalog = structuredClone(
      WAREHOUSE_CONTENT,
    );

    catalog.cover = [];

    expect(validateCatalog(catalog).issues)
      .toContainEqual(
        expect.objectContaining({
          code: "CATALOG_UNKNOWN_COVER",
        }),
      );
  });

  it("rejects invalid cover definition HP", () => {
    const catalog = structuredClone(
      WAREHOUSE_CONTENT,
    );

    catalog.cover[0]!.maximumHP = -1;

    expect(validateCatalog(catalog).issues)
      .toContainEqual(
        expect.objectContaining({
          code: "CATALOG_INVALID_COVER_HP",
        }),
      );
  });
});

describe("Combined encounter validation", () => {
  it("accepts the complete Warehouse and catalog", () => {
    const { encounter } = createWarehouseFixture();

    expect(
      validateEncounter(
        encounter,
        {},
        WAREHOUSE_CONTENT,
      ),
    ).toEqual({
      valid: true,
      issues: [],
      errorCount: 0,
      warningCount: 0,
    });
  });

  it("detects shared equipment between combatants", () => {
    const { encounter } = createWarehouseFixture();

    const first = encounter.combatants[0]!;
    const second = encounter.combatants[1]!;

    second.inventory.ammunition[0]!.id =
      first.inventory.ammunition[0]!.id;

    expect(
      validateEncounter(
        encounter,
        {},
        WAREHOUSE_CONTENT,
      ).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "EQUIPMENT_SHARED_INSTANCE",
      }),
    );
  });

  it("collects errors from multiple components", () => {
    const { encounter } = createWarehouseFixture();

    encounter.combatants[0]!
      .health.hitPoints.current = 999;

    encounter.combatants[1]!
      .inventory.weapons[0]!
      .loadedAmmo[0]!.quantity = 999;

    encounter.battlefield.objectLayer
      .objects[0]!.sections[0]!
      .cover!.hitPoints.current = -1;

    const result = validateEncounter(
      encounter,
      {},
      WAREHOUSE_CONTENT,
    );

    expect(result.valid).toBe(false);

    expect(
      result.issues.map((issue) => issue.code),
    ).toEqual(
      expect.arrayContaining([
        "COMBATANT_HP_EXCEEDS_MAXIMUM",
        "WEAPON_MAGAZINE_OVER_CAPACITY",
        "COVER_INVALID_HP",
      ]),
    );
  });

  it("preserves structural checks without a catalog", () => {
    const { encounter } = createWarehouseFixture();

    encounter.combatants[0]!
      .health.hitPoints.current = 999;

    expect(
      validateEncounter(encounter).valid,
    ).toBe(false);
  });

  it("detects corruption in Sandbox mode", () => {
    const { encounter } = createWarehouseFixture();

    encounter.settings.ruleMode = "sandbox";

    encounter.combatants[0]!
      .inventory.weapons[0]!
      .loadedAmmo[0]!.quantity = 999;

    expect(
      validateEncounter(
        encounter,
        {},
        WAREHOUSE_CONTENT,
      ).valid,
    ).toBe(false);
  });

  it("does not mutate the encounter or catalog", () => {
    const { encounter } = createWarehouseFixture();

    const catalog = structuredClone(
      WAREHOUSE_CONTENT,
    );

    const beforeEncounter =
      structuredClone(encounter);

    const beforeCatalog =
      structuredClone(catalog);

    validateEncounter(encounter, {}, catalog);

    expect(encounter).toEqual(beforeEncounter);
    expect(catalog).toEqual(beforeCatalog);
  });
});
