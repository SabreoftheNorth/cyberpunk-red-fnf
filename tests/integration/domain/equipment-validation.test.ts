
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
  WAREHOUSE_CONTENT,
  WAREHOUSE_AMMUNITION,
} from "../../../src/domain/fixtures";

import {
  validateEquipment,
  createCatalogIndex,
} from "../../../src/domain/validation";

function setup() {
  const { encounter } = createWarehouseFixture();

  const combatant = encounter.combatants[0]!;

  const catalog = createCatalogIndex(
    WAREHOUSE_CONTENT,
  );

  return {
    combatant,
    catalog,

    weapon: combatant.inventory.weapons[0]!,
    armor: combatant.inventory.armor[0]!,
    ammunition: combatant.inventory.ammunition[0]!,

    validate: () =>
      validateEquipment(combatant, catalog),
  };
}

describe("Equipment validation", () => {
  it("accepts the Warehouse equipment", () => {
    const { validate } = setup();

    expect(validate().valid).toBe(true);
  });

  it("rejects duplicate equipment IDs", () => {
    const { weapon, armor, validate } = setup();

    armor.id = weapon.id;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "EQUIPMENT_DUPLICATE_ID",
      }),
    );
  });

  it("rejects unknown weapon definitions", () => {
    const { weapon, validate } = setup();

    weapon.definitionId = "missing-weapon";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "EQUIPMENT_UNKNOWN_DEFINITION",
      }),
    );
  });

  it("rejects unknown active weapons", () => {
    const { combatant, validate } = setup();

    combatant.loadout.activeWeaponId =
      "missing-weapon";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "LOADOUT_UNKNOWN_ACTIVE_WEAPON",
      }),
    );
  });

  it("rejects duplicate hand assignments", () => {
    const { combatant, weapon, validate } = setup();

    combatant.loadout.hands.push({
      hand: "right",
      equipmentInstanceId: weapon.id,
    });

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "LOADOUT_DUPLICATE_HAND",
      }),
    );
  });

  it("rejects unowned hand equipment", () => {
    const { combatant, validate } = setup();

    combatant.loadout.hands[0]!.equipmentInstanceId =
      "missing-equipment";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "LOADOUT_UNKNOWN_EQUIPMENT",
      }),
    );
  });

  it("rejects negative reserve ammunition", () => {
    const { ammunition, validate } = setup();

    ammunition.quantity = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "EQUIPMENT_INVALID_QUANTITY",
      }),
    );
  });

  it("rejects negative loaded ammunition", () => {
    const { weapon, validate } = setup();

    weapon.loadedAmmo[0]!.quantity = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "AMMO_INVALID_LOADED_QUANTITY",
      }),
    );
  });

  it("rejects overloaded magazines", () => {
    const { weapon, validate } = setup();

    weapon.loadedAmmo[0]!.quantity = 9;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "WEAPON_MAGAZINE_OVER_CAPACITY",
      }),
    );
  });

  it("respects magazine capacity overrides", () => {
    const { weapon, validate } = setup();

    weapon.magazineCapacityOverride = 12;
    weapon.loadedAmmo[0]!.quantity = 12;

    expect(validate().valid).toBe(true);
  });

  it("rejects unknown loaded ammunition", () => {
    const { weapon, validate } = setup();

    weapon.loadedAmmo[0]!.ammunitionDefinitionId =
      "missing-ammo";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "AMMO_UNKNOWN_DEFINITION",
      }),
    );
  });

  it("rejects incompatible ammunition", () => {
    const { weapon, catalog, validate } = setup();

    catalog.ammunition.set("incompatible-ammo", {
      ...WAREHOUSE_AMMUNITION,

      id: "incompatible-ammo",
      ammunitionTypeId: "incompatible-type",
    });

    weapon.loadedAmmo[0]!.ammunitionDefinitionId =
      "incompatible-ammo";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "AMMO_INCOMPATIBLE_TYPE",
      }),
    );
  });

  it("rejects armor SP above maximum", () => {
    const { armor, validate } = setup();

    armor.currentSP = armor.maximumSP + 1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "ARMOR_INVALID_SP",
      }),
    );
  });

  it("allows fully ablated armor", () => {
    const { armor, validate } = setup();

    armor.currentSP = 0;

    expect(validate().valid).toBe(true);
  });

  it("rejects unknown weapon attachments", () => {
    const { weapon, validate } = setup();

    weapon.attachmentInstanceIds.push(
      "missing-attachment",
    );

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "WEAPON_UNKNOWN_ATTACHMENT",
      }),
    );
  });

  it("does not mutate equipment state", () => {
    const { combatant, validate } = setup();

    const before = structuredClone(combatant);

    validate();

    expect(combatant).toEqual(before);
  });
});
