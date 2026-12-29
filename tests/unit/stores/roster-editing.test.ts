import { describe, expect, it } from "vitest";
import { getFactionPresentation } from "../../../src/features/combatants/presentation";
import { getInspectorStats } from "../../../src/features/combatants/inspector/inspector-data";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../../src/content/catalog";
import {
  createArmorInstance, createWeaponInstance, createAmmunitionStack, duplicateCombatant,
} from "../../../src/domain/factories";
import { deriveSheetValues, getWoundSummary, resolveSheet } from "../../../src/domain/rules";
import { safeImportEncounter, serializeEncounter } from "../../../src/domain/serialization";
import { newSheet, openSheet, updateSheetDraft } from "../../../src/features/editor/roster-editor";
import { createDevelopmentTemplate } from "../../../src/features/editor/deployment-content";
import { createEncounterStore } from "../../../src/stores/encounter-store";

const armor = WORKSPACE_INDEX.armor;
const handgun = WORKSPACE_INDEX.skills!.get("handgun")!;

function setup(mode: "quick" | "advanced" = "quick") {
  const store = createEncounterStore();
  const api = store.getState();
  api.setMode("edit");
  api.createBattlefield({name: "Hangar", columns: 8, rows: 8});
  const current = () => store.getState().encounter;
  const before = current();
  const actor = newSheet(before.id, mode);
  actor.identity.name = "Courier";
  actor.stats.base.REF = 7;
  const save = () => api.editRoster(before, {type: "add", actor});
  return { api, current, before, actor, save, store };
}

describe("Sheet calculations", () => {
  it("rounds the average before multiplying, with no creation budget (Core pp. 79–80)", () => {
    const {actor} = setup("advanced");
    Object.assign(actor.stats.base, { BODY: 12, WILL: 5, EMP: 6 });
    expect(deriveSheetValues(actor.stats.base)).toEqual({ maximumHP: 55, humanity: 60, deathSave: 12 });
    actor.humanity = {current: 39, maximum: 54};
    expect(resolveSheet(actor, armor).stats.EMP.effectiveValue).toBe(3);
    expect(actor.stats.base.EMP).toBe(6);
  });

  it.each([[35, "unwounded"], [18, "lightly-wounded"], [17, "seriously-wounded"],
    [0, "mortally-wounded"], [-1, "mortally-wounded"]])("classifies %i HP (Core p. 186)", (hp, state) => {
    const {actor} = setup();
    Object.assign(actor.health.hitPoints, { maximum: 35, current: hp });
    expect(getWoundSummary(actor.health)).toEqual({seriousThreshold: 18, state});
    expect(actor.health.lifeState).toBe("alive");
  });

  it("applies the worst worn penalty once and highest current SP per location (pp. 96, 184)", () => {
    const {actor} = setup();
    actor.stats.base.MOVE = 3;
    actor.stats.base.DEX = 6;
    for (const id of ["flak", "medium-armorjack", "light-armorjack"]) {
      const piece = createArmorInstance(armor.get(id)!, "head");
      piece.equipped = true;
      if (id === "flak") piece.currentSP = 6;
      actor.inventory.armor.push(piece);
    }
    const result = resolveSheet(actor, armor);
    expect(result.sp).toEqual({head:12, body:0});
    expect(result.stats.REF.effectiveValue).toBe(3);
    expect(result.stats.DEX.effectiveValue).toBe(2);
    expect(result.stats.MOVE.effectiveValue).toBe(0);
    expect(result.stats.WILL.effectiveValue).toBe(0);
    actor.inventory.armor[0].equipped = false;
    expect(resolveSheet(actor, armor).armorPenalty).toBe(-2);
  });

  it("requires a complete Bodyweight Suit and independent SP, with at most one worn (p. 350)", () => {
    const {actor, save} = setup();
    const suit = armor.get("bodyweight-suit")!;
    const head = createArmorInstance(suit, "head");
    head.equipped = true;
    actor.inventory.armor.push(head);
    expect(save).toThrow(/both locations/);
    const body = createArmorInstance(suit, "body");
    actor.inventory.armor.push(body);
    expect(save).toThrow(/both locations/);
    body.equipped = true;
    body.currentSP = 3;
    actor.inventory.armor.push({...head,id:"head2"},{...body,id:"body2"});
    expect(save).toThrow(/one worn/);
    actor.inventory.armor.splice(2);
    expect(resolveSheet(actor, armor).sp).toEqual({head:11,body:3});
    save();
  });

  it("captures an armored NPC base without adding REF or existing modifiers twice (pp. 412, 415)", () => {
    const {actor, save, current, api} = setup();
    const piece = createArmorInstance(armor.get("heavy-armorjack")!, "body");
    piece.equipped = true;
    actor.inventory.armor.push(piece);
    actor.skills.push({skillId:"handgun",mode:"base",base:11,includedModifierIds:["gear"]});
    actor.skillModifiers.push({id:"gear",skillId:"handgun",source:"Gear",value:1});
    save();
    const stored = current().combatants[0];
    expect(stored.skills[0]).toMatchObject({referenceStatValue:5});
    expect(resolveSheet(stored, armor).skill(handgun).finalBase).toBe(11);
    const draft = structuredClone(stored);
    draft.inventory.armor[0].equipped = false;
    api.editRoster(current(), {type:"edit",actor:draft});
    expect(resolveSheet(current().combatants[0], armor).skill(handgun).finalBase).toBe(13);
    expect(stored.inventory.armor[0].equipped).toBe(true);
  });

  it("supports an unarmored reference, an additional bonus and an explicit status", () => {
    const {actor} = setup();
    actor.skills.push({skillId:"handgun",mode:"base",base:11,referenceStatValue:7});
    actor.inventory.armor.push({...createArmorInstance(armor.get("flak")!, "head"), equipped:true});
    actor.statusEffects.push({
      id:"s", definitionId:"manual", targetCombatantId:actor.id, duration:{type:"indefinite"},
      statModifiers:[{ id:"boost", source:"Test", value:2, stat:"REF" }],
      skillModifiers:[{ id:"gear", source:"Test", value:1, skillId:"handgun" }], checkModifiers:[],
    });
    expect(resolveSheet(actor, armor).skill(handgun).finalBase).toBe(10);
  });
});

