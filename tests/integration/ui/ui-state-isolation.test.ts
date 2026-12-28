
import { describe, expect, it } from "vitest";

import { createUIStore } from "../../../src/stores/ui-store";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  getActiveCombatant,
  getActiveWeaponProfiles,
} from "../../../src/features/combat/action-presentation";

import {
  createEmptyLogFilter,
  filterCombatLog,
} from "../../../src/features/combat-log/log-presentation";

import {
  createPreviewLog,
} from "../../../src/features/combat-log/preview-log";

describe("UI and encounter state isolation", () => {
  it("selects another combatant without changing initiative", () => {
    const fixture = createCombatStateFixture();
    const store = createUIStore();

    const before = structuredClone(fixture.encounter);

    store.getState().selectCombatant(
      fixture.target.id,
    );

    expect(
      store.getState().selection.selectedCombatantId,
    ).toBe(fixture.target.id);

    expect(
      getActiveCombatant(fixture.encounter)?.id,
    ).toBe(fixture.actor.id);

    expect(fixture.encounter).toEqual(before);
  });

  it("changes camera without moving combatants", () => {
    const fixture = createCombatStateFixture();
    const store = createUIStore();

    const before = structuredClone(fixture.encounter);

    store.getState().panCamera({
      x: 100,
      y: -50,
    });

    store.getState().zoomCamera(
      { x: 200, y: 100 },
      2,
    );

    expect(fixture.encounter).toEqual(before);
  });

  it("changes viewport preferences without editing the battlefield", () => {
    const fixture = createCombatStateFixture();
    const store = createUIStore();

    const before = structuredClone(
      fixture.encounter.battlefield,
    );

    store.getState().setViewportTool("pan");
    store.getState().toggleGrid();
    store.getState().toggleCoordinates();

    expect(
      fixture.encounter.battlefield,
    ).toEqual(before);
  });

  it("selects an attack profile without executing an attack", () => {
    const fixture = createCombatStateFixture();
    const store = createUIStore();

    const before = structuredClone(fixture.encounter);

    const weaponState = getActiveWeaponProfiles(
      fixture.encounter,
      WAREHOUSE_CONTENT.weapons,
    );

    const profile = weaponState.profiles[0];

    expect(profile).toBeDefined();

    store.getState().selectAttackProfile(profile.id);

    expect(
      store.getState().combat.selectedAttackProfileId,
    ).toBe(profile.id);

    expect(fixture.encounter).toEqual(before);
  });

  it("filters combat log entries without modifying the log", () => {
    const fixture = createCombatStateFixture();
    const store = createUIStore();

    const log = createPreviewLog(fixture.encounter);
    const before = structuredClone(log);

    store.getState().setLogCategory("system");

    const category = store.getState().log.category;

    const visibleEntries = filterCombatLog(
      log.entries,
      {
        ...createEmptyLogFilter(),
        categories:
          category === "all" ? [] : [category],
      },
    );

    expect(visibleEntries.length).toBeGreaterThan(0);

    expect(
      visibleEntries.every(
        (entry) => entry.category === "system",
      ),
    ).toBe(true);

    expect(log).toEqual(before);
  });

  it("resets UI without modifying the encounter", () => {
    const fixture = createCombatStateFixture();
    const store = createUIStore();

    const before = structuredClone(fixture.encounter);

    store.getState().selectCombatant(fixture.target.id);
    store.getState().toggleGrid();
    store.getState().toggleLogCollapsed();

    store.getState().resetEncounterUI(
      fixture.actor.id,
    );

    store.getState().resetUI();

    expect(fixture.encounter).toEqual(before);
  });
});
