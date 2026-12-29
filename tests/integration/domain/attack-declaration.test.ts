import { expect, it } from "vitest";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../../src/content/catalog";
import { committedTransactions, type AttackChoice, type CombatCommand } from "../../../src/domain/combat/contracts";
import { assessTarget, attackDistance } from "../../../src/domain/combat/targeting";
import { createArmorInstance, createWeaponInstance } from "../../../src/domain/factories";
import type { CombatantInstance, Encounter } from "../../../src/domain/models";
import { sessionLog } from "../../../src/features/combat-log/session-log";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { driver } from "./combat-driver";

const range = { type: "range" } as const;
const evade = { type: "evasion", luck: 1 } as const;
function setup(id = "heavy-pistol", configure?: (a: CombatantInstance, b: CombatantInstance) => void) {
  const d = driver([6, 3], ([a,b]) => {
    a.stats.base.REF = 8;
    b.stats.base.REF = 8;
    b.luck = { available: true, maximum: 5, remaining: 5 };
    const def = WORKSPACE_INDEX.weapons.get(id)!;
    const w = createWeaponInstance(def);
    if (def.ammunitionFeed.type === "magazine") {
      w.loadedAmmo = [{ ammunitionDefinitionId: "basic-" + def.ammunitionFeed.compatibleAmmoTypeIds[0], quantity: 1 }];
    }
    a.inventory.weapons = [w];
    a.loadout = { activeWeaponId: w.id, hands: [{ hand: "right", equipmentInstanceId: w.id }] };
    if (def.handsRequired === 2) a.loadout.hands.push({ hand: "left", equipmentInstanceId: w.id });
    configure?.(a,b);
  });
  d.start();
  const encounter = () => d.read().encounter;
  const turn = encounter().combat.currentTurn!;
  const [a,b] = encounter().combatants;
  const at = { actorId: a.id, turnId: turn.id };
  const choice: AttackChoice = {
    weaponId: a.inventory.weapons[0].id, profileId: WORKSPACE_INDEX.weapons.get(id)!.attackProfiles[0].id,
    target: { type: "combatant", combatantId: b.id }, luck: 1,
    defense: id.includes("melee") ? evade : range,
  };
  const command = (patch: Partial<AttackChoice> = {}) =>
    ({ type: "declare-attack" as const, ...at, choice: { ...choice, ...patch } });
  const pending = () => d.read().session!.pendingAttack!;
  const cancel = () => ({ type: "cancel-attack" as const, ...at, declarationId: pending().record.declarationId });
  const preview = (map: Encounter = encounter(), patch: Partial<AttackChoice> = {}) =>
    assessTarget({ encounter: map, index: WORKSPACE_INDEX, catalog: WORKSPACE_CONTENT }, a.id, { ...choice, ...patch });
  return { ...d, a,b,at, choice, command, pending, cancel, encounter, preview };
}

it("locks a single shot without spending, rolling or mutating the previous state (Core pp. 130, 169, 172–173)", () => {
  const g = setup();
  const before = structuredClone(g.encounter());
  const old = g.encounter();
  const input = g.command({ defense: { ...evade } });
  const revision = g.read().revision;
  const dice = g.random.remaining;
  g.send(input);
  input.choice.luck = 4;
  expect(g.pending().record.choice.luck).toBe(1);
  expect(g.pending().assessment).toMatchObject({ distance: 4, dv: 13, canEvade: true, rof: 2, ammunitionCost: 1 });
  expect(g.pending().revision).toBe(revision + 1);
  expect(old).toEqual(before);
  expect(g.encounter().combatants).toEqual(before.combatants);
  expect(g.encounter().combat).toEqual(before.combat);
  expect(g.random.remaining).toBe(dice);
  expect(captureRecovery(g.read())).toBeNull();
  g.reject(g.command());
  g.reject(g.cancel(), revision);
  g.reject({ ...g.cancel(), declarationId: "other" });
  g.reject({ type: "move", ...g.at, budget: "standard", destination: { x: 2, y: 7 } });
  g.reject({ type: "weapon", ...g.at, weaponId: g.choice.weaponId, handling: { operation: "drop" } });
  g.reject({ type: "end-turn", ...g.at });
  g.reject({ type: "pause" });
  g.send(g.cancel());
  expect(g.pending()).toBeUndefined();
  expect(g.encounter().combat).toEqual(before.combat);
  expect(g.encounter().combatants).toEqual(before.combatants);
  expect(g.random.remaining).toBe(dice);
});

