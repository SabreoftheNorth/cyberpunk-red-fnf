
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  CombatLogEntry,
} from "../../../src/domain/models";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  LOG_CATEGORIES,
  LOG_SEVERITIES,
  createEmptyLogFilter,
  filterCombatLog,
} from "../../../src/features/combat-log/log-presentation";

import {
  createPreviewLog,
} from "../../../src/features/combat-log/preview-log";

function createEntries(): CombatLogEntry[] {
  const base = {
    encounterId: "test-encounter",
    turnId: null,
    createdAt: "2045-01-01T00:00:00.000Z",
  };

  return [
    {
      ...base,
      id: "log-3",
      sequence: 3,
      roundNumber: 2,
      category: "damage",
      severity: "danger",
      actorId: "actor-a",
      targetIds: ["actor-b"],
      message: "Damage recorded.",
      details: ["Test detail: armor interaction."],
    },
    {
      ...base,
      id: "log-1",
      sequence: 1,
      roundNumber: 1,
      category: "system",
      severity: "success",
      targetIds: [],
      message: "Encounter loaded.",
    },
    {
      ...base,
      id: "log-2",
      sequence: 2,
      roundNumber: 1,
      category: "movement",
      severity: "info",
      actorId: "actor-b",
      targetIds: [],
      message: "Movement recorded.",
    },
  ];
}

describe("Combat log configuration", () => {
  it("supports all seventeen categories", () => {
    expect(LOG_CATEGORIES).toHaveLength(17);
  });

  it("supports all four severities", () => {
    expect(LOG_SEVERITIES).toHaveLength(4);
  });

  it("creates independent empty filters", () => {
    const first = createEmptyLogFilter();
    const second = createEmptyLogFilter();

    first.categories.push("system");

    expect(second.categories).toEqual([]);
  });
});

describe("Combat log filtering", () => {
  it("returns all entries in sequence order", () => {
    expect(
      filterCombatLog(
        createEntries(),
        createEmptyLogFilter(),
      ).map((entry) => entry.sequence),
    ).toEqual([1, 2, 3]);
  });

  it("filters by category", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        categories: ["movement"],
      }).map((entry) => entry.id),
    ).toEqual(["log-2"]);
  });

  it("supports multiple categories", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        categories: ["movement", "damage"],
      }).map((entry) => entry.id),
    ).toEqual(["log-2", "log-3"]);
  });

  it("filters by severity", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        severities: ["danger"],
      }).map((entry) => entry.id),
    ).toEqual(["log-3"]);
  });

  it("filters by round", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        roundNumber: 1,
      }).map((entry) => entry.id),
    ).toEqual(["log-1", "log-2"]);
  });

  it("matches combatants acting in entries", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        combatantIds: ["actor-a"],
      }).map((entry) => entry.id),
    ).toEqual(["log-3"]);
  });

  it("matches both actors and targets", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        combatantIds: ["actor-b"],
      }).map((entry) => entry.id),
    ).toEqual(["log-2", "log-3"]);
  });

  it("supports case-insensitive search", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        searchQuery: "DAMAGE",
      }).map((entry) => entry.id),
    ).toEqual(["log-3"]);
  });

  it("searches entry details", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        searchQuery: "armor interaction",
      }).map((entry) => entry.id),
    ).toEqual(["log-3"]);
  });

  it("trims search whitespace", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        searchQuery: "  movement  ",
      }).map((entry) => entry.id),
    ).toEqual(["log-2"]);
  });

  it("combines multiple filter dimensions", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        categories: ["movement", "damage"],
        roundNumber: 2,
        severities: ["danger"],
        searchQuery: "recorded",
      }).map((entry) => entry.id),
    ).toEqual(["log-3"]);
  });

  it("handles unmatched filters", () => {
    expect(
      filterCombatLog(createEntries(), {
        ...createEmptyLogFilter(),
        searchQuery: "nonexistent",
      }),
    ).toEqual([]);
  });

  it("handles an empty log", () => {
    expect(
      filterCombatLog(
        [],
        createEmptyLogFilter(),
      ),
    ).toEqual([]);
  });

  it("does not mutate the original entries", () => {
    const entries = createEntries();
    const before = structuredClone(entries);

    filterCombatLog(
      entries,
      createEmptyLogFilter(),
    );

    expect(entries).toEqual(before);
  });
});

describe("Development preview log", () => {
  it("belongs to the current encounter", () => {
    const { encounter } =
      createCombatStateFixture();

    const log = createPreviewLog(encounter);

    expect(log.encounterId).toBe(encounter.id);

    expect(
      log.entries.every(
        (entry) =>
          entry.encounterId === encounter.id,
      ),
    ).toBe(true);
  });

  it("creates six structured entries", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      createPreviewLog(encounter).entries,
    ).toHaveLength(6);
  });

  it("assigns unique entry IDs", () => {
    const { encounter } =
      createCombatStateFixture();

    const entries =
      createPreviewLog(encounter).entries;

    expect(
      new Set(entries.map((entry) => entry.id))
        .size,
    ).toBe(entries.length);
  });

  it("produces deterministic preview entries", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      createPreviewLog(encounter),
    ).toEqual(createPreviewLog(encounter));
  });

  it("identifies the read-only preview", () => {
    const { encounter } =
      createCombatStateFixture();

    expect(
      createPreviewLog(encounter).entries.some(
        (entry) =>
          entry.severity === "warning" &&
          entry.message.includes("disabled"),
      ),
    ).toBe(true);
  });

  it("does not mutate the encounter", () => {
    const { encounter } =
      createCombatStateFixture();

    const before = structuredClone(encounter);

    createPreviewLog(encounter);

    expect(encounter).toEqual(before);
  });
});
