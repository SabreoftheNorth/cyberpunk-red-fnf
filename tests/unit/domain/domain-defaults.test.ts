
import { describe, expect, it } from "vitest";

import {
  STAT_KEYS,
  RED_GRID_CELL_SIZE,
  RED_ROUND_DURATION_SECONDS,
  RED_ATTACK_ACTION_CAPACITY,
  DEFAULT_ENCOUNTER_SETTINGS,
  DEFAULT_ENCOUNTER_HISTORY_SETTINGS,
} from "../../../src/domain/models";

describe("Domain foundation", () => {
  it("defines ten character STATs", () => {
    expect(STAT_KEYS).toHaveLength(10);
  });

  it("does not contain duplicate STAT keys", () => {
    expect(new Set(STAT_KEYS).size).toBe(
      STAT_KEYS.length,
    );
  });

  it("uses a two-meter/yard grid cell", () => {
    expect(RED_GRID_CELL_SIZE).toBe(2);
  });

  it("uses three-second combat rounds", () => {
    expect(RED_ROUND_DURATION_SECONDS).toBe(3);
  });

  it("defines two internal attack capacity units", () => {
    expect(RED_ATTACK_ACTION_CAPACITY).toBe(2);
  });
});

describe("Encounter defaults", () => {
  it("defaults to assisted rule enforcement", () => {
    expect(DEFAULT_ENCOUNTER_SETTINGS.ruleMode)
      .toBe("assisted");
  });

  it("supports mixed dice input by default", () => {
    expect(DEFAULT_ENCOUNTER_SETTINGS.diceMode)
      .toBe("mixed");
  });

  it("disables homebrew by default", () => {
    expect(DEFAULT_ENCOUNTER_SETTINGS.allowHomebrew)
      .toBe(false);
  });
});

describe("Encounter history defaults", () => {
  it("retains up to 100 undo transactions", () => {
    expect(
      DEFAULT_ENCOUNTER_HISTORY_SETTINGS
        .maximumUndoTransactions,
    ).toBe(100);
  });

  it("enables automatic checkpoints", () => {
    expect(
      DEFAULT_ENCOUNTER_HISTORY_SETTINGS
        .automaticCheckpoints,
    ).toBe(true);
  });

  it("enables round-start checkpoints", () => {
    expect(
      DEFAULT_ENCOUNTER_HISTORY_SETTINGS
        .checkpointAtRoundStart,
    ).toBe(true);
  });

  it("enables pre-combat checkpoints", () => {
    expect(
      DEFAULT_ENCOUNTER_HISTORY_SETTINGS
        .checkpointBeforeCombat,
    ).toBe(true);
  });
});
