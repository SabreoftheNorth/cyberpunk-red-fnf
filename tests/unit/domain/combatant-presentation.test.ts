
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  getCombatantInitials,
  getCombatantHealthTone,
  resolveFactionPresentation,
  formatStateLabel,
  type FactionPresentationMap,
} from "../../../src/features/combatants/presentation";

const factions: FactionPresentationMap = {
  edgerunners: {
    name: "Edgerunners",
    tone: "friendly",
  },

  security: {
    name: "Security",
    tone: "hostile",
  },
};

describe("Combatant initials", () => {
  it("supports Vilde's Norwegian surname", () => {
    expect(
      getCombatantInitials("Vilde Østenstad"),
    ).toBe("VØ");
  });

  it("supports multiple names", () => {
    expect(
      getCombatantInitials("Luna Maria Zamora"),
    ).toBe("LZ");
  });

  it("supports guard identifiers", () => {
    expect(
      getCombatantInitials("Guard A"),
    ).toBe("GA");
  });

  it("supports single-word names", () => {
    expect(
      getCombatantInitials("Rogue"),
    ).toBe("RO");
  });

  it("supports one-character names", () => {
    expect(
      getCombatantInitials("V"),
    ).toBe("V");
  });

  it("normalizes surrounding whitespace", () => {
    expect(
      getCombatantInitials("  Luna   Zamora  "),
    ).toBe("LZ");
  });

  it("handles an empty name", () => {
    expect(
      getCombatantInitials(""),
    ).toBe("?");
  });

  it("handles whitespace-only names", () => {
    expect(
      getCombatantInitials("   "),
    ).toBe("?");
  });
});

describe("Faction presentation", () => {
  it("resolves friendly factions", () => {
    expect(
      resolveFactionPresentation(
        "edgerunners",
        factions,
      ),
    ).toEqual({
      name: "Edgerunners",
      tone: "friendly",
    });
  });

  it("resolves hostile factions", () => {
    expect(
      resolveFactionPresentation(
        "security",
        factions,
      ),
    ).toEqual({
      name: "Security",
      tone: "hostile",
    });
  });

  it("handles unaffiliated combatants", () => {
    expect(
      resolveFactionPresentation(null, factions),
    ).toEqual({
      name: "Unaffiliated",
      tone: "neutral",
    });
  });

  it("handles unknown factions", () => {
    expect(
      resolveFactionPresentation(
        "unknown",
        factions,
      ),
    ).toEqual({
      name: "Unknown faction",
      tone: "neutral",
    });
  });

  it("does not resolve inherited properties", () => {
    expect(
      resolveFactionPresentation(
        "constructor",
        factions,
      ),
    ).toEqual({
      name: "Unknown faction",
      tone: "neutral",
    });
  });

  it("supports an empty faction map", () => {
    expect(
      resolveFactionPresentation(
        "security",
        {},
      ).tone,
    ).toBe("neutral");
  });
});

describe("State labels", () => {
  it("formats single-word states", () => {
    expect(
      formatStateLabel("deployed"),
    ).toBe("Deployed");
  });

  it("formats hyphenated states", () => {
    expect(
      formatStateLabel("non-player-character"),
    ).toBe("Non Player Character");
  });

  it("formats an empty state", () => {
    expect(formatStateLabel("")).toBe("");
  });
});

describe("Health presentation", () => {
  it("uses success for full HP", () => {
    const { actor } = createCombatStateFixture();

    expect(
      getCombatantHealthTone(actor),
    ).toBe("success");
  });

  it("uses warning for depleted positive HP", () => {
    const { actor } = createCombatStateFixture();

    actor.health.hitPoints.current = 20;

    expect(
      getCombatantHealthTone(actor),
    ).toBe("warning");
  });

  it("uses danger for zero HP", () => {
    const { actor } = createCombatStateFixture();

    actor.health.hitPoints.current = 0;

    expect(
      getCombatantHealthTone(actor),
    ).toBe("danger");
  });

  it("uses danger for negative HP", () => {
    const { actor } = createCombatStateFixture();

    actor.health.hitPoints.current = -5;

    expect(
      getCombatantHealthTone(actor),
    ).toBe("danger");
  });

  it("uses danger for dead combatants", () => {
    const { actor } = createCombatStateFixture();

    actor.health.lifeState = "dead";

    expect(
      getCombatantHealthTone(actor),
    ).toBe("danger");
  });

  it("does not mutate the combatant", () => {
    const { actor } = createCombatStateFixture();

    const before = structuredClone(actor);

    getCombatantHealthTone(actor);

    expect(actor).toEqual(before);
  });
});
