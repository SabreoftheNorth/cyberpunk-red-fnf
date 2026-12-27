
import { describe, expect, it } from "vitest";

import type {
  StatState,
  SkillDefinition,
  SkillBlock,
  SkillModifier,
} from "../../../src/domain/models";

import {
  findSkillEntry,
  collectSkillModifiers,
  resolveSkillBase,
  getSkillBase,
  SKILL_BASE_RULE_REFERENCE,
} from "../../../src/domain/rules/skill-base";

// ==================================================
// TEST FIXTURES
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

const LANGUAGE: SkillDefinition = {
  id: "language",
  name: "Language",
  category: "education",
  stat: "INT",
  costMultiplier: 1,
  requiresSpecialization: true,
  source: {
    origin: "official",
    packId: "test-core",
  },
};

function createStats(): StatState {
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

function levelSkills(
  level = 6,
): SkillBlock {
  return [
    {
      skillId: "handgun",
      mode: "level",
      level,
    },
  ];
}

function baseSkills(
  base = 14,
  referenceStatValue = 8,
): SkillBlock {
  return [
    {
      skillId: "handgun",
      mode: "base",
      base,
      referenceStatValue,
    },
  ];
}

function createModifier(
  id: string,
  value: number,
  skillId = "handgun",
): SkillModifier {
  return {
    id,
    skillId,
    value,
    source: "test",
  };
}

// ==================================================
// SKILL LOOKUP — 5 TESTS
// ==================================================

describe("Skill entry lookup", () => {
  it("finds a trained skill", () => {
    expect(
      findSkillEntry(levelSkills(), "handgun"),
    ).toEqual({
      skillId: "handgun",
      mode: "level",
      level: 6,
    });
  });

  it("returns undefined for a missing skill", () => {
    expect(
      findSkillEntry([], "handgun"),
    ).toBeUndefined();
  });

  it("rejects duplicate skill entries", () => {
    expect(() =>
      findSkillEntry(
        [...levelSkills(), ...levelSkills()],
        "handgun",
      ),
    ).toThrow("Duplicate skill entry");
  });

  it("finds the correct specialization", () => {
    const skills: SkillBlock = [
      {
        skillId: "language",
        specialization: "English",
        mode: "level",
        level: 4,
      },
      {
        skillId: "language",
        specialization: "Japanese",
        mode: "level",
        level: 6,
      },
    ];

    expect(
      findSkillEntry(
        skills,
        "language",
        "Japanese",
      ),
    ).toEqual(skills[1]);
  });

  it("does not substitute another specialization", () => {
    const skills: SkillBlock = [
      {
        skillId: "language",
        specialization: "English",
        mode: "level",
        level: 4,
      },
    ];

    expect(
      findSkillEntry(
        skills,
        "language",
        "Japanese",
      ),
    ).toBeUndefined();
  });
});

// ==================================================
// ADVANCED CHARACTER — 8 TESTS
// ==================================================

describe("Advanced Skill Base calculations", () => {
  it("adds STAT and Skill Level", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(),
      ),
    ).toBe(14);
  });

  it("uses the associated STAT", () => {
    expect(
      getSkillBase(
        LANGUAGE,
        createStats(),
        [
          {
            skillId: "language",
            specialization: "English",
            mode: "level",
            level: 4,
          },
        ],
        { specialization: "English" },
      ),
    ).toBe(10);
  });

  it("uses effective rather than original STAT", () => {
    const stats = createStats();

    stats.modifiers.push({
      id: "armor-ref",
      stat: "REF",
      value: -2,
      source: "armor",
    });

    expect(
      getSkillBase(
        HANDGUN,
        stats,
        levelSkills(),
      ),
    ).toBe(12);
  });

  it("supports positive STAT modifiers", () => {
    const stats = createStats();

    stats.modifiers.push({
      id: "ref-bonus",
      stat: "REF",
      value: 2,
      source: "test",
    });

    expect(
      getSkillBase(
        HANDGUN,
        stats,
        levelSkills(),
      ),
    ).toBe(16);
  });

  it("supports a zero Skill Level", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(0),
      ),
    ).toBe(8);
  });

  it("preserves the calculation breakdown", () => {
    const result = resolveSkillBase(
      HANDGUN,
      createStats(),
      levelSkills(),
    );

    expect(result.mode).toBe("level");
    expect(result.stat).toBe("REF");
    expect(result.skillLevel).toBe(6);
    expect(result.recordedBase).toBeNull();
    expect(result.baseBeforeModifiers).toBe(14);
    expect(result.finalBase).toBe(14);
  });

  it("rejects negative Skill Levels", () => {
    expect(() =>
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(-1),
      ),
    ).toThrow(RangeError);
  });

  it("rejects fractional Skill Levels", () => {
    expect(() =>
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(2.5),
      ),
    ).toThrow(RangeError);
  });
});