describe("Preparation roster", () => {
  it("round-trips experienced characters, multiple Roles and distinct specializations", () => {
    const {actor, save, current} = setup("advanced");
    actor.roles.roles = [{roleId:"netrunner",rank:7},{roleId:"solo",rank:3}];
    actor.skills = ["Norwegian","Spanish"].map((specialization) => ({
      skillId:"language",mode:"level",level:9,specialization,
    }));
    actor.stats.base.INT = 8;
    actor.stats.base.LUCK = 6;
    actor.luck = {available:true,maximum:6,remaining:1};
    actor.health.hitPoints = {maximumMode:"manual", maximum:51, current:24};
    save();
    const saved = current();
    const result = safeImportEncounter(serializeEncounter(saved), {catalog:WORKSPACE_CONTENT});
    expect(result.success && result.encounter).toEqual(saved);
    expect(resolveSheet(saved.combatants[0], armor).skill(WORKSPACE_INDEX.skills!.get("language")!, "Spanish").finalBase).toBe(17);
  });

  it.each(["strict","assisted","sandbox"] as const)("rejects invalid data atomically in %s", (mode) => {
    const {actor, save, current, before, store} = setup();
    before.settings.ruleMode = mode;
    actor.skills = [{skillId:"unknown",mode:"base",base:11}];
    expect(save).toThrow(/Unknown skill/);
    actor.skills[0].skillId = "language";
    expect(save).toThrow(/specialization/i);
    actor.skills[0].specialization = "Spanish";
    actor.skills.push({...actor.skills[0],specialization:" spanish "});
    expect(save).toThrow(/Duplicate skill/);
    actor.skills = [];
    actor.luck.remaining = 2;
    expect(save).toThrow(/Luck resource state is inconsistent/);
    expect(current()).toBe(before);
    expect(store.getState().editorHistory.past).toHaveLength(0);
  });

  it("preserves identity and deployment on edit and remaps gear and statuses on copy", () => {
    const {api, current, actor, save} = setup();
    const weapon = createWeaponInstance(WORKSPACE_INDEX.weapons.get("medium-pistol")!);
    actor.inventory.weapons.push(weapon);
    actor.inventory.ammunition.push(createAmmunitionStack(WORKSPACE_CONTENT.ammunition[0], 10));
    actor.loadout = {activeWeaponId:weapon.id,hands:[{hand:"right",equipmentInstanceId:weapon.id}]};
    actor.statusEffects.push({
      id:"s",definitionId:"note",targetCombatantId:actor.id,duration:{type:"indefinite"},
      statModifiers:[],skillModifiers:[],checkModifiers:[],
    });
    save();
    api.deployCombatant(actor.id,{x:1,y:1});
    actor.identity.name = "Updated";
    api.editRoster(current(),{type:"edit",actor});
    const original = current().combatants[0];
    expect(original.position).toEqual({x:1,y:1});
    const copy = duplicateCombatant(original);
    expect(copy.id).not.toBe(original.id);
    expect(copy.loadout.activeWeaponId).not.toBe(weapon.id);
    expect(copy.loadout.hands[0].equipmentInstanceId).toBe(copy.inventory.weapons[0].id);
    expect(copy.statusEffects[0].targetCombatantId).toBe(copy.id);
    expect(copy.statusEffects[0].id).not.toBe("s");
    expect(copy.controlMode).toBe("manual");
    api.editRoster(current(), {type:"add",actor:copy});
    copy.inventory.ammunition[0].quantity = 2;
    expect(current().combatants[1].inventory.ammunition[0].quantity).toBe(10);
    expect(current().combatants[1].position).toBeNull();
    api.editRoster(current(), {type:"remove",id:original.id});
    expect(current().combatants).toHaveLength(1);
    api.undoEdit();
    expect(current().combatants[0]).toBe(original);
    api.redoEdit();
    expect(current().combatants[0].id).toBe(copy.id);
  });

  it("blocks stale forms, non-preparation edits and disabled homebrew templates", () => {
    const {api, before, save, actor, current} = setup();
    const template = createDevelopmentTemplate("security","Guard");
    template.source.origin = "homebrew";
    expect(() => api.addCombatant(template)).toThrow(/homebrew/);
    api.setMode("combat");
    expect(save).toThrow(/Edit mode/);
    api.setMode("edit");
    api.loadEncounter({...before,status:"paused"});
    api.setMode("edit");
    expect(save).toThrow(/editor changed/);
    expect(() => api.editRoster(current(),{type:"add",actor})).toThrow(/preparation/);
  });
});

