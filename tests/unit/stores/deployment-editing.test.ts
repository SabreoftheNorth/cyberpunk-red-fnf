
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  WAREHOUSE_WALL,
} from "../../../src/domain/fixtures/warehouse-content";

import {
  createBlankEncounter,
} from "../../../src/features/editor/battlefield-editor";

import {
  createDevelopmentTemplate,
} from "../../../src/features/editor/deployment-content";

import {
  addReserveCombatant,
  deployCombatantAtCell,
  returnCombatantToReserve,
  validateDeploymentPosition,
} from "../../../src/features/editor/deployment-editor";

import {
  placeObjectAtCell,
} from "../../../src/features/editor/object-editor";

import {
  createEncounterStore,
} from "../../../src/stores/encounter-store";

import {
  createEditorStore,
} from "../../../src/stores/editor-store";

const catalog = WAREHOUSE_CONTENT;

const position = { x: 2, y: 3 };

function createContext() {
  return createBlankEncounter({
    name: "Deployment Test",
    columns: 10,
    rows: 10,
  });
}

function createReserve() {
  return addReserveCombatant(
    createContext(),
    createDevelopmentTemplate(
      "security",
      "Test Guard",
    ),
  );
}

function createDeployed() {
  const encounter = createReserve();

  return deployCombatantAtCell(
    encounter,
    encounter.combatants[0].id,
    position,
    catalog,
  );
}

describe("Development combatant templates", () => {
  it("creates an armed security template", () => {
    const template =
      createDevelopmentTemplate(
        "security",
        "Guard",
      );

    expect(template.identity.name).toBe(
      "Guard",
    );

    expect(template.inventory.weapons)
      .toHaveLength(1);

    expect(template.inventory.armor)
      .toHaveLength(1);
  });

  it("creates an unarmed civilian", () => {
    const template =
      createDevelopmentTemplate(
        "civilian",
        "Civilian",
      );

    expect(template.inventory.weapons)
      .toHaveLength(0);

    expect(template.inventory.armor)
      .toHaveLength(0);

    expect(template.loadout.activeWeaponId)
      .toBeNull();
  });

  it("classifies edgerunners as player characters", () => {
    const template =
      createDevelopmentTemplate(
        "edgerunner",
        "Edgerunner",
      );

    expect(template.classification).toBe(
      "player-character",
    );
  });
});

describe("Combatant deployment", () => {
  it("adds a combatant to reserve", () => {
    const encounter = createReserve();

    expect(encounter.combatants)
      .toHaveLength(1);

    expect(encounter.combatants[0].position)
      .toBeNull();

    expect(
      encounter.combatants[0].participation,
    ).toBe("reserve");
  });

  it("links the combatant to the encounter", () => {
    const encounter = createReserve();

    expect(
      encounter.combatants[0].encounterId,
    ).toBe(encounter.id);
  });

  it("creates independent combatant identities", () => {
    const template =
      createDevelopmentTemplate(
        "security",
        "Guard",
      );

    const first = addReserveCombatant(
      createContext(),
      template,
    );

    const second = addReserveCombatant(
      first,
      template,
    );

    const [a, b] = second.combatants;

    expect(a.id).not.toBe(b.id);

    expect(a.inventory.weapons[0].id)
      .not.toBe(b.inventory.weapons[0].id);
  });

  it("preserves weapon loadout references", () => {
    const encounter = createReserve();

    const combatant = encounter.combatants[0];

    expect(combatant.loadout.activeWeaponId)
      .toBe(combatant.inventory.weapons[0].id);
  });

  it("rejects unknown factions", () => {
    expect(() =>
      addReserveCombatant(
        createContext(),
        createDevelopmentTemplate(
          "security",
          "Guard",
        ),
        "unknown-faction",
      ),
    ).toThrow("Unknown faction");
  });

  it("deploys a reserve combatant", () => {
    const encounter = createDeployed();

    expect(encounter.combatants[0].position)
      .toEqual(position);

    expect(
      encounter.combatants[0].participation,
    ).toBe("deployed");
  });

  it("repositions a deployed combatant", () => {
    const encounter = createDeployed();

    const next = deployCombatantAtCell(
      encounter,
      encounter.combatants[0].id,
      { x: 4, y: 4 },
      catalog,
    );

    expect(next.combatants[0].position)
      .toEqual({ x: 4, y: 4 });
  });

  it("does not mutate the previous encounter", () => {
    const encounter = createReserve();

    const before = structuredClone(encounter);

    deployCombatantAtCell(
      encounter,
      encounter.combatants[0].id,
      position,
      catalog,
    );

    expect(encounter).toEqual(before);
  });

  it("preserves HP, equipment and combat state", () => {
    const encounter = createReserve();

    const next = deployCombatantAtCell(
      encounter,
      encounter.combatants[0].id,
      position,
      catalog,
    );

    expect(next.combatants[0].health)
      .toBe(encounter.combatants[0].health);

    expect(next.combatants[0].inventory)
      .toBe(encounter.combatants[0].inventory);

    expect(next.combat).toBe(encounter.combat);
  });

  it("returns a combatant to reserve", () => {
    const encounter = createDeployed();

    const next = returnCombatantToReserve(
      encounter,
      encounter.combatants[0].id,
    );

    expect(next.combatants).toHaveLength(1);

    expect(next.combatants[0].position)
      .toBeNull();

    expect(next.combatants[0].participation)
      .toBe("reserve");
  });

  it("redeploys a reserved combatant without changing identity", () => {
    const encounter = createDeployed();

    const id = encounter.combatants[0].id;

    const reserve = returnCombatantToReserve(
      encounter,
      id,
    );

    const next = deployCombatantAtCell(
      reserve,
      id,
      { x: 5, y: 5 },
      catalog,
    );

    expect(next.combatants[0].id).toBe(id);

    expect(next.combatants[0].participation)
      .toBe("deployed");
  });

  it("ignores deployment to the current square", () => {
    const encounter = createDeployed();

    expect(
      deployCombatantAtCell(
        encounter,
        encounter.combatants[0].id,
        position,
        catalog,
      ),
    ).toBe(encounter);
  });

  it("rejects unknown combatants", () => {
    expect(() =>
      deployCombatantAtCell(
        createContext(),
        "unknown",
        position,
        catalog,
      ),
    ).toThrow("Unknown combatant");
  });
});