// ==================================================
// UNTRAINED SKILLS — 4 TESTS
// ==================================================

describe("Untrained skills", () => {
  it("uses the associated STAT alone", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        [],
      ),
    ).toBe(8);
  });

  it("reports untrained mode", () => {
    const result = resolveSkillBase(
      HANDGUN,
      createStats(),
      [],
    );

    expect(result.mode).toBe("untrained");
    expect(result.skillLevel).toBe(0);
  });

  it("uses modified STAT for untrained checks", () => {
    const stats = createStats();

    stats.modifiers.push({
      id: "penalty",
      stat: "REF",
      value: -2,
      source: "test",
    });

    expect(
      getSkillBase(HANDGUN, stats, []),
    ).toBe(6);
  });

  it("treats missing specialization as untrained", () => {
    const skills: SkillBlock = [
      {
        skillId: "language",
        specialization: "English",
        mode: "level",
        level: 6,
      },
    ];

    const result = resolveSkillBase(
      LANGUAGE,
      createStats(),
      skills,
      { specialization: "Japanese" },
    );

    expect(result.mode).toBe("untrained");
    expect(result.finalBase).toBe(6);
  });
});

// ==================================================
// PRECALCULATED BASES — 9 TESTS
// ==================================================

describe("Precalculated NPC Skill Bases", () => {
  it("does not add STAT twice", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        baseSkills(),
      ),
    ).toBe(14);
  });

  it("adjusts the base after a STAT penalty", () => {
    const stats = createStats();

    stats.modifiers.push({
      id: "armor",
      stat: "REF",
      value: -2,
      source: "armor",
    });

    expect(
      getSkillBase(
        HANDGUN,
        stats,
        baseSkills(),
      ),
    ).toBe(12);
  });

  it("adjusts the base after a STAT increase", () => {
    const stats = createStats();

    stats.modifiers.push({
      id: "bonus",
      stat: "REF",
      value: 2,
      source: "test",
    });

    expect(
      getSkillBase(
        HANDGUN,
        stats,
        baseSkills(),
      ),
    ).toBe(16);
  });

  it("uses an explicitly recorded reference STAT", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        baseSkills(12, 6),
      ),
    ).toBe(14);
  });

  it("defaults missing reference to original STAT", () => {
    const skills: SkillBlock = [
      {
        skillId: "handgun",
        mode: "base",
        base: 14,
      },
    ];

    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        skills,
      ),
    ).toBe(14);
  });

  it("preserves unknown Skill Level as null", () => {
    const result = resolveSkillBase(
      HANDGUN,
      createStats(),
      baseSkills(),
    );

    expect(result.mode).toBe("base");
    expect(result.skillLevel).toBeNull();
    expect(result.recordedBase).toBe(14);
    expect(result.referenceStatValue).toBe(8);
  });

  it("records the STAT adjustment separately", () => {
    const result = resolveSkillBase(
      HANDGUN,
      createStats(),
      baseSkills(12, 6),
    );

    expect(result.statAdjustment).toBe(2);
    expect(result.baseBeforeModifiers).toBe(14);
  });

  it("rejects fractional recorded bases", () => {
    expect(() =>
      getSkillBase(
        HANDGUN,
        createStats(),
        baseSkills(12.5),
      ),
    ).toThrow(RangeError);
  });

  it("rejects invalid reference STAT values", () => {
    expect(() =>
      getSkillBase(
        HANDGUN,
        createStats(),
        baseSkills(14, NaN),
      ),
    ).toThrow(RangeError);
  });
});