describe("Sheet editor regression cases", () => {
  it("tracks full derived HP without healing injured sheets or overwriting manual maxima", () => {
    const { actor } = setup("advanced");
    const full = updateSheetDraft(actor, (a) => {
      a.stats.base.BODY = 8;
      a.stats.base.WILL = 5;
    });
    expect(full.health.hitPoints).toMatchObject({ maximum: 45, current: 45 });
    expect(actor.health.hitPoints.current).toBe(10);
    const injured = updateSheetDraft(full, (a) => { a.health.hitPoints.current = 33; });
    const revised = updateSheetDraft(injured, (a) => { a.stats.base.WILL = 7; });
    expect(revised.health.hitPoints).toMatchObject({ maximum: 50, current: 33 });
    const manual = updateSheetDraft(revised, (a) => {
      a.health.hitPoints.maximumMode = "manual";
      a.stats.base.BODY = 11;
    });
    expect(manual.health.hitPoints).toEqual({ maximum: 50, current: 33, maximumMode: "manual" });
  });

  it("keeps legacy base fallback and inspector values in sync", () => {
    const { actor } = setup();
    actor.skills.push({ skillId:"handgun", mode:"base", base:13 });
    actor.inventory.armor.push({ ...createArmorInstance(armor.get("flak")!, "head"), equipped:true });
    const opened = openSheet(actor);
    expect(opened.skills[0]).toMatchObject({ referenceStatValue:7 });
    expect(resolveSheet(opened, armor).skill(handgun).finalBase).toBe(9);
    expect(getInspectorStats(opened).find((s) => s.key === "REF")).toMatchObject({base:7,effective:3});
    expect(actor.skills[0]).not.toHaveProperty("referenceStatValue");
  });

  it("rejects invalid inventory, automated control and foreign encounter references", () => {
    const { actor, save, current, before } = setup();
    actor.encounterId = "foreign";
    expect(save).toThrow(/another encounter/);
    actor.encounterId = before.id;
    actor.controlMode = "automated";
    expect(save).toThrow(/manual/);
    actor.controlMode = "manual";
    const weapon = createWeaponInstance(WORKSPACE_INDEX.weapons.get("very-heavy-pistol")!);
    actor.inventory.weapons.push(weapon);
    weapon.loadedAmmo = [{ammunitionDefinitionId:"basic-medium-pistol",quantity:4}];
    expect(save).toThrow(/incompatible/);
    weapon.loadedAmmo = [{ammunitionDefinitionId:"basic-very-heavy-pistol",quantity:9}];
    expect(save).toThrow(/capacity/);
    expect(current()).toBe(before);
  });

  it("respects directed faction relationships and protects assigned factions", () => {
    const {api, actor, current, before} = setup();
    const factions = {
      factions: ["a","b","c"].map((id) => ({id,name:id,color:"#aaaaaa"})),
      relationships: [{fromFactionId:"a", toFactionId:"b", disposition:"hostile" as const}],
    };
    api.editRoster(before, {type:"factions",factions});
    expect(getFactionPresentation(current().factions)).toEqual({
      a:{name:"a",tone:"friendly"}, b:{name:"b",tone:"hostile"}, c:{name:"c",tone:"neutral"},
    });
    factions.factions.reverse();
    expect(current().factions.factions[0].id).toBe("a");
    api.editRoster(current(), {type:"factions",factions});
    expect(getFactionPresentation(current().factions).b.tone).toBe("neutral");
    api.undoEdit();
    expect(getFactionPresentation(current().factions).b.tone).toBe("hostile");
    actor.factionId = "b";
    api.editRoster(current(), {type:"add",actor});
    const assigned = current();
    expect(() => api.editRoster(assigned, {
      type:"factions", factions:{factions:[],relationships:[]},
    })).toThrow(/faction/);
    expect(current()).toBe(assigned);
    expect(assigned.combatants[0].controlMode).toBe("manual");
  });

  it("rejects a stale sheet after deployment without disturbing editor history", () => {
    const {api, actor, current, save, store} = setup();
    save();
    const prior = current();
    api.deployCombatant(actor.id,{x:3,y:4});
    const deployed = store.getState();
    expect(() => api.editRoster(prior,{type:"edit",actor})).toThrow(/editor changed/);
    expect(store.getState()).toBe(deployed);
    api.undoEdit();
    expect(current()).toBe(prior);
  });
});
