
import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type {
  SkillDefinition,
  SkillBlock,
  StatState,
  RuleMode,
} from "../../../src/domain/models";

import {
  DiceEngine,
  SequenceRandomSource,
} from "../../../src/domain/dice";

import {
  resolveSkillBase,
} from "../../../src/domain/rules/skill-base";

import {
  resolveCheckModifiers,
} from "../../../src/domain/rules/check-modifiers";

import {
  createSituationalModifier,
} from "../../../src/domain/rules/situational-modifiers";

import {
  createAutomaticCheckDice,
  createManualCheckDice,
} from "../../../src/domain/rules/check-dice";

import {
  executeDifficultySkillCheck,
  executeOpposedSkillCheck,
  type PreparedSkillCheck,
  type SkillCheckAuthorization,
} from "../../../src/domain/rules/skill-check-pipeline";

import type {
  RuleViolation,
} from "../../../src/domain/rules/enforcement-types";

import {
  resetLuckForSession,
} from "../../../src/domain/rules/luck";

// ==================================================
// SYNTHETIC FIXTURES
// ==================================================

const HANDGUN: SkillDefinition = {
  id: "handgun",

  name: "Handgun",

  category: "ranged-weapon",

  stat: "REF",

  costMultiplier: 1,

  requiresSpecialization: false,

  source: {
    origin: "official",
    packId: "test-core",
  },
};

const SKILLS: SkillBlock = [
  {
    skillId: "handgun",
    mode: "level",
    level: 6,
  },
];

function stats(): StatState {
  return {
    base: {
      INT: 6,
      REF: 8,
      DEX: 7,
      TECH: 5,
      COOL: 6,
      WILL: 6,
      LUCK: 3,
      MOVE: 7,
      BODY: 5,
      EMP: 6,
    },

    modifiers: [],
  };
}

function participant(
  pointsToSpend = 0,

  remaining = 3,

  statState = stats(),

  skills = SKILLS,
): PreparedSkillCheck {
  return {
    skillBase: resolveSkillBase(
      HANDGUN,
      statState,
      skills,
    ),

    modifiers: resolveCheckModifiers(
      {
        kind: "ranged-attack",
        isAction: true,
      },

      [
        createSituationalModifier(
          "extreme-stress",
        ),
      ],
    ),

    luck: {
      available: true,
      maximum: 3,
      remaining,
    },

    pointsToSpend,
  };
}

function authorization(
  mode: RuleMode = "assisted",

  violations: RuleViolation[] = [],
): SkillCheckAuthorization {
  return {
    context: {
      mode,
      actionId: "integration-check",
      stateRevision: 1,
    },

    violations,
  };
}

function gameplayViolation():
  RuleViolation {
  return {
    id: "gameplay-test",

    code: "TEST_GAMEPLAY",

    category: "gameplay",

    message: "Synthetic gameplay restriction.",

    overrideable: true,
  };
}

function automatic(...rolls: number[]) {
  return createAutomaticCheckDice(
    new DiceEngine(
      new SequenceRandomSource(rolls),
    ),
  );
}

// ==================================================
// COMPLETE FIXED DV CHECKS — 10 TESTS
// ==================================================