// ==================================================
// SKILL MODIFIERS — 9 TESTS
// ==================================================

describe("Skill modifiers", () => {
  it("applies positive skill modifiers", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(),
        {
          skillModifiers: [
            createModifier("bonus", 2),
          ],
        },
      ),
    ).toBe(16);
  });

  it("applies negative skill modifiers", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(),
        {
          skillModifiers: [
            createModifier("penalty", -2),
          ],
        },
      ),
    ).toBe(12);
  });

  it("ignores unrelated skill modifiers", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(),
        {
          skillModifiers: [
            createModifier("bonus", 2, "evasion"),
          ],
        },
      ),
    ).toBe(14);
  });

  it("combines stored and additional modifiers", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(),
        {
          skillModifiers: [
            createModifier("stored", 2),
          ],
          additionalSkillModifiers: [
            createModifier("temporary", -1),
          ],
        },
      ),
    ).toBe(15);
  });

  it("rejects duplicate applicable modifiers", () => {
    expect(() =>
      collectSkillModifiers(
        "handgun",
        undefined,
        [
          createModifier("duplicate", 1),
          createModifier("duplicate", 1),
        ],
      ),
    ).toThrow("Duplicate skill modifier ID");
  });

  it("rejects empty modifier IDs", () => {
    expect(() =>
      collectSkillModifiers(
        "handgun",
        undefined,
        [createModifier(" ", 1)],
      ),
    ).toThrow("Skill modifier ID cannot be empty");
  });

  it("rejects fractional modifiers", () => {
    expect(() =>
      collectSkillModifiers(
        "handgun",
        undefined,
        [createModifier("invalid", 1.5)],
      ),
    ).toThrow(RangeError);
  });

  it("preserves modifier order", () => {
    const modifiers = collectSkillModifiers(
      "handgun",
      undefined,
      [
        createModifier("first", 1),
        createModifier("second", -2),
      ],
    );

    expect(modifiers.map((modifier) => modifier.id))
      .toEqual(["first", "second"]);
  });

  it("supports specialization-specific modifiers", () => {
    const modifiers = collectSkillModifiers(
      "language",
      "English",
      [
        createModifier("general", 1, "language"),
        {
          ...createModifier("english", 2, "language"),
          specialization: "English",
        },
        {
          ...createModifier("japanese", 3, "language"),
          specialization: "Japanese",
        },
      ],
    );

    expect(modifiers.map((modifier) => modifier.id))
      .toEqual(["general", "english"]);
  });
});

// ==================================================
// INCLUDED MODIFIERS — 5 TESTS
// ==================================================