it("records paired declarations in the attack log and validates them after movement, drop and recovery", () => {
  const g = setup();
  const saved = captureRecovery(g.read());
  g.send(g.command());
  expect(restoreRecovery(saved).session?.pendingAttack).toBeUndefined();
  g.send(g.cancel());
  g.send({ type: "move", ...g.at, destination: { x: 2, y: 7 }, budget: "standard" });
  g.send(g.command());
  g.send(g.cancel());
  g.send({ type: "weapon", ...g.at, weaponId: g.choice.weaponId, handling: { operation: "drop" } });
  const state = restoreRecovery(JSON.parse(JSON.stringify(captureRecovery(g.read()))));
  expect(state.encounter).toEqual(g.encounter());
  const log = sessionLog(state.encounter, state.session).entries.filter(e => e.category === "attack");
  expect(log).toHaveLength(4);
  expect(log[0].targetIds).toEqual([g.b.id]);
  expect(log[0].details?.join(" ")).toContain("Range DV 13");
  expect(log[1].message).toContain("cancelled");
  expect(committedTransactions(state.session!).flatMap(t => t.events).some(e => e.type === "attack.resolved")).toBe(false);
});

it("rejects stale, spoofed, unsupported and out-of-turn declarations", () => {
  const g = setup();
  g.reject(g.command(), g.read().revision - 1);
  g.reject({ ...g.command(), actorId: g.b.id });
  g.reject({ ...g.command(), turnId: "old" });
  g.reject(g.command({ weaponId: g.b.inventory.weapons[0].id }));
  g.reject(g.command({ profileId: "autofire" }));
  g.reject(g.command({ target: { type: "combatant", combatantId: g.a.id } }));
  g.reject(g.command({ target: { type: "combatant", combatantId: "unknown" } }));
  for (const override of [{ dv: 1 }, { distance: 0 }, { aimed: true }, { roll: 10 }, { cost: 0 }]) {
    g.reject({ ...g.command(), choice: { ...g.choice, ...override } } as CombatCommand);
  }
  g.send({ type: "pause" });
  g.reject(g.command());
  g.send({ type: "resume" });
  g.send({ type: "object", ...g.at, action: { kind: "use-object", notes: "Switch", target: { type: "self" } }, outcome: "On" });
  g.reject(g.command());
  g.send({ type: "complete", outcome: "victory" });
  g.reject(g.command());
});

it.each(["stowed","malfunction","empty","destroyed","dropped"])("rejects a %s weapon", reason => {
  const g = setup("heavy-pistol", a => {
    const w = a.inventory.weapons[0];
    if (reason === "stowed") a.loadout.hands = [];
    if (reason === "malfunction") w.malfunctioned = true;
    if (reason === "empty") w.loadedAmmo = [];
    if (reason === "destroyed") w.condition = "destroyed";
  });
  if (reason === "dropped") g.send({ type: "weapon", ...g.at, weaponId: g.choice.weaponId, handling: { operation: "drop" } });
  g.reject(g.command());
});

it("keeps training profiles unavailable", () => {
  const g = driver();
  g.start();
  const { combatants, combat } = g.read().encounter;
  g.reject({ type: "declare-attack", actorId: g.ids[0], turnId: combat.currentTurn!.id,
    choice: { weaponId: combatants[0].inventory.weapons[0].id, profileId: "fixture-pistol-single-shot",
      luck: 0, defense: range, target: { type: "combatant", combatantId: g.ids[1] } } });
});

it("uses effective REF for the optional defense, checks independent LUCK and preserves Quick NPC bases", () => {
  const g = setup("heavy-pistol", (a,b) => {
    const armor = createArmorInstance(WORKSPACE_INDEX.armor.get("medium-armorjack")!, "body");
    armor.equipped = true;
    b.inventory.armor.push(armor);
    a.skills = [{ skillId: "handgun", mode: "base", base: 14 }];
  });
  expect(g.preview()).toMatchObject({ reflex: 6, canEvade: false, base: 14 });
  g.reject(g.command({ defense: evade }));
  g.reject(g.command({ luck: 99 }));
  g.send(g.command());
  const h = setup();
  h.reject(h.command({ defense: { ...evade, luck: 99 } }));
  h.send(h.command({ defense: evade }));
});