describe("Complete fixed DV Skill Checks", () => {
  it("combines every numerical component", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(2),

      dv: 17,

      dice: automatic(4),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.check).toEqual({
      base: 14,
      modifierTotal: -2,
      adjustedBase: 12,
      diceContribution: 4,
      luckBonus: 2,
      total: 18,
    });

    expect(result.resolution.success).toBe(true);

    expect(result.resolution.margin).toBe(1);

    expect(result.expenditure.nextState.remaining)
      .toBe(1);
  });

  it("fails when the total equals the DV", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(1),

      dv: 17,

      dice: automatic(4),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.success).toBe(false);

    expect(result.resolution.tied).toBe(true);
  });

  it("preserves full Critical Success provenance", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(1),

      dv: 21,

      dice: automatic(10, 7),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.dice.roll).toEqual({
      initialRoll: 10,

      additionalRoll: 7,

      adjustment: 7,

      total: 17,

      classification: "critical-success",
    });

    expect(result.resolution.check.total).toBe(30);
  });

  it("preserves full Critical Failure provenance", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(2),

      dv: 9,

      dice: automatic(1, 6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.dice.roll.total).toBe(-5);

    expect(result.resolution.check.total).toBe(9);

    expect(result.resolution.success).toBe(false);
  });

  it("does not guarantee success on a natural ten", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(),

      dv: 29,

      dice: automatic(10, 1),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.success).toBe(false);
  });

  it("allows success despite a natural one", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(3),

      dv: 9,

      dice: automatic(1, 1),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.success).toBe(true);

    expect(result.dice.roll.classification)
      .toBe("critical-failure");
  });

  it("supports manual dice", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(),

      dv: 15,

      dice: createManualCheckDice(
        () => ({
          initialRoll: 6,
        }),
      ),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.dice.source).toBe("manual");

    expect(result.resolution.check.total).toBe(18);
  });

  it("applies effective STAT modifiers", () => {
    const state = stats();

    state.modifiers.push({
      id: "synthetic-ref-penalty",

      stat: "REF",

      value: -2,

      source: "integration-test",
    });

    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(0, 3, state),

      dv: 15,

      dice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.check.base).toBe(12);

    expect(result.resolution.check.total).toBe(16);
  });

  it("supports untrained Skill Checks", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(
        0,
        3,
        stats(),
        [],
      ),

      dv: 9,

      dice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.check.base).toBe(8);

    expect(result.resolution.check.total).toBe(12);
  });

  it("does not double-count a recorded Skill Base", () => {
    const skills: SkillBlock = [
      {
        skillId: "handgun",

        mode: "base",

        base: 14,

        referenceStatValue: 8,
      },
    ];

    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(
        0,
        3,
        stats(),
        skills,
      ),

      dv: 15,

      dice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.check.base).toBe(14);

    expect(result.resolution.check.total).toBe(18);
  });
});

// ==================================================
// ENFORCEMENT INTEGRATION — 10 TESTS
// ==================================================

describe("Skill Check enforcement integration", () => {
  it.each<RuleMode>([
    "strict",
    "assisted",
    "sandbox",
  ])("executes legal checks in %s mode", (mode) => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(mode),

      participant: participant(),

      dv: 15,

      dice: automatic(6),
    });

    expect(result.executed).toBe(true);
  });

  it("blocks Strict violations before rolling", () => {
    const dice = vi.fn(automatic(6));

    const result = executeDifficultySkillCheck({
      authorization: authorization(
        "strict",
        [gameplayViolation()],
      ),

      participant: participant(2),

      dv: 15,

      dice,
    });

    expect(result).toMatchObject({
      executed: false,

      stage: "enforcement",
    });

    expect(dice).not.toHaveBeenCalled();
  });

  it("requires Assisted approval before rolling", () => {
    const dice = vi.fn(automatic(6));

    const result = executeDifficultySkillCheck({
      authorization: authorization(
        "assisted",
        [gameplayViolation()],
      ),

      participant: participant(),

      dv: 15,

      dice,
    });

    expect(result).toMatchObject({
      executed: false,

      stage: "enforcement",

      decision: {
        status: "requires-override",
      },
    });

    expect(dice).not.toHaveBeenCalled();
  });

  it("executes an approved Assisted exception", () => {
    const auth = authorization(
      "assisted",
      [gameplayViolation()],
    );

    auth.override = {
      actionId: "integration-check",

      stateRevision: 1,

      violationIds: ["gameplay-test"],

      reason: "Synthetic GM exception.",
    };

    const result = executeDifficultySkillCheck({
      authorization: auth,

      participant: participant(),

      dv: 15,

      dice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(
      result.decision.overrideRecord
        ?.authorization,
    ).toBe("explicit-override");
  });

  it("records Sandbox exceptions", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(
        "sandbox",
        [gameplayViolation()],
      ),

      participant: participant(),

      dv: 15,

      dice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(
      result.decision.overrideRecord
        ?.authorization,
    ).toBe("sandbox-policy");
  });

  it("blocks integrity errors in Sandbox", () => {
    const dice = vi.fn(automatic(6));

    const result = executeDifficultySkillCheck({
      authorization: authorization(
        "sandbox",
        [
          {
            ...gameplayViolation(),

            category: "integrity",
          },
        ],
      ),

      participant: participant(),

      dv: 15,

      dice,
    });

    expect(result.executed).toBe(false);

    expect(dice).not.toHaveBeenCalled();
  });

  it("rejects stale override approvals", () => {
    const auth = authorization(
      "assisted",
      [gameplayViolation()],
    );

    auth.override = {
      actionId: "integration-check",

      stateRevision: 0,

      violationIds: ["gameplay-test"],

      reason: "Outdated approval.",
    };

    const dice = vi.fn(automatic(6));

    const result = executeDifficultySkillCheck({
      authorization: auth,

      participant: participant(),

      dv: 15,

      dice,
    });

    expect(result).toMatchObject({
      executed: false,

      stage: "enforcement",

      overrideFailure: {
        reason: "stale-revision",
      },
    });

    expect(dice).not.toHaveBeenCalled();
  });

  it("blocks configuration violations", () => {
    const dice = vi.fn(automatic(6));

    const result = executeDifficultySkillCheck({
      authorization: authorization(
        "sandbox",
        [
          {
            ...gameplayViolation(),

            category: "configuration",
          },
        ],
      ),

      participant: participant(),

      dv: 15,

      dice,
    });

    expect(result.executed).toBe(false);

    expect(dice).not.toHaveBeenCalled();
  });
});

