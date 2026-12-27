
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
  createCombatStateFixture,
  createHeldActionFixture,
  createOngoingTaskFixture,
} from "../../../src/domain/fixtures";

import {
  EntityIdSchema,
  GridPositionSchema,
  TimestampSchema,
  DiceExpressionSchema,
  ActionTargetSchema,
  CombatActionIntentSchema,
  InitiativeStateSchema,
  TurnActionStateSchema,
  EncounterCombatStateSchema,
  validateCombatState,
} from "../../../src/domain/validation";

describe("Shared runtime schemas", () => {
  it("accepts valid entity IDs", () => {
    expect(
      EntityIdSchema.safeParse("entity-1")
        .success,
    ).toBe(true);
  });

  it("rejects empty entity IDs", () => {
    expect(
      EntityIdSchema.safeParse("").success,
    ).toBe(false);
  });

  it("rejects whitespace-only IDs", () => {
    expect(
      EntityIdSchema.safeParse("   ").success,
    ).toBe(false);
  });

  it("accepts integer grid positions", () => {
    expect(
      GridPositionSchema.safeParse({
        x: 4,
        y: 7,
      }).success,
    ).toBe(true);
  });

  it("rejects fractional grid positions", () => {
    expect(
      GridPositionSchema.safeParse({
        x: 1.5,
        y: 7,
      }).success,
    ).toBe(false);
  });

  it("rejects numeric strings", () => {
    expect(
      GridPositionSchema.safeParse({
        x: "4",
        y: 7,
      }).success,
    ).toBe(false);
  });

  it("rejects unsupported coordinate fields", () => {
    expect(
      GridPositionSchema.safeParse({
        x: 4,
        y: 7,
        z: 10,
      }).success,
    ).toBe(false);
  });

  it("accepts ISO timestamps", () => {
    expect(
      TimestampSchema.safeParse(
        "2045-01-01T00:00:00.000Z",
      ).success,
    ).toBe(true);
  });

  it("rejects invalid timestamps", () => {
    expect(
      TimestampSchema.safeParse(
        "not-a-date",
      ).success,
    ).toBe(false);
  });

  it("accepts valid dice expressions", () => {
    expect(
      DiceExpressionSchema.safeParse({
        count: 3,
        sides: 6,
        modifier: -2,
      }).success,
    ).toBe(true);
  });

  it("rejects dice with zero sides", () => {
    expect(
      DiceExpressionSchema.safeParse({
        count: 1,
        sides: 0,
      }).success,
    ).toBe(false);
  });
});

describe("Action runtime schemas", () => {
  it("accepts combatant targets", () => {
    expect(
      ActionTargetSchema.safeParse({
        type: "combatant",
        combatantId: "target-1",
      }).success,
    ).toBe(true);
  });

  it("rejects combatant targets without IDs", () => {
    expect(
      ActionTargetSchema.safeParse({
        type: "combatant",
      }).success,
    ).toBe(false);
  });

  it("accepts position targets", () => {
    expect(
      ActionTargetSchema.safeParse({
        type: "position",
        position: {
          x: 2,
          y: 5,
        },
      }).success,
    ).toBe(true);
  });

  it("rejects unknown target types", () => {
    expect(
      ActionTargetSchema.safeParse({
        type: "unknown",
      }).success,
    ).toBe(false);
  });

  it("accepts a fixture action intent", () => {
    const { action } =
      createHeldActionFixture();

    expect(
      CombatActionIntentSchema.parse(action),
    ).toEqual(action);
  });

  it("rejects unsupported action kinds", () => {
    const { action } =
      createHeldActionFixture();

    expect(
      CombatActionIntentSchema.safeParse({
        ...action,
        kind: "teleport",
      }).success,
    ).toBe(false);
  });
});

