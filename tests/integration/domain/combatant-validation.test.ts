
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
} from "../../../src/domain/fixtures";

import {
  validateCombatant,
} from "../../../src/domain/validation";

function setup() {
  const { encounter } = createWarehouseFixture();

  const combatant = encounter.combatants[0]!;

  const dimensions =
    encounter.battlefield.grid.dimensions;

  return {
    combatant,
    validate: () =>
      validateCombatant(combatant, dimensions),
  };
}

describe("Combatant validation", () => {
  it("accepts a valid combatant", () => {
    const { validate } = setup();

    expect(validate().valid).toBe(true);
  });

  it("rejects an empty character name", () => {
    const { combatant, validate } = setup();

    combatant.identity.name = "";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_EMPTY_NAME",
      }),
    );
  });

  it("rejects nonfinite STAT values", () => {
    const { combatant, validate } = setup();

    combatant.stats.base.REF = Infinity;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_INVALID_STAT",
      }),
    );
  });

  it("allows custom STAT values above normal limits", () => {
    const { combatant, validate } = setup();

    combatant.stats.base.REF = 15;

    expect(validate().valid).toBe(true);
  });

  it("rejects invalid maximum HP", () => {
    const { combatant, validate } = setup();

    combatant.health.hitPoints.maximum = 0;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_INVALID_MAXIMUM_HP",
      }),
    );
  });

  it("rejects HP above maximum", () => {
    const { combatant, validate } = setup();

    combatant.health.hitPoints.current = 100;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_HP_EXCEEDS_MAXIMUM",
      }),
    );
  });

  it("allows negative current HP", () => {
    const { combatant, validate } = setup();

    combatant.health.hitPoints.current = -5;

    expect(validate().valid).toBe(true);
  });

  it("rejects excess remaining Luck", () => {
    const { combatant, validate } = setup();

    combatant.luck.remaining =
      combatant.luck.maximum + 1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_INVALID_LUCK",
      }),
    );
  });

  it("rejects out-of-bounds combatants", () => {
    const { combatant, validate } = setup();

    combatant.position = { x: 15, y: 0 };

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_POSITION_OUT_OF_BOUNDS",
      }),
    );
  });

  it("rejects deployed combatants without positions", () => {
    const { combatant, validate } = setup();

    combatant.participation = "deployed";
    combatant.position = null;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBATANT_MISSING_POSITION",
      }),
    );
  });

  it("allows undeployed reserve combatants", () => {
    const { combatant, validate } = setup();

    combatant.participation = "reserve";
    combatant.position = null;

    expect(validate().valid).toBe(true);
  });

  it("does not mutate combatant state", () => {
    const { combatant, validate } = setup();

    const before = structuredClone(combatant);

    validate();

    expect(combatant).toEqual(before);
  });
});
