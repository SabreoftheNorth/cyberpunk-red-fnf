
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
} from "../../../src/domain/fixtures";

import {
  EquipmentInstanceSchema,
  StackableEquipmentInstanceSchema,
  WeaponInstanceSchema,
  ArmorInstanceSchema,
  ShieldInstanceSchema,
  AmmunitionStackSchema,
  AttachmentInstanceSchema,
  CyberwareInstanceSchema,
  CyberwareStateSchema,
  InventorySchema,
  EquipmentLoadoutSchema,
  validateEquipment,
} from "../../../src/domain/validation";

function setup() {
  const { encounter } =
    createWarehouseFixture();

  const combatant = encounter.combatants[0]!;

  return {
    encounter,
    combatant,
    inventory: combatant.inventory,
    weapon: combatant.inventory.weapons[0]!,
    armor: combatant.inventory.armor[0]!,
    ammunition:
      combatant.inventory.ammunition[0]!,
    loadout: combatant.loadout,
  };
}

function createBaseEquipment() {
  return {
    id: "test-equipment",
    definitionId: "test-definition",
    condition: "functional" as const,
  };
}

describe("Shared equipment schemas", () => {
  it("accepts a basic equipment instance", () => {
    expect(
      EquipmentInstanceSchema.safeParse(
        createBaseEquipment(),
      ).success,
    ).toBe(true);
  });

  it("accepts optional equipment metadata", () => {
    const equipment = {
      ...createBaseEquipment(),
      customName: "Personal equipment",
      notes: "Synthetic test equipment",
    };

    expect(
      EquipmentInstanceSchema.parse(equipment),
    ).toEqual(equipment);
  });

  it("rejects invalid equipment conditions", () => {
    expect(
      EquipmentInstanceSchema.safeParse({
        ...createBaseEquipment(),
        condition: "unknown",
      }).success,
    ).toBe(false);
  });

  it("rejects missing definition IDs", () => {
    expect(
      EquipmentInstanceSchema.safeParse({
        id: "test-equipment",
        condition: "functional",
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported equipment properties", () => {
    expect(
      EquipmentInstanceSchema.safeParse({
        ...createBaseEquipment(),
        unknownProperty: true,
      }).success,
    ).toBe(false);
  });

  it("accepts empty equipment stacks", () => {
    expect(
      StackableEquipmentInstanceSchema.safeParse({
        ...createBaseEquipment(),
        quantity: 0,
      }).success,
    ).toBe(true);
  });

  it("rejects negative stack quantities", () => {
    expect(
      StackableEquipmentInstanceSchema.safeParse({
        ...createBaseEquipment(),
        quantity: -1,
      }).success,
    ).toBe(false);
  });

  it("rejects fractional stack quantities", () => {
    expect(
      StackableEquipmentInstanceSchema.safeParse({
        ...createBaseEquipment(),
        quantity: 1.5,
      }).success,
    ).toBe(false);
  });
});

describe("Weapon runtime schemas", () => {
  it("accepts the Warehouse pistol", () => {
    const { weapon } = setup();

    expect(
      WeaponInstanceSchema.parse(weapon),
    ).toEqual(weapon);
  });

  it("accepts an unloaded weapon", () => {
    const { weapon } = setup();

    weapon.loadedAmmo = [];

    expect(
      WeaponInstanceSchema.safeParse(weapon)
        .success,
    ).toBe(true);
  });

  it("rejects unknown weapon quality", () => {
    const { weapon } = setup();

    expect(
      WeaponInstanceSchema.safeParse({
        ...weapon,
        quality: "legendary",
      }).success,
    ).toBe(false);
  });

  it("rejects negative loaded ammunition", () => {
    const { weapon } = setup();

    weapon.loadedAmmo[0]!.quantity = -1;

    expect(
      WeaponInstanceSchema.safeParse(weapon)
        .success,
    ).toBe(false);
  });

  it("rejects malformed ammunition collections", () => {
    const { weapon } = setup();

    expect(
      WeaponInstanceSchema.safeParse({
        ...weapon,
        loadedAmmo: null,
      }).success,
    ).toBe(false);
  });

  it("rejects malformed attachment references", () => {
    const { weapon } = setup();

    expect(
      WeaponInstanceSchema.safeParse({
        ...weapon,
        attachmentInstanceIds: [123],
      }).success,
    ).toBe(false);
  });

  it("accepts magazine capacity overrides", () => {
    const { weapon } = setup();

    weapon.magazineCapacityOverride = 12;

    expect(
      WeaponInstanceSchema.parse(weapon),
    ).toEqual(weapon);
  });

  it("rejects negative capacity overrides", () => {
    const { weapon } = setup();

    weapon.magazineCapacityOverride = -1;

    expect(
      WeaponInstanceSchema.safeParse(weapon)
        .success,
    ).toBe(false);
  });
});

describe("Armor and shield runtime schemas", () => {
  it("accepts Warehouse armor", () => {
    const { armor } = setup();

    expect(
      ArmorInstanceSchema.parse(armor),
    ).toEqual(armor);
  });

  it("accepts fully ablated armor", () => {
    const { armor } = setup();

    armor.currentSP = 0;

    expect(
      ArmorInstanceSchema.safeParse(armor)
        .success,
    ).toBe(true);
  });

  it("rejects unsupported armor locations", () => {
    const { armor } = setup();

    expect(
      ArmorInstanceSchema.safeParse({
        ...armor,
        location: "left-arm",
      }).success,
    ).toBe(false);
  });

  it("rejects negative stopping power", () => {
    const { armor } = setup();

    armor.currentSP = -1;

    expect(
      ArmorInstanceSchema.safeParse(armor)
        .success,
    ).toBe(false);
  });

  it("accepts a shield instance", () => {
    const shield = {
      ...createBaseEquipment(),
      maximumHP: 10,
      currentHP: 5,
      equipped: true,
    };

    expect(
      ShieldInstanceSchema.parse(shield),
    ).toEqual(shield);
  });

  it("accepts a destroyed shield", () => {
    expect(
      ShieldInstanceSchema.safeParse({
        ...createBaseEquipment(),
        condition: "destroyed",
        maximumHP: 10,
        currentHP: 0,
        equipped: false,
      }).success,
    ).toBe(true);
  });

  it("rejects negative shield HP", () => {
    expect(
      ShieldInstanceSchema.safeParse({
        ...createBaseEquipment(),
        maximumHP: 10,
        currentHP: -1,
        equipped: true,
      }).success,
    ).toBe(false);
  });
});

describe("Ammunition and attachment schemas", () => {
  it("accepts Warehouse reserve ammunition", () => {
    const { ammunition } = setup();

    expect(
      AmmunitionStackSchema.parse(ammunition),
    ).toEqual(ammunition);
  });

  it("rejects string ammunition quantities", () => {
    const { ammunition } = setup();

    expect(
      AmmunitionStackSchema.safeParse({
        ...ammunition,
        quantity: "16",
      }).success,
    ).toBe(false);
  });

  it("accepts enabled attachments", () => {
    const attachment = {
      ...createBaseEquipment(),
      enabled: true,
    };

    expect(
      AttachmentInstanceSchema.parse(attachment),
    ).toEqual(attachment);
  });

  it("rejects attachments without enabled state", () => {
    expect(
      AttachmentInstanceSchema.safeParse(
        createBaseEquipment(),
      ).success,
    ).toBe(false);
  });
});

describe("Cyberware runtime schemas", () => {
  it("accepts installed cyberware", () => {
    const cyberware = {
      ...createBaseEquipment(),
      installed: true,
      enabled: true,
    };

    expect(
      CyberwareInstanceSchema.parse(cyberware),
    ).toEqual(cyberware);
  });

  it("accepts cyberware with optional state", () => {
    const cyberware = {
      ...createBaseEquipment(),
      installed: true,
      enabled: false,
      parentCyberwareInstanceId: "parent-1",
      remainingUses: 2,
      cooldownUntilElapsedSeconds: 30,
    };

    expect(
      CyberwareInstanceSchema.parse(cyberware),
    ).toEqual(cyberware);
  });

  it("rejects negative remaining uses", () => {
    expect(
      CyberwareInstanceSchema.safeParse({
        ...createBaseEquipment(),
        installed: true,
        enabled: true,
        remainingUses: -1,
      }).success,
    ).toBe(false);
  });

  it("rejects nonfinite cooldown values", () => {
    expect(
      CyberwareInstanceSchema.safeParse({
        ...createBaseEquipment(),
        installed: true,
        enabled: true,
        cooldownUntilElapsedSeconds: Infinity,
      }).success,
    ).toBe(false);
  });

  it("accepts empty cyberware state", () => {
    expect(
      CyberwareStateSchema.safeParse({
        installedCyberware: [],
      }).success,
    ).toBe(true);
  });

  it("rejects malformed cyberware collections", () => {
    expect(
      CyberwareStateSchema.safeParse({
        installedCyberware: null,
      }).success,
    ).toBe(false);
  });
});

describe("Inventory and loadout schemas", () => {
  it("accepts the Warehouse inventory", () => {
    const { inventory } = setup();

    expect(
      InventorySchema.parse(inventory),
    ).toEqual(inventory);
  });

  it("rejects missing inventory collections", () => {
    expect(
      InventorySchema.safeParse({
        weapons: [],
        armor: [],
      }).success,
    ).toBe(false);
  });

  it("rejects invalid nested inventory entries", () => {
    const { inventory } = setup();

    expect(
      InventorySchema.safeParse({
        ...inventory,
        weapons: [{}],
      }).success,
    ).toBe(false);
  });

  it("accepts the Warehouse loadout", () => {
    const { loadout } = setup();

    expect(
      EquipmentLoadoutSchema.parse(loadout),
    ).toEqual(loadout);
  });

  it("accepts an empty loadout", () => {
    expect(
      EquipmentLoadoutSchema.safeParse({
        hands: [],
        activeWeaponId: null,
      }).success,
    ).toBe(true);
  });

  it("rejects unsupported hand slots", () => {
    expect(
      EquipmentLoadoutSchema.safeParse({
        hands: [
          {
            hand: "third-hand",
            equipmentInstanceId: "weapon-1",
          },
        ],
        activeWeaponId: null,
      }).success,
    ).toBe(false);
  });

  it("preserves inventory through JSON serialization", () => {
    const { inventory } = setup();

    const json = JSON.stringify(inventory);

    const parsed: unknown = JSON.parse(json);

    expect(
      InventorySchema.parse(parsed),
    ).toEqual(inventory);
  });

  it("does not mutate the inventory", () => {
    const { inventory } = setup();

    const before = structuredClone(inventory);

    InventorySchema.parse(inventory);

    expect(inventory).toEqual(before);
  });

  it("separates armor schema and domain validity", () => {
    const { combatant, armor } = setup();

    armor.currentSP = armor.maximumSP + 1;

    expect(
      ArmorInstanceSchema.safeParse(armor)
        .success,
    ).toBe(true);

    expect(
      validateEquipment(combatant).valid,
    ).toBe(false);
  });

  it("separates loadout schema and domain validity", () => {
    const { combatant, loadout } = setup();

    loadout.activeWeaponId = "missing-weapon";

    expect(
      EquipmentLoadoutSchema.safeParse(loadout)
        .success,
    ).toBe(true);

    expect(
      validateEquipment(combatant).valid,
    ).toBe(false);
  });
});
