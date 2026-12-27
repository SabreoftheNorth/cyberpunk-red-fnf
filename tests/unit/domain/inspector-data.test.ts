
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  STAT_KEYS,
} from "../../../src/domain/models";

import {
  getInspectorStats,
  getEquippedArmor,
  getActiveWeapon,
  getWeaponAmmunition,
  getInspectorSkills,
  resolveInspectorName,
} from "../../../src/features/combatants/inspector/inspector-data";

describe("Inspector definition names", () => {
  it("resolves a known definition", () => {
    expect(
      resolveInspectorName("pistol", [
        {
          id: "pistol",
          name: "Test Pistol",
        },
      ]),
    ).toBe("Test Pistol");
  });

  it("preserves unknown definition IDs", () => {
    expect(
      resolveInspectorName("unknown", []),
    ).toBe("unknown");
  });

  it("supports missing catalogs", () => {
    expect(
      resolveInspectorName("custom-item"),
    ).toBe("custom-item");
  });
});

describe("Inspector statistics", () => {
  it("returns all ten STATs", () => {
    const { actor } =
      createCombatStateFixture();

    expect(
      getInspectorStats(actor),
    ).toHaveLength(10);
  });

  it("preserves canonical STAT ordering", () => {
    const { actor } =
      createCombatStateFixture();

    expect(
      getInspectorStats(actor).map(
        (stat) => stat.key,
      ),
    ).toEqual([...STAT_KEYS]);
  });

  it("preserves unmodified base values", () => {
    const { actor } =
      createCombatStateFixture();

    const stats = getInspectorStats(actor);

    for (const stat of stats) {
      expect(stat.base).toBe(
        actor.stats.base[stat.key],
      );

      expect(stat.effective).toBe(stat.base);
      expect(stat.difference).toBe(0);
    }
  });

  it("displays negative STAT modifiers", () => {
    const { actor } =
      createCombatStateFixture();

    actor.stats.modifiers.push({
      id: "test-ref-penalty",
      stat: "REF",
      value: -2,
      source: "test",
    });

    const ref =
      getInspectorStats(actor).find(
        (stat) => stat.key === "REF",
      );

    expect(ref?.effective).toBe(
      actor.stats.base.REF - 2,
    );

    expect(ref?.difference).toBe(-2);
  });

  it("displays positive STAT modifiers", () => {
    const { actor } =
      createCombatStateFixture();

    actor.stats.modifiers.push({
      id: "test-ref-bonus",
      stat: "REF",
      value: 1,
      source: "test",
    });

    const ref =
      getInspectorStats(actor).find(
        (stat) => stat.key === "REF",
      );

    expect(ref?.difference).toBe(1);
  });

  it("does not mutate character state", () => {
    const { actor } =
      createCombatStateFixture();

    const before = structuredClone(actor);

    getInspectorStats(actor);

    expect(actor).toEqual(before);
  });
});

describe("Inspector armor", () => {
  it("returns only equipped body armor", () => {
    const { actor } =
      createCombatStateFixture();

    const armor =
      getEquippedArmor(actor, "body");

    expect(armor.length).toBeGreaterThan(0);

    expect(
      armor.every(
        (item) =>
          item.equipped &&
          item.location === "body",
      ),
    ).toBe(true);
  });

  it("excludes unequipped armor", () => {
    const { actor } =
      createCombatStateFixture();

    for (const armor of actor.inventory.armor) {
      armor.equipped = false;
    }

    expect(
      getEquippedArmor(actor, "body"),
    ).toEqual([]);
  });

  it("handles missing armor", () => {
    const { actor } =
      createCombatStateFixture();

    actor.inventory.armor = [];

    expect(
      getEquippedArmor(actor, "head"),
    ).toEqual([]);
  });

  it("preserves current stopping power", () => {
    const { actor } =
      createCombatStateFixture();

    const armor =
      getEquippedArmor(actor, "body")[0]!;

    armor.currentSP = 7;

    expect(
      getEquippedArmor(actor, "body")[0]
        ?.currentSP,
    ).toBe(7);
  });
});

