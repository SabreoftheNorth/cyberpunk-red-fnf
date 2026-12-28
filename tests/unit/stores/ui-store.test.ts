
import { describe, expect, it } from "vitest";

import {
  createInitialUIState,
  createUIStore,
} from "../../../src/stores/ui-store";

import {
  DEFAULT_CAMERA,
  MIN_ZOOM,
  MAX_ZOOM,
  screenToWorld,
} from "../../../src/features/battlefield/camera";

describe("UI store initialization", () => {
  it("initializes with the expected defaults", () => {
    const store = createUIStore();

    expect(store.getState()).toMatchObject(
      createInitialUIState(),
    );
  });

  it("creates independent store instances", () => {
    const first = createUIStore();
    const second = createUIStore();

    first.getState().selectCombatant("actor");

    expect(
      second.getState().selection.selectedCombatantId,
    ).toBeNull();
  });
});

describe("Combatant selection", () => {
  it("selects and changes combatants", () => {
    const store = createUIStore();

    store.getState().selectCombatant("actor-a");

    expect(
      store.getState().selection.selectedCombatantId,
    ).toBe("actor-a");

    store.getState().selectCombatant("actor-b");

    expect(
      store.getState().selection.selectedCombatantId,
    ).toBe("actor-b");
  });

  it("clears combatant selection", () => {
    const store = createUIStore();

    store.getState().selectCombatant("actor");
    store.getState().clearSelection();

    expect(
      store.getState().selection.selectedCombatantId,
    ).toBeNull();
  });

  it("preserves unrelated state references", () => {
    const store = createUIStore();
    const before = store.getState();

    store.getState().selectCombatant("actor");

    const after = store.getState();

    expect(after.battlefield).toBe(before.battlefield);
    expect(after.combat).toBe(before.combat);
    expect(after.log).toBe(before.log);
  });
});