describe("Previously included modifiers", () => {
  function includedSkills(): SkillBlock {
    return [
      {
        skillId: "handgun",
        mode: "base",
        base: 14,
        referenceStatValue: 8,
        includedModifierIds: ["cyberware"],
      },
    ];
  }

  it("does not apply an included modifier twice", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        includedSkills(),
        {
          skillModifiers: [
            createModifier("cyberware", 2),
          ],
        },
      ),
    ).toBe(14);
  });

  it("still applies newly introduced modifiers", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        includedSkills(),
        {
          skillModifiers: [
            createModifier("cyberware", 2),
            createModifier("new-bonus", 1),
          ],
        },
      ),
    ).toBe(15);
  });

  it("records excluded modifier IDs", () => {
    const result = resolveSkillBase(
      HANDGUN,
      createStats(),
      includedSkills(),
      {
        skillModifiers: [
          createModifier("cyberware", 2),
        ],
      },
    );

    expect(result.excludedModifierIds)
      .toEqual(["cyberware"]);

    expect(result.appliedModifiers)
      .toEqual([]);
  });

  it("preserves the recorded base without live modifiers", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        includedSkills(),
      ),
    ).toBe(14);
  });

  it("rejects empty included modifier IDs", () => {
    const skills: SkillBlock = [
      {
        skillId: "handgun",
        mode: "base",
        base: 14,
        includedModifierIds: [""],
      },
    ];

    expect(() =>
      getSkillBase(
        HANDGUN,
        createStats(),
        skills,
      ),
    ).toThrow("Included modifier ID cannot be empty");
  });
});

// ==================================================
// SPECIALIZATION VALIDATION — 3 TESTS
// ==================================================

describe("Specialization validation", () => {
  it("requires specialization when applicable", () => {
    expect(() =>
      getSkillBase(
        LANGUAGE,
        createStats(),
        [],
      ),
    ).toThrow("requires a specialization");
  });

  it("rejects blank specializations", () => {
    expect(() =>
      getSkillBase(
        LANGUAGE,
        createStats(),
        [],
        { specialization: " " },
      ),
    ).toThrow("requires a specialization");
  });

  it("rejects specialization for ordinary skills", () => {
    expect(() =>
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(),
        { specialization: "Pistol" },
      ),
    ).toThrow("does not use specializations");
  });
});

// ==================================================
// INTEGRATION AND IMMUTABILITY — 7 TESTS
// ==================================================

describe("Skill Base integration", () => {
  it("combines effective STAT and skill modifiers", () => {
    const stats = createStats();

    stats.modifiers.push({
      id: "armor",
      stat: "REF",
      value: -2,
      source: "armor",
    });

    expect(
      getSkillBase(
        HANDGUN,
        stats,
        levelSkills(),
        {
          skillModifiers: [
            createModifier("bonus", 1),
          ],
        },
      ),
    ).toBe(13);
  });

  it("passes explicit STAT limits to the resolver", () => {
    const stats = createStats();

    stats.modifiers.push({
      id: "penalty",
      stat: "REF",
      value: -10,
      source: "test",
    });

    expect(
      getSkillBase(
        HANDGUN,
        stats,
        levelSkills(),
        {
          statOptions: {
            minimum: 0,
          },
        },
      ),
    ).toBe(6);
  });

  it("does not impose a maximum Skill Base", () => {
    expect(
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(10),
        {
          skillModifiers: [
            createModifier("bonus", 5),
          ],
        },
      ),
    ).toBe(23);
  });

  it("rejects unsafe arithmetic results", () => {
    expect(() =>
      getSkillBase(
        HANDGUN,
        createStats(),
        levelSkills(Number.MAX_SAFE_INTEGER),
      ),
    ).toThrow(RangeError);
  });

  it("does not mutate input data", () => {
    const stats = createStats();
    const skills = levelSkills();

    const originalStats = structuredClone(stats);
    const originalSkills = structuredClone(skills);

    resolveSkillBase(HANDGUN, stats, skills);

    expect(stats).toEqual(originalStats);
    expect(skills).toEqual(originalSkills);
  });

  it("returns independent modifier objects", () => {
    const modifier = createModifier("bonus", 2);

    const result = resolveSkillBase(
      HANDGUN,
      createStats(),
      levelSkills(),
      { skillModifiers: [modifier] },
    );

    result.appliedModifiers[0]!.value = 99;

    expect(modifier.value).toBe(2);
  });

  it("references the relevant rulebook pages", () => {
    expect(SKILL_BASE_RULE_REFERENCE.pages)
      .toEqual([128, 130, 412]);
  });
});
