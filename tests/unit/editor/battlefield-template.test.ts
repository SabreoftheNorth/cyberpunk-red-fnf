
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  createBattlefieldTemplate,
  instantiateBattlefieldTemplate,
} from "../../../src/features/editor/battlefield-template";

function createSource() {
  return createCombatStateFixture().encounter;
}

describe("Battlefield template creation", () => {
  it("creates a reusable template", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    expect(template.id).toBeTruthy();

    expect(template.name).toBe(
      encounter.battlefield.name,
    );
  });

  it("generates a new template identity", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    expect(template.id).not.toBe(
      encounter.battlefield.id,
    );
  });

  it("accepts a custom template name", () => {
    const template = createBattlefieldTemplate(
      createSource(),
      {
        name: "Corporate Office",
      },
    );

    expect(template.name).toBe(
      "Corporate Office",
    );
  });

  it("trims the template name", () => {
    const template = createBattlefieldTemplate(
      createSource(),
      {
        name: "  Corporate Office  ",
      },
    );

    expect(template.name).toBe(
      "Corporate Office",
    );
  });

  it("rejects an empty template name", () => {
    expect(() =>
      createBattlefieldTemplate(
        createSource(),
        {
          name: "   ",
        },
      ),
    ).toThrow(RangeError);
  });

  it("rejects an excessively long name", () => {
    expect(() =>
      createBattlefieldTemplate(
        createSource(),
        {
          name: "A".repeat(81),
        },
      ),
    ).toThrow(RangeError);
  });

  it("normalizes and deduplicates tags", () => {
    const template = createBattlefieldTemplate(
      createSource(),
      {
        tags: [
          "corporate",
          " indoor ",
          "corporate",
          "",
        ],
      },
    );

    expect(template.tags).toEqual([
      "corporate",
      "indoor",
    ]);
  });

  it("preserves grid configuration", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    expect(template.grid).toEqual(
      encounter.battlefield.grid,
    );

    expect(template.grid).not.toBe(
      encounter.battlefield.grid,
    );
  });

  it("preserves terrain layout", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    expect(template.terrain).toEqual(
      encounter.battlefield.terrain,
    );
  });

  it("clones terrain data independently", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    expect(template.terrain).not.toBe(
      encounter.battlefield.terrain,
    );

    expect(template.terrain.tiles).not.toBe(
      encounter.battlefield.terrain.tiles,
    );
  });

  it("preserves environmental settings", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    expect(template.environment).toEqual(
      encounter.battlefield.environment,
    );
  });

  it("preserves battlefield description and notes", () => {
    const encounter = createSource();

    encounter.battlefield.description =
      "An abandoned industrial warehouse.";

    encounter.battlefield.notes =
      "The eastern entrance is the main access point.";

    const template =
      createBattlefieldTemplate(encounter);

    expect(template.description).toBe(
      encounter.battlefield.description,
    );

    expect(template.notes).toBe(
      encounter.battlefield.notes,
    );
  });

  it("does not contain combatant instances", () => {
    const template =
      createBattlefieldTemplate(createSource());

    expect(template).not.toHaveProperty(
      "combatants",
    );
  });

  it("does not contain combat state", () => {
    const template =
      createBattlefieldTemplate(createSource());

    expect(template).not.toHaveProperty(
      "combat",
    );

    expect(template).not.toHaveProperty(
      "conclusion",
    );
  });

  it("does not retain encounter identity", () => {
    const template =
      createBattlefieldTemplate(createSource());

    expect(template).not.toHaveProperty(
      "encounterId",
    );
  });

  it("starts with an empty deployment layer", () => {
    const template =
      createBattlefieldTemplate(createSource());

    expect(template.deployment).toEqual({
      zones: [],
      spawnPoints: [],
    });
  });

  it("rejects invalid battlefield dimensions", () => {
    const encounter = createSource();

    encounter.battlefield.grid.dimensions.columns =
      0;

    expect(() =>
      createBattlefieldTemplate(encounter),
    ).toThrow(RangeError);
  });

  it("does not mutate the source encounter", () => {
    const encounter = createSource();

    const before = structuredClone(encounter);

    createBattlefieldTemplate(encounter);

    expect(encounter).toEqual(before);
  });
});

