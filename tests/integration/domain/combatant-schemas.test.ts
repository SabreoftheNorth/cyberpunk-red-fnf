
import { describe, expect, it } from "vitest";

import {
  createWarehouseFixture,
} from "../../../src/domain/fixtures";

import {
  createCombatantTemplate,
  createCombatantInstance,
} from "../../../src/domain/factories";

import {
  StatBlockSchema,
  StatStateSchema,
  SkillEntrySchema,
  LuckStateSchema,
  HumanityStateSchema,
  RoleStateSchema,
  HealthStateSchema,
  CriticalInjuryInstanceSchema,
  EffectDurationSchema,
  StatusEffectInstanceSchema,
  CombatantIdentitySchema,
  CombatantTemplateSchema,
  CombatantInstanceSchema,
  validateCombatant,
} from "../../../src/domain/validation";

function setup() {
  const { encounter } =
    createWarehouseFixture();

  const combatant = encounter.combatants[0]!;

  return {
    encounter,
    combatant,
  };
}

function createTestTemplate() {
  const { combatant } = setup();

  return createCombatantTemplate({
    identity: {
      name: "Test Combatant",
      handle: "Test Runner",
      age: 23,
    },

    stats: combatant.stats.base,

    maximumHP: 35,

    creationMode: "advanced",

    classification: "player-character",
  });
}

function createTestInjury() {
  return {
    id: "test-injury",
    definitionId: "test-injury-definition",
    location: "body",
    treatmentState: "untreated",
  };
}

function createTestEffect() {
  const { combatant } = setup();

  return {
    id: "test-effect",

    definitionId: "test-effect-definition",

    targetCombatantId: combatant.id,

    duration: {
      type: "indefinite",
    },

    statModifiers: [],

    skillModifiers: [],

    checkModifiers: [],
  };
}

// ==================================================
// STATISTICS
// ==================================================