describe("Inspector active weapon", () => {
  it("resolves the selected weapon", () => {
    const { actor } =
      createCombatStateFixture();

    const weapon = getActiveWeapon(actor);

    expect(weapon).not.toBeNull();

    expect(weapon?.id).toBe(
      actor.loadout.activeWeaponId,
    );
  });

  it("supports no active weapon", () => {
    const { actor } =
      createCombatStateFixture();

    actor.loadout.activeWeaponId = null;

    expect(
      getActiveWeapon(actor),
    ).toBeNull();
  });

  it("handles an unresolved weapon ID", () => {
    const { actor } =
      createCombatStateFixture();

    actor.loadout.activeWeaponId =
      "missing-weapon";

    expect(
      getActiveWeapon(actor),
    ).toBeNull();
  });
});

describe("Inspector ammunition", () => {
  it("returns loaded ammunition quantities", () => {
    const { actor } =
      createCombatStateFixture();

    const weapon = getActiveWeapon(actor)!;

    const ammunition =
      getWeaponAmmunition(actor, weapon.id);

    expect(ammunition[0]?.loaded).toBe(8);
  });

  it("returns matching reserve ammunition", () => {
    const { actor } =
      createCombatStateFixture();

    const weapon = getActiveWeapon(actor)!;

    const ammunition =
      getWeaponAmmunition(actor, weapon.id);

    expect(ammunition[0]?.reserve).toBe(16);
  });

  it("handles unknown weapons", () => {
    const { actor } =
      createCombatStateFixture();

    expect(
      getWeaponAmmunition(
        actor,
        "unknown",
      ),
    ).toEqual([]);
  });

  it("handles an empty weapon", () => {
    const { actor } =
      createCombatStateFixture();

    const weapon = getActiveWeapon(actor)!;

    weapon.loadedAmmo = [];

    expect(
      getWeaponAmmunition(actor, weapon.id),
    ).toEqual([]);
  });

  it("handles empty reserve inventory", () => {
    const { actor } =
      createCombatStateFixture();

    const weapon = getActiveWeapon(actor)!;

    actor.inventory.ammunition = [];

    expect(
      getWeaponAmmunition(
        actor,
        weapon.id,
      )[0]?.reserve,
    ).toBe(0);
  });

  it("does not mutate ammunition", () => {
    const { actor } =
      createCombatStateFixture();

    const weapon = getActiveWeapon(actor)!;

    const before = structuredClone(actor);

    getWeaponAmmunition(actor, weapon.id);

    expect(actor).toEqual(before);
  });
});

describe("Inspector skill presentation", () => {
  it("preserves player skill levels", () => {
    const { actor } =
      createCombatStateFixture();

    actor.skills = [
      {
        skillId: "handgun",
        mode: "level",
        level: 6,
      },
    ];

    expect(
      getInspectorSkills(actor)[0],
    ).toMatchObject({
      mode: "level",
      value: 6,
    });
  });

  it("preserves recorded NPC skill bases", () => {
    const { target } =
      createCombatStateFixture();

    target.skills = [
      {
        skillId: "handgun",
        mode: "base",
        base: 12,
      },
    ];

    expect(
      getInspectorSkills(target)[0],
    ).toMatchObject({
      mode: "base",
      value: 12,
    });
  });

  it("preserves skill specializations", () => {
    const { actor } =
      createCombatStateFixture();

    actor.skills = [
      {
        skillId: "language",
        specialization: "Norwegian",
        mode: "level",
        level: 4,
      },
    ];

    expect(
      getInspectorSkills(actor)[0]
        ?.specialization,
    ).toBe("Norwegian");
  });

  it("resolves skill names from the catalog", () => {
    const { actor } =
      createCombatStateFixture();

    actor.skills = [
      {
        skillId: "handgun",
        mode: "level",
        level: 6,
      },
    ];

    expect(
      getInspectorSkills(actor, {
        skills: [
          {
            id: "handgun",
            name: "Handgun",
          },
        ],
      })[0]?.name,
    ).toBe("Handgun");
  });

  it("handles empty skill lists", () => {
    const { actor } =
      createCombatStateFixture();

    actor.skills = [];

    expect(
      getInspectorSkills(actor),
    ).toEqual([]);
  });
});