describe("Battlefield object templates", () => {
  it("preserves the number of objects", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    expect(
      template.objectLayer.objects,
    ).toHaveLength(
      encounter.battlefield.objectLayer
        .objects.length,
    );
  });

  it("preserves object definitions and positions", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    const sourceObjects =
      encounter.battlefield.objectLayer.objects;

    template.objectLayer.objects.forEach(
      (object, index) => {
        expect(object.definitionId).toBe(
          sourceObjects[index].definitionId,
        );

        expect(object.anchor).toEqual(
          sourceObjects[index].anchor,
        );

        expect(object.rotation).toBe(
          sourceObjects[index].rotation,
        );
      },
    );
  });

  it("generates new object identities", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    template.objectLayer.objects.forEach(
      (object, index) => {
        expect(object.id).not.toBe(
          encounter.battlefield.objectLayer
            .objects[index].id,
        );
      },
    );
  });

  it("generates new section identities", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    const sourceObjects =
      encounter.battlefield.objectLayer.objects;

    template.objectLayer.objects.forEach(
      (object, objectIndex) => {
        object.sections.forEach(
          (section, sectionIndex) => {
            expect(section.id).not.toBe(
              sourceObjects[objectIndex]
                .sections[sectionIndex].id,
            );
          },
        );
      },
    );
  });

  it("preserves section placements", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    const sourceObjects =
      encounter.battlefield.objectLayer.objects;

    template.objectLayer.objects.forEach(
      (object, objectIndex) => {
        object.sections.forEach(
          (section, sectionIndex) => {
            expect(section.placement).toEqual(
              sourceObjects[objectIndex]
                .sections[sectionIndex].placement,
            );
          },
        );
      },
    );
  });

  it("restores damaged cover to maximum HP", () => {
    const encounter = createSource();

    const section =
      encounter.battlefield.objectLayer.objects
        .flatMap((object) => object.sections)
        .find((section) => section.cover !== null);

    if (!section?.cover) {
      throw new Error(
        "Expected a cover section.",
      );
    }

    section.cover.hitPoints.current = 1;

    const template =
      createBattlefieldTemplate(encounter);

    const coverSections =
      template.objectLayer.objects
        .flatMap((object) => object.sections)
        .flatMap((section) =>
          section.cover ? [section.cover] : [],
        );

    expect(coverSections.length)
      .toBeGreaterThan(0);

    for (const cover of coverSections) {
      expect(cover.hitPoints.current).toBe(
        cover.hitPoints.maximum,
      );
    }

    expect(section.cover.hitPoints.current)
      .toBe(1);
  });

  it("restores destroyed cover", () => {
    const encounter = createSource();

    const section =
      encounter.battlefield.objectLayer.objects
        .flatMap((object) => object.sections)
        .find(
          (section) =>
            section.cover !== null &&
            section.cover.hitPoints.maximum > 0,
        );

    if (!section?.cover) {
      throw new Error(
        "Expected destructible cover.",
      );
    }

    section.cover.hitPoints.current = 0;

    const template =
      createBattlefieldTemplate(encounter);

    const covers =
      template.objectLayer.objects
        .flatMap((object) => object.sections)
        .flatMap((section) =>
          section.cover ? [section.cover] : [],
        );

    for (const cover of covers) {
      expect(cover.hitPoints.current).toBe(
        cover.hitPoints.maximum,
      );
    }
  });

  it("generates new cover identities", () => {
    const encounter = createSource();

    const template =
      createBattlefieldTemplate(encounter);

    const sourceCoverIds =
      encounter.battlefield.objectLayer.objects
        .flatMap((object) => object.sections)
        .flatMap((section) =>
          section.cover
            ? [section.cover.id]
            : [],
        );

    const templateCoverIds =
      template.objectLayer.objects
        .flatMap((object) => object.sections)
        .flatMap((section) =>
          section.cover
            ? [section.cover.id]
            : [],
        );

    expect(templateCoverIds.length)
      .toBeGreaterThan(0);

    for (const id of templateCoverIds) {
      expect(sourceCoverIds).not.toContain(id);
    }
  });

  it("removes transient object state", () => {
    const encounter = createSource();

    const object =
      encounter.battlefield.objectLayer.objects[0];

    object.state = {
      ...object.state,
      disabled: true,
    };

    const template =
      createBattlefieldTemplate(encounter);

    expect(
      template.objectLayer.objects[0].state,
    ).toEqual({});
  });
});