describe("Battlefield camera", () => {
  it("sets camera without retaining the input object", () => {
    const store = createUIStore();
    const camera = { x: 100, y: 200, zoom: 2 };

    store.getState().setCamera(camera);
    camera.x = 999;

    expect(store.getState().battlefield.camera).toEqual({
      x: 100,
      y: 200,
      zoom: 2,
    });
  });

  it("clamps camera zoom to supported bounds", () => {
    const store = createUIStore();

    store.getState().setCamera({
      x: 0,
      y: 0,
      zoom: MAX_ZOOM + 100,
    });

    expect(
      store.getState().battlefield.camera.zoom,
    ).toBe(MAX_ZOOM);

    store.getState().setCamera({
      x: 0,
      y: 0,
      zoom: 0,
    });

    expect(
      store.getState().battlefield.camera.zoom,
    ).toBe(MIN_ZOOM);
  });

  it("rejects invalid camera values", () => {
    const store = createUIStore();

    expect(() =>
      store.getState().setCamera({
        x: NaN,
        y: 0,
        zoom: 1,
      }),
    ).toThrow(RangeError);

    expect(() =>
      store.getState().setCamera({
        x: 0,
        y: 0,
        zoom: Infinity,
      }),
    ).toThrow(RangeError);
  });

  it("accumulates camera pan operations", () => {
    const store = createUIStore();

    store.getState().panCamera({ x: 10, y: 20 });
    store.getState().panCamera({ x: 30, y: -10 });

    expect(store.getState().battlefield.camera).toEqual({
      x: DEFAULT_CAMERA.x + 40,
      y: DEFAULT_CAMERA.y + 10,
      zoom: DEFAULT_CAMERA.zoom,
    });
  });

  it("preserves the world position under the zoom anchor", () => {
    const store = createUIStore();
    const anchor = { x: 300, y: 200 };

    const before = screenToWorld(
      anchor,
      store.getState().battlefield.camera,
    );

    store.getState().zoomCamera(anchor, 2);

    const after = screenToWorld(
      anchor,
      store.getState().battlefield.camera,
    );

    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("rejects invalid pan and zoom coordinates", () => {
    const store = createUIStore();

    expect(() =>
      store.getState().panCamera({
        x: Infinity,
        y: 0,
      }),
    ).toThrow(RangeError);

    expect(() =>
      store.getState().zoomCamera(
        { x: NaN, y: 0 },
        2,
      ),
    ).toThrow(RangeError);
  });

  it("resets camera without resetting visibility", () => {
    const store = createUIStore();

    store.getState().setCamera({
      x: 100,
      y: 200,
      zoom: 2,
    });

    store.getState().setGridVisible(false);
    store.getState().resetCamera();

    expect(
      store.getState().battlefield.camera,
    ).toEqual(DEFAULT_CAMERA);

    expect(
      store.getState().battlefield.showGrid,
    ).toBe(false);
  });
});

describe("Battlefield tools", () => {
  it("switches between viewport tools", () => {
    const store = createUIStore();

    store.getState().setViewportTool("pan");

    expect(
      store.getState().battlefield.viewportTool,
    ).toBe("pan");

    store.getState().setViewportTool("inspect");

    expect(
      store.getState().battlefield.viewportTool,
    ).toBe("inspect");
  });

  it("toggles grid and coordinates independently", () => {
    const store = createUIStore();

    store.getState().toggleGrid();

    expect(
      store.getState().battlefield.showGrid,
    ).toBe(false);

    expect(
      store.getState().battlefield.showCoordinates,
    ).toBe(true);

    store.getState().toggleCoordinates();

    expect(
      store.getState().battlefield.showCoordinates,
    ).toBe(false);

    store.getState().toggleGrid();
    store.getState().toggleCoordinates();

    expect(
      store.getState().battlefield.showGrid,
    ).toBe(true);

    expect(
      store.getState().battlefield.showCoordinates,
    ).toBe(true);
  });
});

describe("Attack profile selection", () => {
  it("selects and clears an attack profile", () => {
    const store = createUIStore();

    store.getState().selectAttackProfile("profile-a");

    expect(
      store.getState().combat.selectedAttackProfileId,
    ).toBe("profile-a");

    store.getState().selectAttackProfile(null);

    expect(
      store.getState().combat.selectedAttackProfileId,
    ).toBeNull();
  });
});

describe("Combat log preferences", () => {
  it("preserves filters when collapsing the log", () => {
    const store = createUIStore();

    store.getState().setLogCategory("attack");
    store.getState().setLogSeverity("warning");
    store.getState().setLogSearchQuery("damage");
    store.getState().toggleLogCollapsed();

    expect(store.getState().log).toMatchObject({
      collapsed: true,
      category: "attack",
      severity: "warning",
      searchQuery: "damage",
    });
  });

  it("resets filters without resetting preferences", () => {
    const store = createUIStore();

    store.getState().setLogCategory("attack");
    store.getState().setLogSeverity("danger");
    store.getState().setLogSearchQuery("damage");
    store.getState().setLogCollapsed(true);
    store.getState().setLogAutoScroll(false);

    store.getState().resetLogFilters();

    expect(store.getState().log).toEqual({
      collapsed: true,
      category: "all",
      severity: "all",
      searchQuery: "",
      autoScroll: false,
    });
  });
});

describe("UI reset operations", () => {
  it("resets encounter state but preserves preferences", () => {
    const store = createUIStore();
    const actions = store.getState();

    actions.selectCombatant("old-actor");
    actions.selectAttackProfile("old-profile");
    actions.setCamera({ x: 100, y: 200, zoom: 2 });
    actions.setViewportTool("pan");
    actions.setGridVisible(false);
    actions.setCoordinatesVisible(false);
    actions.setLogCollapsed(true);
    actions.setLogAutoScroll(false);
    actions.setLogCategory("attack");
    actions.setLogSeverity("danger");
    actions.setLogSearchQuery("test");

    actions.resetEncounterUI("new-actor");

    expect(store.getState()).toMatchObject({
      selection: {
        selectedCombatantId: "new-actor",
      },
      battlefield: {
        camera: DEFAULT_CAMERA,
        viewportTool: "inspect",
        showGrid: false,
        showCoordinates: false,
      },
      combat: {
        selectedAttackProfileId: null,
      },
      log: {
        collapsed: true,
        category: "all",
        severity: "all",
        searchQuery: "",
        autoScroll: false,
      },
    });
  });

  it("fully resets UI while retaining store actions", () => {
    const store = createUIStore();

    store.getState().selectCombatant("actor");
    store.getState().toggleGrid();
    store.getState().toggleLogCollapsed();
    store.getState().resetUI();

    expect(store.getState()).toMatchObject(
      createInitialUIState(),
    );

    store.getState().selectCombatant("new-actor");

    expect(
      store.getState().selection.selectedCombatantId,
    ).toBe("new-actor");
  });
});

describe("Store subscriptions and immutability", () => {
  it("notifies subscribers without mutating previous state", () => {
    const store = createUIStore();
    const before = store.getState();

    let notifications = 0;

    const unsubscribe = store.subscribe(() => {
      notifications += 1;
    });

    store.getState().toggleGrid();

    expect(notifications).toBe(1);
    expect(before.battlefield.showGrid).toBe(true);

    expect(
      store.getState().battlefield.showGrid,
    ).toBe(false);

    unsubscribe();

    store.getState().toggleGrid();

    expect(notifications).toBe(1);
  });
});
