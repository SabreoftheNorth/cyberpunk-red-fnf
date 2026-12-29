import { expect, it } from "vitest";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../src/content/catalog";
import { CORE_AMMUNITION, CORE_FIREARMS, CORE_MELEE, weaponPrice } from "../../src/content/core";
import { singleShotDV, type SingleShotTable } from "../../src/content/core/ranges";
import { createAmmunitionStack, createWeaponInstance } from "../../src/domain/factories";
import { importEncounter, serializeEncounter } from "../../src/domain/serialization";
import { validateCatalog, validateEquipment } from "../../src/domain/validation";
import { exportBattlefieldFile } from "../../src/features/editor/battlefield-files";
import { newSheet } from "../../src/features/editor/roster-editor";
import { captureRecovery, restoreRecovery } from "../../src/services/persistence/recovery";
import { createEncounterStore } from "../../src/stores/encounter-store";

it("links each standard firearm to its single-shot data (Core pp. 171, 173, 341–345)", () => {
  expect(CORE_FIREARMS.map(w => {
    const [p] = w.attackProfiles;
    const feed = w.ammunitionFeed;
    if (feed.type !== "magazine") throw Error(w.name);
    expect(w).toMatchObject({ defaultQuality: "standard", exotic: false, attachmentSlots: 3 });
    expect(w.attackProfiles).toHaveLength(1);
    expect(p).toMatchObject({ id: w.id + "-single-shot", mode: "single-shot", ammunitionCost: 1,
      compatibleAmmoTypeIds: feed.compatibleAmmoTypeIds, damage: { sides: 6 } });
    return [w.id, p.skillId, p.rangeTableId, p.damage?.count, p.rateOfFire, feed.capacity,
      feed.compatibleAmmoTypeIds[0], w.handsRequired, w.concealable, w.costEb];
  })).toEqual([
    ["medium-pistol","handgun","pistol",2,2,12,"medium-pistol",1,true,50],
    ["heavy-pistol","handgun","pistol",3,2,8,"heavy-pistol",1,true,100],
    ["very-heavy-pistol","handgun","pistol",4,1,8,"very-heavy-pistol",1,false,100],
    ["smg","handgun","smg",2,1,30,"medium-pistol",1,true,100],
    ["heavy-smg","handgun","smg",3,1,40,"heavy-pistol",1,false,100],
    ["shotgun","shoulder-arms","shotgun-slug",5,1,4,"slug",2,false,500],
    ["assault-rifle","shoulder-arms","assault-rifle",5,1,25,"rifle",2,false,500],
    ["sniper-rifle","shoulder-arms","sniper-rifle",5,1,4,"rifle",2,false,500],
  ]);
  expect(CORE_AMMUNITION.map(a => a.ammunitionTypeId)).toEqual([
    "medium-pistol","heavy-pistol","very-heavy-pistol","slug","rifle",
  ]);
  for (const a of CORE_AMMUNITION) expect(a).toMatchObject({
    id: "basic-" + a.ammunitionTypeId, variantId: "basic", costEb: 10, unitsPerPurchase: 10,
  });
});

it("shows quality prices without applying runtime effects (Core p. 342)", () => {
  for (const [standard, poor, excellent] of [[50,20,100], [100,50,500], [500,100,1000]]) {
    expect(weaponPrice(standard, "poor")).toBe(poor);
    expect(weaponPrice(standard, "standard")).toBe(standard);
    expect(weaponPrice(standard, "excellent")).toBe(excellent);
  }
});

it("records both designs for each melee class (Core pp. 175–176, 340)", () => {
  expect(CORE_MELEE).toHaveLength(8);
  for (const [weight, count, rof, cost] of [
    ["light",1,2,50], ["medium",2,2,50], ["heavy",3,2,100], ["very-heavy",4,1,500],
  ] as const) {
    for (const hands of [1,2]) {
      expect(WORKSPACE_INDEX.weapons.get(weight + "-melee-" + hands + "h")).toMatchObject({
        handsRequired: hands, costEb: cost, concealable: weight === "light",
        ammunitionFeed: { type: "none" }, attackProfiles: [{ mode: "melee", skillId: "melee-weapon",
          ammunitionCost: 0, damage: { count, sides: 6 }, rateOfFire: rof }],
      });
    }
  }
});

const rows: [SingleShotTable, (number | null)[]][] = [
  ["pistol",[13,15,20,25,30,30,null,null]], ["smg",[15,13,15,20,25,25,30,null]],
  ["shotgun-slug",[13,15,20,25,30,35,null,null]], ["assault-rifle",[17,16,15,13,15,20,25,30]],
  ["sniper-rifle",[30,25,25,20,15,16,17,20]],
];
it.each(rows)("checks both ends of every %s band (Core p. 173)", (id, dvs) => {
  let start = 0;
  [6,12,25,50,100,200,400,800].forEach((end, i) => {
    expect(singleShotDV(id, start)).toBe(dvs[i]);
    expect(singleShotDV(id, end)).toBe(dvs[i]);
    start = end + 1;
  });
  expect(singleShotDV(id, 801)).toBeNull();
  for (const value of [-1, 6.5, NaN, Infinity]) expect(() => singleShotDV(id, value)).toThrow();
});