describe("Initiative and turn schemas", () => {
  it("accepts initialized initiative", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      InitiativeStateSchema.parse(
        encounter.combat.initiative,
      ),
    ).toEqual(encounter.combat.initiative);
  });

  it("rejects invalid initiative status", () => {
    expect(
      InitiativeStateSchema.safeParse({
        status: "unknown",
        entries: [],
        activeCombatantId: null,
      }).success,
    ).toBe(false);
  });

  it("accepts an available action", () => {
    expect(
      TurnActionStateSchema.safeParse({
        status: "available",
      }).success,
    ).toBe(true);
  });

  it("accepts a split Attack Action", () => {
    expect(
      TurnActionStateSchema.safeParse({
        status: "attacking",
        attackBudget: {
          spentCapacity: 1,
          attacksPerformed: 1,
        },
      }).success,
    ).toBe(true);
  });

  it("rejects attacking without a budget", () => {
    expect(
      TurnActionStateSchema.safeParse({
        status: "attacking",
      }).success,
    ).toBe(false);
  });

  it("rejects held actions without references", () => {
    expect(
      TurnActionStateSchema.safeParse({
        status: "held",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid action state fields", () => {
    expect(
      TurnActionStateSchema.safeParse({
        status: "available",
        attackBudget: {
          spentCapacity: 1,
          attacksPerformed: 1,
        },
      }).success,
    ).toBe(false);
  });
});

describe("Complete combat state schema", () => {
  it("accepts initial Warehouse combat state", () => {
    const { encounter } =
      createWarehouseFixture();

    expect(
      EncounterCombatStateSchema.parse(
        encounter.combat,
      ),
    ).toEqual(encounter.combat);
  });

  it("accepts active combat state", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      EncounterCombatStateSchema.parse(
        encounter.combat,
      ),
    ).toEqual(encounter.combat);
  });

  it("accepts held action state", () => {
    const { encounter } =
      createHeldActionFixture();

    expect(
      EncounterCombatStateSchema.parse(
        encounter.combat,
      ),
    ).toEqual(encounter.combat);
  });

  it("accepts ongoing combat tasks", () => {
    const { encounter } =
      createOngoingTaskFixture();

    expect(
      EncounterCombatStateSchema.parse(
        encounter.combat,
      ),
    ).toEqual(encounter.combat);
  });

  it("rejects a null combat clock", () => {
    const { encounter } =
      createWarehouseFixture();

    expect(
      EncounterCombatStateSchema.safeParse({
        ...encounter.combat,
        clock: null,
      }).success,
    ).toBe(false);
  });

  it("rejects invalid held action collections", () => {
    const { encounter } =
      createWarehouseFixture();

    expect(
      EncounterCombatStateSchema.safeParse({
        ...encounter.combat,
        heldActions: "invalid",
      }).success,
    ).toBe(false);
  });

  it("rejects incomplete grappling state", () => {
    const { encounter } =
      createWarehouseFixture();

    expect(
      EncounterCombatStateSchema.safeParse({
        ...encounter.combat,
        grappling: {},
      }).success,
    ).toBe(false);
  });

  it("rejects missing current-turn fields", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      EncounterCombatStateSchema.safeParse({
        ...encounter.combat,
        currentTurn: {
          id: "incomplete-turn",
        },
      }).success,
    ).toBe(false);
  });

  it("preserves state through a JSON round trip", () => {
    const { encounter } =
      createHeldActionFixture();

    const json = JSON.stringify(
      encounter.combat,
    );

    const parsed: unknown = JSON.parse(json);

    expect(
      EncounterCombatStateSchema.parse(parsed),
    ).toEqual(encounter.combat);
  });

  it("does not mutate the input", () => {
    const { encounter } =
      createCombatStateFixture();

    const before = structuredClone(
      encounter.combat,
    );

    EncounterCombatStateSchema.parse(
      encounter.combat,
    );

    expect(encounter.combat).toEqual(before);
  });

  it("separates schema validity from domain validity", () => {
    const { encounter, turn } =
      createCombatStateFixture();

    turn.movement.standard.started = true;
    turn.movement.standard.spentSquares = 100;

    // Structurally valid numeric fields.

    expect(
      EncounterCombatStateSchema.safeParse(
        encounter.combat,
      ).success,
    ).toBe(true);

    // Invalid movement budget relationship.

    expect(
      validateCombatState(encounter).valid,
    ).toBe(false);
  });
});