it("rechecks the next range band after a committed movement segment", () => {
  const g = setup("assault-rifle", (_, b) => { b.position = { x: 5, y: 8 }; });
  expect(g.preview()).toMatchObject({ distance: 8, dv: 16 });
  g.send({ type: "move", ...g.at, budget: "standard", destination: { x: 2, y: 8 } });
  g.send(g.command());
  expect(g.pending().assessment).toMatchObject({ distance: 6, dv: 17 });
});

it("permits diagonal melee in reach even on four-directional maps (Core p. 176)", () => {
  const g = setup("medium-melee-1h", (_, b) => { b.position = { x: 2, y: 7 }; b.stats.base.REF = 6; });
  const copy = structuredClone(g.encounter());
  copy.battlefield.grid.movementMode = "four-directional";
  expect(g.preview(copy)).toMatchObject({ distance: 2, melee: true, dv: null, canEvade: true });
  expect(attackDistance({ x: 2, y: 9 }, { x: 5, y: 5 })).toBe(8);
  g.reject(g.command({ defense: range }));
  g.send(g.command());
  const far = setup("medium-melee-1h");
  far.reject(far.command());
});

function wallAt(map: Encounter, x: number, y = 8) {
  return map.battlefield.objectLayer.objects.find(o => o.anchor.x === x && o.anchor.y === y)!;
}
function wallTarget(map: Encounter): AttackChoice["target"] {
  const wall = wallAt(map, 10);
  return { type: "object", objectId: wall.id, sectionId: wall.sections[0].id };
}

it("rejects a blocked combatant and allows the intervening intact section itself (Core p. 182)", () => {
  const g = setup("heavy-pistol", (_, b) => { b.position = { x: 11, y: 8 }; });
  expect(g.preview().issues).toHaveLength(2);
  g.reject(g.command());
  const target = wallTarget(g.encounter());
  g.reject(g.command({ target, defense: evade }));
  g.send(g.command({ target }));
  expect(g.pending().assessment).toMatchObject({ distance: 18, dv: 20, canEvade: false, issues: [] });
  g.send(g.cancel());
  expect(restoreRecovery(captureRecovery(g.read())).encounter).toEqual(g.encounter());
});

it("does not ignore intervening cover, even another section of the targeted object", () => {
  const g = setup();
  const map = structuredClone(g.encounter());
  const wall = wallAt(map, 10);
  const extra = structuredClone(wall.sections[0]);
  extra.id = "near";
  extra.placement = { type: "cell", position: { x: 3, y: 8 } };
  wall.sections.push(extra);
  expect(g.preview(map, { target: wallTarget(map) }).issues).toHaveLength(2);
  extra.cover!.hitPoints.current = 0;
  expect(g.preview(map, { target: wallTarget(map) }).issues).toEqual([]);
  wall.sections[0].cover!.hitPoints.current = 0;
  expect(() => g.preview(map, { target: wallTarget(map) })).toThrow(/intact/);
});

it("requires an exact section and gates melee cover declarations", () => {
  const g = setup("light-melee-1h");
  g.reject(g.command({ target: wallTarget(g.encounter()) }));
  const h = setup();
  h.reject(h.command({ target: { type: "object", objectId: wallAt(h.encounter(),10).id, sectionId: "missing" } }));
});

it.each(["blocksVision", "blocksAttacks"] as const)("keeps %s independent at a conservative diagonal corner", channel => {
  const g = setup();
  const map = structuredClone(g.encounter());
  const section = wallAt(map, 10).sections[0];
  section.placement = { type: "cell", position: { x: 2, y: 8 } };
  section.blockingOverride = { blocksVision: false, blocksAttacks: false, [channel]: true };
  expect(g.preview(map).issues).toHaveLength(1);
  expect(g.preview(map).issues[0]).toMatch(channel === "blocksVision" ? /Sight/ : /Attack/);
  section.cover!.hitPoints.current = 0;
  expect(g.preview(map).issues).toEqual([]);
});

it.each([true,false])("clips both channels at edge cover and ignores the far cell, reversed = %s", reverse => {
  const g = setup();
  const map = structuredClone(g.encounter());
  const section = wallAt(map, 10).sections[0];
  const near = { x: 4, y: 8 };
  const far = { x: 5, y: 8 };
  section.placement = { type: "edge", edge: reverse ? { from: far, to: near } : { from: near, to: far } };
  section.blockingOverride = { blocksVision: false };
  const behind = wallAt(map, 10, 9).sections[0];
  behind.placement = { type: "cell", position: far };
  expect(g.preview(map, { target: wallTarget(map) })).toMatchObject({ distance: 8, dv: 15, issues: [] });
  behind.placement = { type: "cell", position: near };
  expect(g.preview(map, { target: wallTarget(map) }).issues).toHaveLength(2);
});

