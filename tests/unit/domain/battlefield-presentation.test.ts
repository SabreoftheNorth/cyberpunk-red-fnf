
import { describe, expect, it } from "vitest";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../../../src/domain/fixtures";

import {
  getTerrainCells,
  getObjectCells,
  getCombatantTokens,
} from "../../../src/features/battlefield/battlefield-presentation";

import type {
  FactionPresentationMap,
} from "../../../src/features/combatants/presentation";

function createTestContext() {
  const fixture = createCombatStateFixture();

  const factions: FactionPresentationMap =
    Object.fromEntries(
      fixture.encounter.factions.factions.map(
        (faction) => [
          faction.id,
          {
            name: faction.name,
            tone:
              faction.id === fixture.actor.factionId
                ? "friendly"
                : "hostile",
          },
        ],
      ),
    );

  return {
    ...fixture,
    factions,
  };
}

describe("Battlefield terrain presentation", () => {
  it("renders every battlefield square", () => {
    const { encounter } = createTestContext();

    const cells = getTerrainCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    expect(cells).toHaveLength(180);
  });

  it("renders six loading area overrides", () => {
    const { encounter } = createTestContext();

    const cells = getTerrainCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    expect(
      cells.filter(
        (cell) => cell.name === "Marked Loading Area",
      ),
    ).toHaveLength(6);
  });

  it("uses the default terrain for other cells", () => {
    const { encounter } = createTestContext();

    const cells = getTerrainCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    const defaultTerrain =
      WAREHOUSE_CONTENT.terrain.find(
        (definition) =>
          definition.id ===
          encounter.battlefield.terrain
            .defaultTerrainDefinitionId,
      );

    expect(defaultTerrain).toBeDefined();

    expect(
      cells.filter(
        (cell) => cell.name === defaultTerrain?.name,
      ),
    ).toHaveLength(174);
  });
});

describe("Battlefield object presentation", () => {
  it("renders all sixteen object sections", () => {
    const { encounter } = createTestContext();

    expect(
      getObjectCells(
        encounter.battlefield,
        WAREHOUSE_CONTENT,
      ),
    ).toHaveLength(16);
  });

  it("distinguishes walls from containers", () => {
    const { encounter } = createTestContext();

    const cells = getObjectCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    expect(
      cells.filter((cell) => cell.category === "wall"),
    ).toHaveLength(10);

    expect(
      cells.filter(
        (cell) => cell.category === "container",
      ),
    ).toHaveLength(6);
  });

  it("preserves cover HP from domain sections", () => {
    const { encounter } = createTestContext();

    const section =
      encounter.battlefield.objectLayer.objects[0]
        .sections[0];

    const cells = getObjectCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    const cell = cells.find(
      (item) => item.id === section.id,
    );

    expect(cell?.currentHP).toBe(
      section.cover?.hitPoints.current,
    );

    expect(cell?.maximumHP).toBe(
      section.cover?.hitPoints.maximum,
    );
  });

  it("recognizes a depleted cover section", () => {
    const { encounter } = createTestContext();

    const section =
      encounter.battlefield.objectLayer.objects[0]
        .sections[0];

    if (!section.cover) {
      throw new Error("Expected fixture cover.");
    }

    section.cover.hitPoints.current = 0;

    const cells = getObjectCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    expect(
      cells.find((item) => item.id === section.id)
        ?.destroyed,
    ).toBe(true);
  });
});

describe("Combatant token presentation", () => {
  it("renders all four deployed combatants", () => {
    const { encounter, factions } =
      createTestContext();

    const tokens = getCombatantTokens(
      encounter.combatants,
      factions,
      null,
      null,
    );

    expect(tokens).toHaveLength(4);
  });

  it("distinguishes friendly and hostile tokens", () => {
    const {
      encounter,
      factions,
      actor,
      target,
    } = createTestContext();

    const tokens = getCombatantTokens(
      encounter.combatants,
      factions,
      null,
      null,
    );

    expect(
      tokens.find((token) => token.id === actor.id)
        ?.color,
    ).toBe("#39c6d6");

    expect(
      tokens.find((token) => token.id === target.id)
        ?.color,
    ).toBe("#e56b65");
  });

  it("keeps selection independent from the active turn", () => {
    const {
      encounter,
      factions,
      actor,
      target,
    } = createTestContext();

    const tokens = getCombatantTokens(
      encounter.combatants,
      factions,
      target.id,
      actor.id,
    );

    expect(
      tokens.find((token) => token.id === actor.id),
    ).toMatchObject({
      active: true,
      selected: false,
    });

    expect(
      tokens.find((token) => token.id === target.id),
    ).toMatchObject({
      active: false,
      selected: true,
    });
  });

  it("excludes reserve and removed combatants", () => {
    const { encounter, factions } =
      createTestContext();

    encounter.combatants[0].participation = "reserve";
    encounter.combatants[0].position = null;

    encounter.combatants[1].participation = "removed";

    const tokens = getCombatantTokens(
      encounter.combatants,
      factions,
      null,
      null,
    );

    expect(tokens).toHaveLength(2);
  });
});

describe("Battlefield presentation isolation", () => {
  it("does not mutate the authoritative encounter", () => {
    const { encounter, factions, actor } =
      createTestContext();

    const before = structuredClone(encounter);

    const terrain = getTerrainCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    const objects = getObjectCells(
      encounter.battlefield,
      WAREHOUSE_CONTENT,
    );

    const tokens = getCombatantTokens(
      encounter.combatants,
      factions,
      actor.id,
      actor.id,
    );

    terrain[0].position.x = 999;
    objects[0].position.x = 999;
    tokens[0].position.x = 999;

    expect(encounter).toEqual(before);
  });
});