// ==================================================
// LUCK LIFECYCLE — 6 TESTS
// ==================================================

describe("Integrated LUCK lifecycle", () => {
  it("rejects overspending before rolling", () => {
    const dice = vi.fn(automatic(6));

    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(4),

      dv: 15,

      dice,
    });

    expect(result).toMatchObject({
      executed: false,

      stage: "luck",

      failure: {
        reason: "insufficient-luck",
      },
    });

    expect(dice).not.toHaveBeenCalled();
  });

  it("supports NPCs without LUCK", () => {
    const actor = participant();

    actor.luck.available = false;

    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: actor,

      dv: 15,

      dice: automatic(6),
    });

    expect(result.executed).toBe(true);
  });

  it("rejects unavailable NPC LUCK", () => {
    const actor = participant(1);

    actor.luck.available = false;

    const dice = vi.fn(automatic(6));

    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: actor,

      dv: 15,

      dice,
    });

    expect(result).toMatchObject({
      executed: false,

      stage: "luck",

      failure: {
        reason: "luck-unavailable",
      },
    });

    expect(dice).not.toHaveBeenCalled();
  });

  it("spends LUCK on failed checks", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(2),

      dv: 29,

      dice: automatic(4),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.success).toBe(false);

    expect(result.expenditure.nextState.remaining)
      .toBe(1);
  });

  it("supports sequential LUCK expenditure", () => {
    const actor = participant(2);

    const first = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: actor,

      dv: 15,

      dice: automatic(6),
    });

    if (!first.executed) {
      throw new Error("Expected execution.");
    }

    const second = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: {
        ...actor,

        luck: first.expenditure.nextState,

        pointsToSpend: 1,
      },

      dv: 15,

      dice: automatic(6),
    });

    if (!second.executed) {
      throw new Error("Expected execution.");
    }

    expect(second.expenditure.nextState.remaining)
      .toBe(0);
  });

  it("supports explicit session replenishment", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(3),

      dv: 15,

      dice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    const restored = resetLuckForSession(
      result.expenditure.nextState,
    );

    expect(restored.remaining).toBe(3);
  });
});

// ==================================================
// OPPOSED CHECKS — 8 TESTS
// ==================================================