describe("STAT runtime schemas", () => {
  it("accepts all ten base STATs", () => {
    const { combatant } = setup();

    expect(
      StatBlockSchema.parse(
        combatant.stats.base,
      ),
    ).toEqual(combatant.stats.base);
  });

  it("rejects missing STATs", () => {
    const { combatant } = setup();

    const { REF, ...incomplete } =
      combatant.stats.base;

    expect(REF).toBeDefined();

    expect(
      StatBlockSchema.safeParse(incomplete)
        .success,
    ).toBe(false);
  });

  it("rejects unsupported STAT keys", () => {
    const { combatant } = setup();

    expect(
      StatBlockSchema.safeParse({
        ...combatant.stats.base,
        STR: 10,
      }).success,
    ).toBe(false);
  });

  it("rejects fractional base STATs", () => {
    const { combatant } = setup();

    expect(
      StatBlockSchema.safeParse({
        ...combatant.stats.base,
        REF: 6.5,
      }).success,
    ).toBe(false);
  });

  it("rejects negative base STATs", () => {
    const { combatant } = setup();

    expect(
      StatBlockSchema.safeParse({
        ...combatant.stats.base,
        MOVE: -1,
      }).success,
    ).toBe(false);
  });

  it("accepts signed STAT modifiers", () => {
    const { combatant } = setup();

    combatant.stats.modifiers.push({
      id: "test-modifier",
      stat: "REF",
      value: -2,
      source: "test",
    });

    expect(
      StatStateSchema.parse(combatant.stats),
    ).toEqual(combatant.stats);
  });

  it("rejects modifiers for unknown STATs", () => {
    const { combatant } = setup();

    expect(
      StatStateSchema.safeParse({
        ...combatant.stats,

        modifiers: [
          {
            id: "test-modifier",
            stat: "STR",
            value: 2,
            source: "test",
          },
        ],
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// SKILLS
// ==================================================

describe("Skill runtime schemas", () => {
  it("accepts advanced skill levels", () => {
    const skill = {
      skillId: "handgun",
      mode: "level",
      level: 6,
    };

    expect(
      SkillEntrySchema.parse(skill),
    ).toEqual(skill);
  });

  it("accepts quick skill bases", () => {
    const skill = {
      skillId: "handgun",
      mode: "base",
      base: 12,
    };

    expect(
      SkillEntrySchema.parse(skill),
    ).toEqual(skill);
  });

  it("accepts specialized skills", () => {
    const skill = {
      skillId: "language",
      specialization: "Norwegian",
      mode: "level",
      level: 4,
    };

    expect(
      SkillEntrySchema.parse(skill),
    ).toEqual(skill);
  });

  it("preserves included modifier references", () => {
    const skill = {
      skillId: "handgun",
      mode: "base",
      base: 12,
      includedModifierIds: ["modifier-1"],
      referenceStatValue: 6,
    };

    expect(
      SkillEntrySchema.parse(skill),
    ).toEqual(skill);
  });

  it("rejects a level entry without a level", () => {
    expect(
      SkillEntrySchema.safeParse({
        skillId: "handgun",
        mode: "level",
      }).success,
    ).toBe(false);
  });

  it("rejects a base entry without a base", () => {
    expect(
      SkillEntrySchema.safeParse({
        skillId: "handgun",
        mode: "base",
      }).success,
    ).toBe(false);
  });

  it("rejects mixed skill representations", () => {
    expect(
      SkillEntrySchema.safeParse({
        skillId: "handgun",
        mode: "level",
        level: 6,
        base: 12,
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// CHARACTER RESOURCES
// ==================================================

describe("Character resource schemas", () => {
  it("accepts available Luck", () => {
    expect(
      LuckStateSchema.safeParse({
        available: true,
        maximum: 5,
        remaining: 2,
      }).success,
    ).toBe(true);
  });

  it("accepts unavailable Luck", () => {
    expect(
      LuckStateSchema.safeParse({
        available: false,
        maximum: 5,
        remaining: 0,
      }).success,
    ).toBe(true);
  });

  it("rejects negative remaining Luck", () => {
    expect(
      LuckStateSchema.safeParse({
        available: true,
        maximum: 5,
        remaining: -1,
      }).success,
    ).toBe(false);
  });

  it("accepts negative current Humanity", () => {
    expect(
      HumanityStateSchema.safeParse({
        maximum: 50,
        current: -5,
      }).success,
    ).toBe(true);
  });

  it("rejects negative maximum Humanity", () => {
    expect(
      HumanityStateSchema.safeParse({
        maximum: -10,
        current: 0,
      }).success,
    ).toBe(false);
  });

  it("accepts empty role state", () => {
    expect(
      RoleStateSchema.safeParse({
        roles: [],
        resources: [],
        allocations: [],
      }).success,
    ).toBe(true);
  });

  it("accepts role ranks and allocations", () => {
    const roles = {
      roles: [
        {
          roleId: "solo",
          rank: 4,
        },
      ],

      resources: [
        {
          id: "test-resource",
          roleId: "solo",
          name: "Test resource",
          current: 2,
          maximum: 4,
        },
      ],

      allocations: [
        {
          id: "test-allocation",
          roleId: "solo",
          abilityId: "test-ability",
          points: 2,
        },
      ],
    };

    expect(
      RoleStateSchema.parse(roles),
    ).toEqual(roles);
  });
});

// ==================================================
// HEALTH
// ==================================================

describe("Health runtime schemas", () => {
  it("accepts initial health state", () => {
    const { combatant } = setup();

    expect(
      HealthStateSchema.parse(
        combatant.health,
      ),
    ).toEqual(combatant.health);
  });

  it("accepts zero current HP", () => {
    const { combatant } = setup();

    combatant.health.hitPoints.current = 0;

    expect(
      HealthStateSchema.safeParse(
        combatant.health,
      ).success,
    ).toBe(true);
  });

  it("accepts negative current HP", () => {
    const { combatant } = setup();

    combatant.health.hitPoints.current = -5;

    expect(
      HealthStateSchema.safeParse(
        combatant.health,
      ).success,
    ).toBe(true);
  });

  it("rejects zero maximum HP", () => {
    const { combatant } = setup();

    combatant.health.hitPoints.maximum = 0;

    expect(
      HealthStateSchema.safeParse(
        combatant.health,
      ).success,
    ).toBe(false);
  });

  it("rejects unsupported life states", () => {
    const { combatant } = setup();

    expect(
      HealthStateSchema.safeParse({
        ...combatant.health,
        lifeState: "dying",
      }).success,
    ).toBe(false);
  });

  it("accepts recorded Death Saves", () => {
    const { combatant } = setup();

    combatant.health.deathSave.lastRoll = 3;

    combatant.health.deathSave.lastResult =
      "success";

    combatant.health.deathSave.successfulSaves =
      1;

    expect(
      HealthStateSchema.safeParse(
        combatant.health,
      ).success,
    ).toBe(true);
  });

  it("rejects negative Death Save counts", () => {
    const { combatant } = setup();

    combatant.health.deathSave.failedSaves =
      -1;

    expect(
      HealthStateSchema.safeParse(
        combatant.health,
      ).success,
    ).toBe(false);
  });

  it("accepts stabilization metadata", () => {
    const { combatant } = setup();

    combatant.health.stabilization = {
      stabilized: true,
      stabilizedAt:
        "2045-01-01T00:00:00.000Z",
      unconsciousUntilElapsedSeconds: 60,
    };

    expect(
      HealthStateSchema.safeParse(
        combatant.health,
      ).success,
    ).toBe(true);
  });
});

// ==================================================
// CRITICAL INJURIES
// ==================================================

describe("Critical injury runtime schemas", () => {
  it("accepts untreated injuries", () => {
    const injury = createTestInjury();

    expect(
      CriticalInjuryInstanceSchema.parse(
        injury,
      ),
    ).toEqual(injury);
  });

  it("accepts quick-fixed injuries", () => {
    expect(
      CriticalInjuryInstanceSchema.safeParse({
        ...createTestInjury(),

        treatmentState: "quick-fixed",

        quickFixExpiresAtElapsedSeconds: 60,
      }).success,
    ).toBe(true);
  });

  it("accepts treated injuries", () => {
    expect(
      CriticalInjuryInstanceSchema.safeParse({
        ...createTestInjury(),
        treatmentState: "treated",
      }).success,
    ).toBe(true);
  });

  it("rejects unsupported treatment states", () => {
    expect(
      CriticalInjuryInstanceSchema.safeParse({
        ...createTestInjury(),
        treatmentState: "healing",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid injury locations", () => {
    expect(
      CriticalInjuryInstanceSchema.safeParse({
        ...createTestInjury(),
        location: "arm",
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// STATUS EFFECTS
// ==================================================

describe("Status effect runtime schemas", () => {
  it("accepts indefinite duration", () => {
    expect(
      EffectDurationSchema.safeParse({
        type: "indefinite",
      }).success,
    ).toBe(true);
  });

  it("accepts elapsed-time duration", () => {
    expect(
      EffectDurationSchema.safeParse({
        type: "elapsed-time",
        expiresAtSeconds: 30,
      }).success,
    ).toBe(true);
  });

  it("accepts turn-boundary duration", () => {
    expect(
      EffectDurationSchema.safeParse({
        type: "turn-boundary",
        combatantId: "test-combatant",
        boundary: "end",
        remainingOccurrences: 1,
      }).success,
    ).toBe(true);
  });

  it("accepts event-based duration", () => {
    expect(
      EffectDurationSchema.safeParse({
        type: "until-event",
        eventType: "custom-event",
      }).success,
    ).toBe(true);
  });

  it("rejects missing duration properties", () => {
    expect(
      EffectDurationSchema.safeParse({
        type: "elapsed-time",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown duration types", () => {
    expect(
      EffectDurationSchema.safeParse({
        type: "permanent-until-tomorrow",
      }).success,
    ).toBe(false);
  });

  it("accepts a complete status effect", () => {
    const effect = createTestEffect();

    expect(
      StatusEffectInstanceSchema.parse(
        effect,
      ),
    ).toEqual(effect);
  });

  it("rejects malformed effect modifiers", () => {
    expect(
      StatusEffectInstanceSchema.safeParse({
        ...createTestEffect(),
        statModifiers: [{}],
      }).success,
    ).toBe(false);
  });
});

// ==================================================
// COMPLETE COMBATANTS
// ==================================================

describe("Complete combatant runtime schemas", () => {
  it("accepts detailed character identity", () => {
    const identity = {
      name: "Test Character",
      handle: "Runner",
      age: 23,
      gender: "Female",
      origin: "Scandinavia",
    };

    expect(
      CombatantIdentitySchema.parse(identity),
    ).toEqual(identity);
  });

  it("rejects blank character names", () => {
    expect(
      CombatantIdentitySchema.safeParse({
        name: "   ",
      }).success,
    ).toBe(false);
  });

  it("accepts a reusable combatant template", () => {
    const template = createTestTemplate();

    expect(
      CombatantTemplateSchema.parse(template),
    ).toEqual(template);
  });

  it("accepts every Warehouse combatant", () => {
    const { encounter } = setup();

    for (const combatant of encounter.combatants) {
      expect(
        CombatantInstanceSchema.parse(
          combatant,
        ),
      ).toEqual(combatant);
    }
  });

  it("accepts undeployed reserve combatants", () => {
    const { encounter } = setup();

    const combatant = createCombatantInstance(
      createTestTemplate(),
      {
        encounterId: encounter.id,
        position: null,
      },
    );

    expect(combatant.participation)
      .toBe("reserve");

    expect(
      CombatantInstanceSchema.parse(
        combatant,
      ),
    ).toEqual(combatant);
  });

  it("rejects malformed health state", () => {
    const { combatant } = setup();

    expect(
      CombatantInstanceSchema.safeParse({
        ...combatant,
        health: null,
      }).success,
    ).toBe(false);
  });

  it("rejects malformed inventory state", () => {
    const { combatant } = setup();

    expect(
      CombatantInstanceSchema.safeParse({
        ...combatant,
        inventory: "invalid",
      }).success,
    ).toBe(false);
  });

  it("rejects malformed combatant positions", () => {
    const { combatant } = setup();

    expect(
      CombatantInstanceSchema.safeParse({
        ...combatant,
        position: 42,
      }).success,
    ).toBe(false);
  });

  it("rejects template-only fields on instances", () => {
    const { combatant } = setup();

    expect(
      CombatantInstanceSchema.safeParse({
        ...combatant,
        defaultFactionId: null,
      }).success,
    ).toBe(false);
  });

  it("preserves combatants through JSON round trips", () => {
    const { combatant } = setup();

    const json = JSON.stringify(combatant);

    const parsed: unknown = JSON.parse(json);

    expect(
      CombatantInstanceSchema.parse(parsed),
    ).toEqual(combatant);
  });

  it("does not mutate combatant state", () => {
    const { combatant } = setup();

    const before = structuredClone(combatant);

    CombatantInstanceSchema.parse(combatant);

    expect(combatant).toEqual(before);
  });

  it("separates schema and domain validity", () => {
    const { encounter, combatant } = setup();

    combatant.health.hitPoints.current =
      combatant.health.hitPoints.maximum + 10;

    expect(
      CombatantInstanceSchema.safeParse(
        combatant,
      ).success,
    ).toBe(true);

    expect(
      validateCombatant(
        combatant,
        encounter.battlefield.grid.dimensions,
      ).valid,
    ).toBe(false);
  });
});