it("rejects unavailable pistol bands even when a defender can evade (Core p. 173)", () => {
  const g = setup();
  const map = structuredClone(g.encounter());
  map.battlefield.grid.dimensions.columns = 110;
  map.combatants[1].position = { x: 102, y: 8 };
  map.battlefield.objectLayer.objects = [];
  expect(g.preview(map, { defense: evade })).toMatchObject({
    distance: 202, dv: null, canEvade: true, issues: ["No single-shot DV at this distance."],
  });
});

it("preserves check and interruption locks", () => {
  const g = setup();
  g.send({ type: "declare", check: { task: "Search", actor: { actorId: g.a.id,
    skillId: "perception", isAction: false, mode: "manual", luck: 0, modifiers: [] },
    opposition: { kind: "difficulty", dv: 13 } } });
  g.reject(g.command());
  g.send({ type: "cancel-check", checkId: g.read().session!.pending!.id });
  g.send({ type: "hold", ...g.at, action: { kind: "use-object", target: { type: "self" }, notes: "Lever" },
    trigger: { type: "event", description: "Door opens" } });
  g.reject(g.command());
  g.end();
  const at = { turnId: g.encounter().combat.currentTurn!.id, actorId: g.b.id };
  g.send({ type: "trigger", ...at, heldId: g.encounter().combat.heldActions[0].id });
  g.reject({ ...g.command(), ...at });
});

it.each(["unpaired","distance","target","credit","transfer","id"])("rejects corrupt declaration history · %s", issue => {
  const g = setup();
  g.send(g.command());
  g.send(g.cancel());
  const data = structuredClone(captureRecovery(g.read())!);
  const pair = data.transactions.flatMap(t => t.events).filter(e => e.type === "attack.declaration");
  for (const e of pair) {
    if (issue === "distance") e.payload.distance += 2;
    if (issue === "target") e.payload.choice.target = { type: "combatant", combatantId: g.a.id };
    if (issue === "credit") e.payload.choice.luck = 90;
    if (issue === "transfer") Object.assign(e.payload, { spent: 1 });
    if (issue === "id") e.payload.declarationId = "other";
  }
  if (issue === "unpaired") data.transactions.pop();
  expect(() => restoreRecovery(data)).toThrow();
});

it("validates cancelled history against the original LUCK when a later Skill Check spends it", () => {
  const g = setup();
  g.send(g.command({ luck: 5 }));
  g.send(g.cancel());
  g.send({ type: "declare", check: { task: "Observe", actor: { actorId: g.a.id, skillId: "perception",
    isAction: false, mode: "manual", luck: 2, modifiers: [] }, opposition: { kind: "difficulty", dv: 13 } } });
  g.send({ type: "resolve", checkId: g.read().session!.pending!.id, actor: { initialRoll: 7 } });
  g.reject(g.command({ luck: 5 }));
  g.send(g.command({ luck: 3 }));
  g.send(g.cancel());
  expect(restoreRecovery(captureRecovery(g.read())).encounter).toEqual(g.encounter());
});

it("excludes undeployed targets and verifies the exact basic ammunition in a preview", () => {
  const g = setup();
  const map = structuredClone(g.encounter());
  map.combatants[1].position = null;
  expect(() => g.preview(map)).toThrow(/deployed/);
  map.combatants[0].inventory.weapons[0].loadedAmmo[0].ammunitionDefinitionId = "basic-slug";
  expect(() => g.preview(map)).toThrow(/compatible/);
});

it("does not treat a glancing trace that misses an edge as a clear shot", () => {
  const g = setup();
  const map = structuredClone(g.encounter());
  const section = wallAt(map, 10).sections[0];
  section.placement = { type: "edge", edge: { from: { x: 1, y: 1 }, to: { x: 2, y: 1 } } };
  expect(g.preview(map, { target: wallTarget(map) }).issues).toContain("The trace does not cross the selected edge.");
});

it("checks both appearances of a cancelled declaration against the committed transaction", () => {
  const g = setup();
  g.send(g.command());
  g.send(g.cancel());
  const save = structuredClone(captureRecovery(g.read())!);
  const event = save.transactions.at(-1)!.events[0];
  if (event.type !== "attack.declaration") throw new Error("Missing cancellation");
  event.payload.choice.luck++;
  expect(() => restoreRecovery(save)).toThrow();
});