describe("Battlefield template instantiation", () => {
  it("creates an encounter in preparation", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(encounter.status).toBe(
      "preparation",
    );
  });

  it("starts without combatants", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(encounter.combatants).toEqual([]);
  });

  it("starts without initialized initiative", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(
      encounter.combat.initiative.status,
    ).toBe("uninitialized");

    expect(
      encounter.combat.initiative.entries,
    ).toEqual([]);

    expect(
      encounter.combat.initiative.activeCombatantId,
    ).toBeNull();
  });

  it("starts without an active turn", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(
      encounter.combat.currentTurn,
    ).toBeNull();
  });

  it("starts with a fresh combat clock", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(encounter.combat.clock).toEqual({
      roundNumber: 0,
      completedRounds: 0,
      totalTurnsCompleted: 0,
    });
  });

  it("links the battlefield to its template", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(
      encounter.battlefield.templateId,
    ).toBe(template.id);
  });

  it("links the battlefield to the new encounter", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(
      encounter.battlefield.encounterId,
    ).toBe(encounter.id);
  });

  it("accepts a separate encounter name", () => {
    const template = createBattlefieldTemplate(
      createSource(),
      {
        name: "Corporate Office",
      },
    );

    const encounter =
      instantiateBattlefieldTemplate(
        template,
        {
          encounterName: "The Conversation",
        },
      );

    expect(encounter.name).toBe(
      "The Conversation",
    );

    expect(encounter.battlefield.name).toBe(
      "Corporate Office",
    );
  });

  it("rejects an empty encounter name", () => {
    const template =
      createBattlefieldTemplate(createSource());

    expect(() =>
      instantiateBattlefieldTemplate(
        template,
        {
          encounterName: " ",
        },
      ),
    ).toThrow(RangeError);
  });

  it("preserves the template grid and terrain", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const encounter =
      instantiateBattlefieldTemplate(template);

    expect(encounter.battlefield.grid)
      .toEqual(template.grid);

    expect(encounter.battlefield.terrain)
      .toEqual(template.terrain);
  });

  it("generates independent encounter identities", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const first =
      instantiateBattlefieldTemplate(template);

    const second =
      instantiateBattlefieldTemplate(template);

    expect(first.id).not.toBe(second.id);

    expect(first.battlefield.id).not.toBe(
      second.battlefield.id,
    );
  });

  it("generates independent object identities", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const first =
      instantiateBattlefieldTemplate(template);

    const second =
      instantiateBattlefieldTemplate(template);

    const firstIds =
      first.battlefield.objectLayer.objects
        .map((object) => object.id);

    const secondIds =
      second.battlefield.objectLayer.objects
        .map((object) => object.id);

    for (const id of firstIds) {
      expect(secondIds).not.toContain(id);
    }
  });

  it("does not share mutable terrain data", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const first =
      instantiateBattlefieldTemplate(template);

    const second =
      instantiateBattlefieldTemplate(template);

    const originalColumns =
      template.grid.dimensions.columns;

    first.battlefield.grid.dimensions.columns =
      99;

    expect(
      second.battlefield.grid.dimensions.columns,
    ).toBe(originalColumns);

    expect(template.grid.dimensions.columns)
      .toBe(originalColumns);
  });

  it("does not share mutable object data", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const first =
      instantiateBattlefieldTemplate(template);

    const second =
      instantiateBattlefieldTemplate(template);

    const originalCount =
      template.objectLayer.objects.length;

    first.battlefield.objectLayer.objects
      .splice(0);

    expect(
      second.battlefield.objectLayer.objects,
    ).toHaveLength(originalCount);

    expect(
      template.objectLayer.objects,
    ).toHaveLength(originalCount);
  });

  it("does not mutate the original template", () => {
    const template =
      createBattlefieldTemplate(createSource());

    const before = structuredClone(template);

    instantiateBattlefieldTemplate(template);

    expect(template).toEqual(before);
  });
});
