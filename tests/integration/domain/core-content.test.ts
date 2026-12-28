import { describe, expect, it } from "vitest";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../../src/content/catalog";
import {
  CORE_AMMUNITION, CORE_ARMOR, CORE_PISTOLS, CORE_ROLE_DEFINITIONS, CORE_SKILLS,
} from "../../../src/content/core";
import { validateCatalog } from "../../../src/domain/validation";

describe("Core sheet catalog", () => {
  it("matches the 66 families by linked STAT (pp. 82–85, 131–142)", () => {
    const byStat = {
      WILL: "concentration endurance resist-torture-drugs",
      INT: "conceal-reveal-object lip-reading perception tracking accounting animal-handling bureaucracy business composition criminology cryptography deduction education gamble language library-search local-expert science tactics wilderness-survival",
      DEX: "athletics contortionist dance stealth brawling evasion martial-arts melee-weapon",
      REF: "drive-land-vehicle pilot-air-vehicle pilot-sea-vehicle riding archery autofire handgun heavy-weapons shoulder-arms",
      COOL: "acting bribery interrogation persuasion personal-grooming streetwise trading wardrobe-style",
      EMP: "conversation human-perception",
      TECH: "play-instrument air-vehicle-tech basic-tech cybertech demolitions electronics-security-tech first-aid forgery land-vehicle-tech paint-draw-sculpt paramedic photography-film pick-lock pick-pocket sea-vehicle-tech weaponstech",
    };
    expect(CORE_SKILLS).toHaveLength(66);
    for (const [stat, ids] of Object.entries(byStat)) {
      expect(CORE_SKILLS.filter((s) => s.stat === stat).map((s) => s.id).sort())
        .toEqual(ids.split(" ").sort());
    }
    expect(CORE_SKILLS.filter((s) => s.costMultiplier === 2).map((s) => s.id)).toEqual([
      "pilot-air-vehicle", "martial-arts", "autofire", "heavy-weapons",
      "demolitions", "electronics-security-tech", "paramedic",
    ]);
    expect(CORE_SKILLS.filter((s) => s.requiresSpecialization).map((s) => s.id)).toEqual([
      "language", "local-expert", "science", "martial-arts", "play-instrument",
    ]);
  });

  it("records all ten Roles and printed references (pp. 143–161)", () => {
    expect(CORE_ROLE_DEFINITIONS).toHaveLength(10);
    for (const item of [...CORE_SKILLS, ...CORE_ROLE_DEFINITIONS, ...CORE_ARMOR,
      ...CORE_AMMUNITION, ...CORE_PISTOLS]) {
      expect(item.source.origin).toBe("official");
      expect(item.source.reference?.pages.length).toBeGreaterThan(0);
    }
  });

  it("uses per-purchase armor values (pp. 97, 185, 350)", () => {
    expect(CORE_ARMOR.map((a) => [a.id, a.stoppingPower, a.armorPenalty, a.costEb])).toEqual([
      ["leathers",4,0,20], ["kevlar",7,0,50], ["light-armorjack",11,0,100],
      ["bodyweight-suit",11,0,1000], ["medium-armorjack",12,-2,100],
      ["heavy-armorjack",13,-2,500], ["flak",15,-4,500], ["metalgear",18,-4,5000],
    ]);
  });

  it("preserves standard pistol and basic ammunition data (pp. 94, 341–345)", () => {
    expect(CORE_PISTOLS.map((w) => [
      w.id, w.ammunitionFeed.type === "magazine" && w.ammunitionFeed.capacity,
      w.attackProfiles[0].damage?.count, w.attackProfiles[0].rateOfFire, w.concealable, w.costEb,
    ])).toEqual([
      ["medium-pistol",12,2,2,true,50], ["heavy-pistol",8,3,2,true,100],
      ["very-heavy-pistol",8,4,1,false,100],
    ]);
    for (const weapon of CORE_PISTOLS) {
      expect(weapon).toMatchObject({ handsRequired: 1, attachmentSlots: 3, exotic: false });
      expect(weapon.attackProfiles[0]).toMatchObject({skillId: "handgun", damage: {sides: 6}});
      expect(CORE_AMMUNITION.find((a) => a.ammunitionTypeId === weapon.id))
        .toMatchObject({ costEb: 10, unitsPerPurchase: 10, variantId: "basic" });
    }
  });

  it("validates combined content and detects missing and duplicate skill IDs", () => {
    expect(validateCatalog(WORKSPACE_CONTENT).issues).toEqual([]);
    expect(WORKSPACE_INDEX.skills?.size).toBe(66);
    expect(validateCatalog({ ...WORKSPACE_CONTENT, skills: [] }).valid).toBe(false);
    expect(validateCatalog({ ...WORKSPACE_CONTENT, skills: [...CORE_SKILLS, CORE_SKILLS[0]] }).valid).toBe(false);
  });
});