describe("Complete opposed Skill Checks", () => {
  it("resolves independent participant totals", () => {
    const result = executeOpposedSkillCheck({
      authorization: authorization(),

      attacker: participant(2),

      defender: participant(1),

      attackerDice: automatic(6),

      defenderDice: automatic(4),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.attacker.total).toBe(20);

    expect(result.resolution.defender.total).toBe(17);

    expect(result.resolution.margin).toBe(3);

    expect(result.resolution.winner).toBe("attacker");
  });

  it("awards ties to the defender", () => {
    const result = executeOpposedSkillCheck({
      authorization: authorization(),

      attacker: participant(1),

      defender: participant(1),

      attackerDice: automatic(6),

      defenderDice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.resolution.tied).toBe(true);

    expect(result.resolution.winner).toBe("defender");
  });

  it("supports mixed manual and automatic dice", () => {
    const result = executeOpposedSkillCheck({
      authorization: authorization(),

      attacker: participant(),

      defender: participant(),

      attackerDice: automatic(6),

      defenderDice: createManualCheckDice(
        () => ({
          initialRoll: 8,
        }),
      ),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.attackerDice.source)
      .toBe("automatic");

    expect(result.defenderDice.source)
      .toBe("manual");

    expect(result.resolution.winner)
      .toBe("defender");
  });

  it("preserves critical rolls on both sides", () => {
    const result = executeOpposedSkillCheck({
      authorization: authorization(),

      attacker: participant(),

      defender: participant(),

      attackerDice: automatic(10, 7),

      defenderDice: automatic(1, 6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(result.attackerDice.roll.total).toBe(17);

    expect(result.defenderDice.roll.total).toBe(-5);

    expect(result.resolution.margin).toBe(22);
  });

  it("validates attacker LUCK before either roll", () => {
    const attackerDice = vi.fn(automatic(6));

    const defenderDice = vi.fn(automatic(6));

    const result = executeOpposedSkillCheck({
      authorization: authorization(),

      attacker: participant(4),

      defender: participant(),

      attackerDice,

      defenderDice,
    });

    expect(result).toMatchObject({
      executed: false,

      stage: "luck",

      participant: "attacker",
    });

    expect(attackerDice).not.toHaveBeenCalled();

    expect(defenderDice).not.toHaveBeenCalled();
  });

  it("validates defender LUCK before either roll", () => {
    const attackerDice = vi.fn(automatic(6));

    const defenderDice = vi.fn(automatic(6));

    const result = executeOpposedSkillCheck({
      authorization: authorization(),

      attacker: participant(),

      defender: participant(4),

      attackerDice,

      defenderDice,
    });

    expect(result).toMatchObject({
      executed: false,

      stage: "luck",

      participant: "defender",
    });

    expect(attackerDice).not.toHaveBeenCalled();

    expect(defenderDice).not.toHaveBeenCalled();
  });

  it("blocks both rolls on enforcement failure", () => {
    const attackerDice = vi.fn(automatic(6));

    const defenderDice = vi.fn(automatic(6));

    const result = executeOpposedSkillCheck({
      authorization: authorization(
        "strict",
        [gameplayViolation()],
      ),

      attacker: participant(),

      defender: participant(),

      attackerDice,

      defenderDice,
    });

    expect(result.executed).toBe(false);

    expect(attackerDice).not.toHaveBeenCalled();

    expect(defenderDice).not.toHaveBeenCalled();
  });

  it("returns independent LUCK state transitions", () => {
    const result = executeOpposedSkillCheck({
      authorization: authorization(),

      attacker: participant(2),

      defender: participant(1),

      attackerDice: automatic(6),

      defenderDice: automatic(6),
    });

    if (!result.executed) {
      throw new Error("Expected execution.");
    }

    expect(
      result.attackerExpenditure.nextState.remaining,
    ).toBe(1);

    expect(
      result.defenderExpenditure.nextState.remaining,
    ).toBe(2);
  });
});

// ==================================================
// REGRESSION AND IMMUTABILITY — 5 TESTS
// ==================================================

describe("Rules pipeline regression protection", () => {
  it("does not mutate a prepared participant", () => {
    const actor = participant(2);

    const original = structuredClone(actor);

    executeDifficultySkillCheck({
      authorization: authorization(),

      participant: actor,

      dv: 15,

      dice: automatic(6),
    });

    expect(actor).toEqual(original);
  });

  it("does not mutate authorization input", () => {
    const auth = authorization(
      "sandbox",
      [gameplayViolation()],
    );

    const original = structuredClone(auth);

    executeDifficultySkillCheck({
      authorization: auth,

      participant: participant(),

      dv: 15,

      dice: automatic(6),
    });

    expect(auth).toEqual(original);
  });

  it("produces deterministic results", () => {
    const execute = () =>
      executeDifficultySkillCheck({
        authorization: authorization(),

        participant: participant(2),

        dv: 17,

        dice: automatic(10, 5),
      });

    expect(execute()).toEqual(execute());
  });

  it("produces serializable execution results", () => {
    const result = executeDifficultySkillCheck({
      authorization: authorization(),

      participant: participant(2),

      dv: 17,

      dice: automatic(6),
    });

    expect(
      JSON.parse(JSON.stringify(result)),
    ).toEqual(result);
  });

  it("rejects inconsistent dice provenance", () => {
    expect(() =>
      executeDifficultySkillCheck({
        authorization: authorization(),

        participant: participant(),

        dv: 15,

        dice: () => ({
          source: "manual",

          roll: {
            initialRoll: 6,

            additionalRoll: null,

            adjustment: 0,

            classification: "normal",

            total: 20,
          },
        }),
      }),
    ).toThrow("Inconsistent");
  });
});