it("rejects invalid Core profiles and table links without changing training content", () => {
  for (const patch of [{ rangeTableId: "missing" }, { damage: undefined }, { ammunitionCost: 0 },
    { compatibleAmmoTypeIds: ["slug"] }, { skillId: "missing" }]) {
    const catalog = structuredClone(WORKSPACE_CONTENT);
    Object.assign(catalog.weapons[0].attackProfiles[0], patch);
    expect(validateCatalog(catalog).valid).toBe(false);
  }
  expect(validateCatalog({ ...WORKSPACE_CONTENT, rangeTables: { ...WORKSPACE_CONTENT.rangeTables,
    pistol: [0] } }).valid).toBe(false);
  expect(WORKSPACE_INDEX.weapons.get("fixture-pistol")?.attackProfiles[0].damage).toBeUndefined();
});

function prepared() {
  const store = createEncounterStore();
  const api = store.getState();
  api.setMode("edit");
  api.createBattlefield({ name: "Depot", columns: 12, rows: 12 });
  const actor = newSheet(store.getState().encounter.id, "quick");
  actor.identity.name = "Guard";
  actor.stats.base.BODY = 8;
  for (const def of [...CORE_FIREARMS, ...CORE_MELEE]) {
    const weapon = createWeaponInstance(def);
    const feed = def.ammunitionFeed;
    if (feed.type === "magazine") {
      weapon.loadedAmmo = [{ ammunitionDefinitionId: "basic-" + feed.compatibleAmmoTypeIds[0], quantity: feed.capacity }];
    }
    actor.inventory.weapons.push(weapon);
  }
  actor.inventory.weapons[0].quality = "poor";
  actor.inventory.weapons[1].quality = "excellent";
  actor.inventory.ammunition = CORE_AMMUNITION.map(a => createAmmunitionStack(a, 11));
  const id = actor.inventory.weapons.find(w => w.definitionId === "shotgun")!.id;
  actor.loadout.activeWeaponId = id;
  actor.loadout.hands = [{ hand: "left", equipmentInstanceId: id }, { hand: "right", equipmentInstanceId: id }];
  api.editRoster(store.getState().encounter, { type: "add", actor });
  return store;
}

it("round trips existing and new gear, quality, IDs and hand links without changing template v1", () => {
  const store = prepared();
  const { encounter } = store.getState();
  expect(encounter.combatants[0].inventory.weapons).toHaveLength(16);
  expect(importEncounter(serializeEncounter(encounter), { catalog: WORKSPACE_CONTENT })).toEqual(encounter);
  const saved = captureRecovery(store.getState());
  expect(saved?.version).toBe(1);
  expect(restoreRecovery(JSON.parse(JSON.stringify(saved))).encounter).toEqual(encounter);
  const { json } = exportBattlefieldFile(encounter);
  expect(JSON.parse(json).formatVersion).toBe(1);
  expect(json).not.toContain("shotgun");
  store.getState().undoEdit();
  expect(store.getState().encounter.combatants).toHaveLength(0);
  store.getState().redoEdit();
  expect(store.getState().encounter.combatants).toEqual(encounter.combatants);
});

it("applies the BODY 8 exception only to two-handed melee designs (Core p. 176)", () => {
  const a = structuredClone(prepared().getState().encounter.combatants[0]);
  const valid = () => validateEquipment(a, WORKSPACE_INDEX).valid;
  a.loadout.hands.pop();
  expect(valid()).toBe(false);
  a.loadout.hands[0].equipmentInstanceId = a.inventory.weapons.find(w => w.definitionId === "heavy-melee-2h")!.id;
  expect(valid()).toBe(true);
  a.stats.base.BODY = 7;
  expect(valid()).toBe(false);
  a.stats.modifiers.push({ id: "boost", stat: "BODY", value: 1, source: "test" });
  expect(valid()).toBe(true);
  a.stats.modifiers = [];
  a.loadout.hands = [];
  expect(valid()).toBe(true);
});

it.each(["capacity","ammo","melee","hands","unknown","quality"])("rejects corrupt %s in recovery and catalog-aware import", kind => {
  const saved = structuredClone(captureRecovery(prepared().getState())!);
  const actor = saved.encounter.combatants[0];
  const weapons = actor.inventory.weapons;
  switch (kind) {
    case "capacity": weapons[0].loadedAmmo[0].quantity++; break;
    case "ammo": weapons[0].loadedAmmo[0].ammunitionDefinitionId = "basic-rifle"; break;
    case "melee": weapons[8].loadedAmmo = weapons[0].loadedAmmo; break;
    case "hands": actor.loadout.hands.pop(); break;
    case "unknown": weapons[0].definitionId = "missing"; break;
    case "quality": Object.assign(weapons[0], { quality: "missing" }); break;
  }
  expect(() => restoreRecovery(saved)).toThrow();
  expect(() => importEncounter(serializeEncounter(saved.encounter), { catalog: WORKSPACE_CONTENT })).toThrow();
});