describe("Deployment position validation", () => {
  it("accepts an empty floor square", () => {
    expect(
      validateDeploymentPosition(
        createContext(),
        position,
        catalog,
      ),
    ).toEqual({ valid: true });
  });

  it.each([
    { x: -1, y: 0 },
    { x: 10, y: 0 },
    { x: 0, y: 10 },
    { x: 1.5, y: 2 },
    { x: Number.NaN, y: 0 },
  ])("rejects invalid position %j", (cell) => {
    expect(
      validateDeploymentPosition(
        createContext(),
        cell,
        catalog,
      ).valid,
    ).toBe(false);
  });

  it("rejects occupied squares", () => {
    const encounter = createDeployed();

    expect(
      validateDeploymentPosition(
        encounter,
        position,
        catalog,
      ).valid,
    ).toBe(false);
  });

  it("allows the selected combatant's current square", () => {
    const encounter = createDeployed();

    expect(
      validateDeploymentPosition(
        encounter,
        position,
        catalog,
        encounter.combatants[0].id,
      ).valid,
    ).toBe(true);
  });

  it("rejects concrete walls", () => {
    const encounter = placeObjectAtCell(
      createContext(),
      position,
      WAREHOUSE_WALL.id,
      catalog,
    );

    expect(
      validateDeploymentPosition(
        encounter,
        position,
        catalog,
      ).valid,
    ).toBe(false);
  });

  it("rejects deploying two combatants onto one square", () => {
    const encounter = addReserveCombatant(
      createDeployed(),
      createDevelopmentTemplate(
        "security",
        "Second Guard",
      ),
    );

    expect(() =>
      deployCombatantAtCell(
        encounter,
        encounter.combatants[1].id,
        position,
        catalog,
      ),
    ).toThrow("occupies");
  });
});

describe("Deployment store integration", () => {
  it("rejects adding combatants in Combat mode", () => {
    const store = createEncounterStore(
      createContext(),
    );

    expect(() =>
      store.getState().addCombatant(
        createDevelopmentTemplate(
          "security",
          "Guard",
        ),
      ),
    ).toThrow("Edit mode");
  });

  it("adds and deploys combatants in Edit mode", () => {
    const store = createEncounterStore(
      createContext(),
    );

    store.getState().setMode("edit");

    store.getState().addCombatant(
      createDevelopmentTemplate(
        "security",
        "Guard",
      ),
    );

    const id =
      store.getState().encounter.combatants[0].id;

    store.getState().deployCombatant(
      id,
      position,
    );

    expect(
      store.getState().encounter.combatants[0]
        .participation,
    ).toBe("deployed");
  });

  it("rejects deployment in active encounters", () => {
    const store = createEncounterStore();

    store.getState().setMode("edit");

    const id =
      store.getState().encounter.combatants[0].id;

    expect(() =>
      store.getState().deployCombatant(
        id,
        position,
      ),
    ).toThrow("preparation");
  });

  it("preserves deployment when switching modes", () => {
    const store = createEncounterStore(
      createDeployed(),
    );

    store.getState().setMode("edit");

    const before = store.getState().encounter;

    store.getState().setMode("combat");

    expect(store.getState().encounter)
      .toBe(before);
  });

  it("returns combatants to reserve through the store", () => {
    const store = createEncounterStore(
      createDeployed(),
    );

    store.getState().setMode("edit");

    const id =
      store.getState().encounter.combatants[0].id;

    store.getState().reserveCombatant(id);

    expect(
      store.getState().encounter.combatants[0]
        .participation,
    ).toBe("reserve");
  });
});

describe("Deployment editor tool", () => {
  it("selects a combatant for deployment", () => {
    const store = createEditorStore();

    store.getState()
      .selectDeploymentCombatant("combatant-1");

    expect(store.getState().tool)
      .toBe("deploy-combatant");

    expect(
      store.getState().deploymentCombatantId,
    ).toBe("combatant-1");
  });

  it("resets deployment selection", () => {
    const store = createEditorStore();

    store.getState()
      .selectDeploymentCombatant("combatant-1");

    store.getState().resetEditor();

    expect(
      store.getState().deploymentCombatantId,
    ).toBeNull();

    expect(store.getState().tool)
      .toBe("inspect");
  });

  it("switches from deployment to object placement", () => {
    const store = createEditorStore();

    store.getState()
      .selectDeploymentCombatant("combatant-1");

    store.getState().selectObject(
      WAREHOUSE_WALL.id,
    );

    expect(store.getState().tool)
      .toBe("place-object");
  });
});
