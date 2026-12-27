
import { describe, expect, it } from "vitest";

import type {
  GrappleRelationship,
} from "../../../src/domain/models";

import {
  createWarehouseFixture,
} from "../../../src/domain/fixtures";

import {
  validateCombatState,
  validateEncounter,
} from "../../../src/domain/validation";

function setup() {
  const { encounter } = createWarehouseFixture();

  return {
    encounter,

    first: encounter.combatants[0]!,
    second: encounter.combatants[1]!,

    validate: () => validateCombatState(encounter),
  };
}

function setupGrapple() {
  const fixture = setup();

  fixture.encounter.combat.clock.roundNumber = 1;

  const grapple: GrappleRelationship = {
    id: "test-grapple",

    attackerId: fixture.first.id,
    defenderId: fixture.second.id,

    occupiedHand: "right",

    startedAtRound: 1,
    startedDuringTurnId: "test-turn",

    choke: {
      consecutiveRounds: 0,
      lastChokedAtRound: null,
    },

    usedAsHumanShield: false,
  };

  fixture.encounter.combat.grappling
    .activeGrapples.push(grapple);

  return {
    ...fixture,
    grapple,
  };
}

describe("Combat state validation", () => {
  it("accepts the initial Warehouse combat state", () => {
    const { validate } = setup();

    expect(validate()).toEqual({
      valid: true,
      issues: [],
      errorCount: 0,
      warningCount: 0,
    });
  });

  it("accepts a structurally valid grapple", () => {
    const { validate } = setupGrapple();

    expect(validate().valid).toBe(true);
  });

  it("rejects unknown grapple attackers", () => {
    const { grapple, validate } = setupGrapple();

    grapple.attackerId = "missing-combatant";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBAT_UNKNOWN_COMBATANT",
      }),
    );
  });

  it("rejects unknown grapple defenders", () => {
    const { grapple, validate } = setupGrapple();

    grapple.defenderId = "missing-combatant";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBAT_UNKNOWN_COMBATANT",
      }),
    );
  });

  it("rejects self-referencing grapples", () => {
    const { grapple, validate } = setupGrapple();

    grapple.defenderId = grapple.attackerId;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "GRAPPLE_SELF_REFERENCE",
      }),
    );
  });

  it("rejects duplicate grapple IDs", () => {
    const {
      encounter,
      grapple,
      validate,
    } = setupGrapple();

    encounter.combat.grappling.activeGrapples.push(
      structuredClone(grapple),
    );

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBAT_DUPLICATE_ID",
      }),
    );
  });

  it("rejects empty grapple IDs", () => {
    const { grapple, validate } = setupGrapple();

    grapple.id = "";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "COMBAT_EMPTY_ID",
      }),
    );
  });

  it("rejects negative grapple starting rounds", () => {
    const { grapple, validate } = setupGrapple();

    grapple.startedAtRound = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "GRAPPLE_INVALID_START_ROUND",
      }),
    );
  });

  it("rejects grapples starting in future rounds", () => {
    const { grapple, validate } = setupGrapple();

    grapple.startedAtRound = 2;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "GRAPPLE_INVALID_START_ROUND",
      }),
    );
  });

  it("rejects negative choke counters", () => {
    const { grapple, validate } = setupGrapple();

    grapple.choke.consecutiveRounds = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "GRAPPLE_INVALID_CHOKE_COUNT",
      }),
    );
  });

  it("rejects fractional choke counters", () => {
    const { grapple, validate } = setupGrapple();

    grapple.choke.consecutiveRounds = 1.5;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "GRAPPLE_INVALID_CHOKE_COUNT",
      }),
    );
  });

  it("rejects choke rounds before grapple creation", () => {
    const { grapple, validate } = setupGrapple();

    grapple.choke.lastChokedAtRound = 0;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "GRAPPLE_INVALID_CHOKE_ROUND",
      }),
    );
  });

  it("rejects choke rounds in the future", () => {
    const { grapple, validate } = setupGrapple();

    grapple.choke.lastChokedAtRound = 2;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "GRAPPLE_INVALID_CHOKE_ROUND",
      }),
    );
  });

  it("integrates with encounter validation", () => {
    const {
      encounter,
      grapple,
    } = setupGrapple();

    grapple.defenderId = "missing-combatant";

    expect(validateEncounter(encounter).issues)
      .toContainEqual(
        expect.objectContaining({
          code: "COMBAT_UNKNOWN_COMBATANT",
        }),
      );
  });

  it("detects corruption in Sandbox mode", () => {
    const {
      encounter,
      grapple,
      validate,
    } = setupGrapple();

    encounter.settings.ruleMode = "sandbox";

    grapple.defenderId = grapple.attackerId;

    expect(validate().valid).toBe(false);
  });

  it("does not mutate encounter state", () => {
    const {
      encounter,
      validate,
    } = setupGrapple();

    const before = structuredClone(encounter);

    validate();

    expect(encounter).toEqual(before);
  });
});
