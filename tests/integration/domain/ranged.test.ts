import { expect, it } from "vitest";
import { importEncounter, serializeEncounter } from "../../../src/domain/serialization";
import { WORKSPACE_INDEX } from "../../../src/content/catalog";
import { committedTransactions, type AttackChoice } from "../../../src/domain/combat/contracts";
import { createArmorInstance, createWeaponInstance } from "../../../src/domain/factories";
import type { CombatantInstance } from "../../../src/domain/models";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { sessionLog } from "../../../src/features/combat-log/session-log";
import { driver } from "./combat-driver";

function pistol(id = "heavy-pistol") {
  const w = createWeaponInstance(WORKSPACE_INDEX.weapons.get(id)!);
  w.loadedAmmo = [{ ammunitionDefinitionId: "basic-" + id, quantity: 3 }];
  return w;
}
function equipSecond(actor: CombatantInstance, id = "heavy-pistol") {
  const w = pistol(id);
  actor.inventory.weapons.push(w);
  actor.loadout.hands.push({ hand: "left", equipmentInstanceId: w.id });
}
const auto = { mode: "automatic" } as const;
const manual = (initialRoll: number, additionalRoll?: number) => ({ mode: "manual" as const, initialRoll, additionalRoll });
function game(configure?: (a: CombatantInstance,b: CombatantInstance) => void, sequence = [10, 4, 5, 5, 5]) {
  const d = driver(sequence, ([a,b]) => {
    for (const actor of [a,b]) {
      actor.stats.base.REF = 8;
      actor.luck = { available: true, maximum: 5, remaining: 5 };
    }
    const w = pistol();
    a.inventory.weapons = [w];
    a.loadout = { activeWeaponId: w.id, hands: [{ hand: "right", equipmentInstanceId: w.id }] };
    configure?.(a,b);
  });
  d.start();
  const map = () => d.read().encounter;
  const turn = () => map().combat.currentTurn!;
  const a = () => map().combatants[0];
  const b = () => map().combatants[1];
  const at = { actorId: a().id, turnId: turn().id };
  const declare = (patch: Partial<AttackChoice> = {}, index = 0) => {
    const w = a().inventory.weapons[index];
    return { type: "declare-attack" as const, ...at, choice: {
      weaponId: w.id, profileId: WORKSPACE_INDEX.weapons.get(w.definitionId)!.attackProfiles[0].id,
      target: { type: "combatant" as const, combatantId: b().id }, luck: 0, defense: { type: "range" as const }, ...patch,
    } };
  };
  const lock = (patch?: Partial<AttackChoice>, index?: number) => {
    d.send(declare(patch, index));
    return { type: "fire" as const, ...at, declarationId: d.read().session!.pendingAttack!.record.declarationId, attack: manual(8) };
  };
  const damage = (...values: number[]) => ({ type: "damage" as const, ...at,
    declarationId: map().combat.rangedPending!.declarationId, dice: { mode: "manual" as const, values } });
  const save = () => structuredClone(captureRecovery(d.read())!);
  function reload() {
    const before = save();
    const dice = d.random.remaining;
    d.restore(restoreRecovery(JSON.parse(JSON.stringify(before))));
    expect(save()).toEqual(before);
    expect(d.random.remaining).toBe(dice);
  }
  const shot = () => committedTransactions(d.read().session!).flatMap(tx => tx.events).filter(e => e.type === "ranged.shot").at(-1)!.payload;
  return { ...d, at, map, turn, a, b, declare, lock, damage, save, reload, shot };
}

it("ties miss, pay LUCK and a round once and preserve prior snapshots (pp. 130, 172)", () => {
  const g = game();
  const fire = { ...g.lock({ luck: 1 }), attack: manual(4) };
  const before = g.read();
  g.reject(fire, before.revision - 1);
  g.reject({ ...fire, declarationId: "wrong" });
  g.reject({ ...fire, attack: manual(1) });
  g.reject({ ...fire, evasion: auto });
  g.send(fire);
  g.reject(fire);
  expect(g.shot()).toMatchObject({ hit: false, dv: 13, attack: { total: 13 } });
  expect(g.map().combat.rangedPending).toBeUndefined();
  expect(before.encounter.combatants[0].luck.remaining).toBe(5);
  expect(g.a().luck.remaining).toBe(4);
  expect(g.a().inventory.weapons[0].loadedAmmo[0].quantity).toBe(2);
  expect(g.turn().action.status).toBe("attacking");
  g.reload();
});

it("requires committed damage after reload, then preserves ROF across movement and a second recovery (pp. 169, 184)", () => {
  const g = game();
  const fire = { ...g.lock(), attack: auto };
  g.send(fire);
  expect(g.shot().attack).toMatchObject({ initialRoll: 10, additionalRoll: 4, total: 22 });
  expect(g.random.remaining).toBe(3);
  g.reload();
  const move = { type: "move", ...g.at, budget: "standard", destination: { x: 2, y: 8 } } as const;
  g.reject(move);
  g.reject({ type: "pause" });
  g.reject({ type: "abandon" });
  g.reject({ type: "end-turn", ...g.at });
  g.reject({ type: "forgo-attack", ...g.at });
  g.reject(fire);
  g.reject(g.damage(1, 2));
  const damage = { ...g.damage(), dice: auto };
  g.reject(damage, g.read().revision - 1);
  g.reject({ ...damage, declarationId: "wrong" });
  g.send(damage);
  g.reject(damage);
  expect(g.random.remaining).toBe(0);
  expect(g.b().health.hitPoints.current).toBe(31);
  expect(g.b().inventory.armor[0].currentSP).toBe(10);
  g.send(move);
  g.send({ type: "pause" });
  g.reload();
  g.send({ type: "resume" });
  g.send(g.lock());
  expect(g.shot().number).toBe(2);
  g.send(g.damage(5, 5, 1));
  expect(g.b().health.hitPoints.current).toBe(30);
  expect(g.turn().action).toMatchObject({ status: "spent", attackBudget: { attacksPerformed: 2 } });
  g.reject(g.declare());
  g.reload();
  g.end();
  g.reload();
});

it("supports independent Evasion and attack LUCK, validates both before RNG, ties favor defense (pp. 130, 172)", () => {
  const g = game((a,b) => { a.health.hitPoints.current = b.health.hitPoints.current = 12; }, [7]);
  const cmd = { ...g.lock({ luck: 1, defense: { type: "evasion", luck: 2 } }), attack: auto };
  g.reject(cmd);
  g.reject({ ...cmd, evasion: manual(10) });
  g.send({ ...cmd, evasion: manual(6) });
  expect(g.shot()).toMatchObject({ attack: { total: 14 }, evasion: { total: 14, modifiers: [] }, hit: false });
  expect([g.a().luck.remaining,g.b().luck.remaining]).toEqual([4,3]);
  g.reload();
});

it("uses Evasion in place of the range DV and Excellent +1, with no recursive critical dice (pp. 130, 172, 342)", () => {
  const g = game(a => { a.inventory.weapons[0].quality = "excellent"; });
  g.send({ ...g.lock({ defense: { type: "evasion", luck: 0 } }), attack: manual(3), evasion: manual(1, 10) });
  expect(g.shot()).toMatchObject({ dv: -3, hit: true, attack: { total: 12 } });
  g.reload();
});

it("Poor natural 1 may hit and malfunctions after paying normally, even with a recorded Base (p. 342)", () => {
  const g = game(a => {
    a.inventory.weapons[0].quality = "poor";
    a.skills = [{ skillId: "handgun", mode: "base", base: 16 }];
  });
  g.send({ ...g.lock(), attack: manual(1, 2) });
  expect(g.shot()).toMatchObject({ hit: true, malfunction: true, attack: { total: 15 } });
  g.send(g.damage(2, 3, 4));
  g.reload();
  expect(g.a().inventory.weapons[0]).toMatchObject({ malfunctioned: true, loadedAmmo: [{ quantity: 2 }] });
  g.reject(g.declare());
  g.reject({ type: "weapon", ...g.at, weaponId: g.a().inventory.weapons[0].id, handling: { operation: "clear-malfunction" } });
});

it("permits splitting across held ROF 2 sources and rejects unrelated Actions (p. 169)", () => {
  const g = game(a => { equipSecond(a); a.inventory.weapons[0].loadedAmmo[0].quantity = 1; });
  g.send({ ...g.lock(), attack: manual(2) });
  g.reject(g.declare());
  g.reject({ type: "object", ...g.at, action: { kind: "use-object", notes: "Test", target: { type: "self" } }, outcome: "On" });
  g.send({ ...g.lock({}, 1), attack: manual(3) });
  expect(g.a().inventory.weapons.map(w => w.loadedAmmo[0]?.quantity ?? 0)).toEqual([0,2]);
  g.reload();
});

it("blocks a ROF 1 follow-up, supports forfeiture, charges a whole Action for ROF 1 (p. 169)", () => {
  const g = game(a => equipSecond(a,"very-heavy-pistol"));
  g.send({ ...g.lock(), attack: manual(2) });
  g.reject(g.declare({}, 1));
  const forgo = { type: "forgo-attack", ...g.at } as const;
  g.send(forgo);
  g.reject(forgo);
  g.reload();
  const h = game(a => equipSecond(a,"very-heavy-pistol"));
  h.send(h.lock({}, 1));
  expect(h.map().combat.rangedPending).toMatchObject({ count: 4 });
  h.send(h.damage(2,2,2,2));
  h.reject(h.declare());
  h.reload();
});

it.each([[4,4,3,0],[4,4,4,1]])("applies highest SP and ablates all worn body layers only on penetration (pp. 184–186) %i %i %i", (x,y,z,loss) => {
  const g = game((_,b) => {
    for (const loc of ["body","head","body"] as const) {
      const layer = createArmorInstance(WORKSPACE_INDEX.armor.get("leathers")!, loc);
      layer.equipped = b.inventory.armor.length < 3;
      b.inventory.armor.push(layer);
    }
  });
  g.send(g.lock());
  g.send(g.damage(x,y,z));
  expect(g.b().health.hitPoints.current).toBe(35-loss);
  expect(g.b().inventory.armor.map(a => a.currentSP)).toEqual([11-loss,4-loss,4,4]);
  g.reload();
});

it.each([
  { hp: 35, sp: 11, dice: [6,6,1], critical: true, mortal: false },
  { hp: 2, sp: 0, dice: [1,1,1], critical: false, mortal: true },
  { hp: 12, sp: 0, dice: [6,6,3], critical: true, mortal: true },
])("freezes paid damage before deferred consequences and permits abandonment $hp (pp. 186–187)", ({hp,sp,dice,critical,mortal}) => {
  const g = game((_,b) => { b.health.hitPoints.current = hp; b.inventory.armor[0].currentSP = sp; });
  g.send(g.lock());
  const damage = g.damage(...dice);
  g.send(damage);
  g.reload();
  expect(g.b().health.hitPoints.current).toBe(hp - (dice.reduce((a,b) => a+b) - sp));
  expect(g.map().combat.rangedPending).toMatchObject({ type: "consequences", critical, mortal });
  g.reject(damage);
  g.reject({ type: "end-turn", ...g.at });
  g.reject({ type: "complete", outcome: "victory" });
  g.reject(g.declare());
  g.send({ type: "abandon" });
  g.reload();
});

it("gates double sixes stopped entirely by armor (p. 187)", () => {
  const g = game((_,b) => {
    const layer = createArmorInstance(WORKSPACE_INDEX.armor.get("metalgear")!, "body");
    layer.equipped = true;
    b.inventory.armor = [layer];
    b.stats.base.REF = 7;
  });
  g.send(g.lock());
  g.send(g.damage(6,6,1));
  expect(g.b().health.hitPoints.current).toBe(35);
  expect(g.map().combat.rangedPending).toMatchObject({ critical: true });
  g.reload();
});

it("reports both targets and damage from committed events", () => {
  const g = game();
  g.send(g.lock());
  g.send(g.damage(5,5,5));
  const tail = sessionLog(g.map(),g.read().session).entries.slice(-2);
  expect(tail.map(e => e.targetIds)).toEqual([[g.b().id],[g.b().id]]);
  expect(tail[0].message).toContain("Hit");
  expect(tail[1].message).toContain("35 → 31");
});

it.each(["total", "hit", "cost", "initial", "luck", "weapon", "budget", "damage", "HP", "SP", "gate", "order"])(
  "rejects inconsistent recovered %s without changing live state", issue => {
    const g = game();
    g.send({ ...g.lock({ luck: 1, defense: { type: "evasion", luck: 1 } }), attack: manual(9), evasion: manual(2) });
    g.send(g.damage(6,6,1));
    const before = g.save();
    const data = g.save();
    const events = data.transactions.flatMap(tx => tx.events);
    const shot = events.find(e => e.type === "ranged.shot")!.payload;
    const damage = events.find(e => e.type === "ranged.damage")!.payload;
    const [a,b] = data.encounter.combatants;
    switch (issue) {
      case "total": shot.attack.total++; break;
      case "hit": shot.hit = false; break;
      case "cost": shot.loadedBefore++; break;
      case "initial": delete shot.initial; break;
      case "luck": b.luck.remaining++; break;
      case "weapon": a.inventory.weapons[0].loadedAmmo[0].quantity++; break;
      case "budget": data.encounter.combat.currentTurn!.action = { status: "available" }; break;
      case "damage": damage.dice[0]--; break;
      case "HP": b.health.hitPoints.current++; break;
      case "SP": b.inventory.armor[0].currentSP++; break;
      case "gate": delete data.encounter.combat.rangedPending; break;
      case "order": data.transactions.at(-1)!.description = "fire"; break;
    }
    expect(() => restoreRecovery(data)).toThrow();
    expect(g.save()).toEqual(before);
  });

it("keeps interleaved Skill Check and shot LUCK balances and gear changes consistent", () => {
  const g = game(a => { a.loadout = { hands: [], activeWeaponId: null }; });
  const weaponId = g.a().inventory.weapons[0].id;
  g.send({ type: "weapon", ...g.at, weaponId, handling: { operation: "draw", grip: "left", accessible: true } });
  g.send({ ...g.lock({ luck: 1 }), attack: manual(2) });
  g.send({ type: "declare", check: { task: "Listen", actor: { actorId: g.a().id, skillId: "perception",
    isAction: false, mode: "manual", luck: 2, modifiers: [] }, opposition: { kind: "difficulty", dv: 13 } } });
  g.send({ type: "resolve", checkId: g.read().session!.pending!.id, actor: { initialRoll: 7 } });
  g.reload();
  g.send(g.lock({ luck: 2 }));
  g.send(g.damage(3,3,3));
  g.send({ type: "weapon", ...g.at, weaponId, handling: { operation: "drop" } });
  expect(g.a().luck.remaining).toBe(0);
  g.reload();
});

it("revalidates damage count and rejects recovery missing a required pending step", () => {
  const g = game();
  g.send(g.lock());
  const data = g.save();
  const step = data.encounter.combat.rangedPending!;
  if (step.type !== "damage") throw Error("expected damage");
  step.count++;
  expect(() => restoreRecovery(data)).toThrow();
  delete data.encounter.combat.rangedPending;
  expect(() => restoreRecovery(data)).toThrow();
});

it("restores an existing event hold interrupting split fire without granting a fresh Action", () => {
  const g = game((_,b) => {
    const w = pistol();
    b.inventory.weapons = [w];
    b.loadout = { activeWeaponId: w.id, hands: [{ hand: "left", equipmentInstanceId: w.id }] };
  });
  g.send({ type: "hold", ...g.at, action: { kind: "use-object", target: { type: "self" }, notes: "Lever" },
    trigger: { type: "event", description: "After first shot" } });
  g.end();
  const at = { actorId: g.b().id, turnId: g.turn().id };
  const declare = { ...g.declare({ weaponId: g.b().inventory.weapons[0].id,
    target: { type: "combatant", combatantId: g.a().id } }), ...at };
  g.send(declare);
  g.send({ type: "fire", ...at, declarationId: g.read().session!.pendingAttack!.record.declarationId, attack: manual(2) });
  const heldId = g.map().combat.heldActions[0].id;
  g.send({ type: "trigger", ...at, heldId });
  g.reload();
  g.reject(declare);
  g.send({ type: "execute-held", ...at, heldId, outcome: "Released" });
  g.send(declare);
  g.send({ type: "fire", ...at, declarationId: g.read().session!.pendingAttack!.record.declarationId, attack: manual(2) });
  g.reject(declare);
  g.reload();
});

it("rejects resolution of melee and cover declarations without charging or rolling", () => {
  const g = game((a,b) => {
    b.position = { x: 2, y: 7 };
    const w = createWeaponInstance(WORKSPACE_INDEX.weapons.get("medium-melee-1h")!);
    a.inventory.weapons.push(w);
    a.loadout.hands.push({ hand: "left", equipmentInstanceId: w.id });
  });
  const wall = g.map().battlefield.objectLayer.objects.find(o => o.anchor.x === 10 && o.anchor.y === 8)!;
  const cover = g.lock({ target: { type: "object", objectId: wall.id, sectionId: wall.sections[0].id } });
  g.reject({ ...cover, attack: auto });
  g.send({ type: "cancel-attack", ...g.at, declarationId: cover.declarationId });
  const melee = g.lock({ defense: { type: "evasion", luck: 0 } },1);
  g.reject({ ...melee, attack: auto, evasion: auto });
});

it.each([
  ["medium-pistol", "medium-pistol", 2, 13, 2], ["heavy-pistol", "heavy-pistol", 3, 13, 2],
  ["very-heavy-pistol", "very-heavy-pistol", 4, 13, 1], ["smg", "medium-pistol", 2, 15, 1],
  ["heavy-smg", "heavy-pistol", 3, 15, 1], ["shotgun", "slug", 5, 13, 1],
  ["assault-rifle", "rifle", 5, 17, 1], ["sniper-rifle", "rifle", 5, 30, 1],
] as const)("checks %s magazine, DV, ROF and damage at 4 m/yd (pp. 171–173)", (id, ammo, count, dv, rof) => {
  const g = game(a => {
    const def = WORKSPACE_INDEX.weapons.get(id)!;
    const w = createWeaponInstance(def);
    w.loadedAmmo = [{ ammunitionDefinitionId: "basic-" + ammo, quantity: 1 }];
    a.inventory.weapons = [w];
    a.loadout = { hands: [{ hand: "right", equipmentInstanceId: w.id }], activeWeaponId: w.id };
    if (def.handsRequired === 2) a.loadout.hands.push({ hand: "left", equipmentInstanceId: w.id });
  });
  g.send({ ...g.lock({ luck: 3 }), attack: manual(10,10) });
  expect(g.shot()).toMatchObject({ damageDice: count, dv, rof, hit: true });
  expect(g.a().inventory.weapons[0].loadedAmmo).toEqual([]);
  g.send(g.damage(...Array(count).fill(2)));
  g.reload();
});

it("restores paid Poor misses and permits clearing on a later Action (p. 342)", () => {
  const g = game(a => { a.inventory.weapons[0].quality = "poor"; });
  g.send({ ...g.lock(), attack: manual(1,9) });
  expect(g.shot()).toMatchObject({ hit: false, malfunction: true });
  g.reload();
  g.reject(g.declare());
  for (let i = 0; i < g.ids.length; i++) g.end();
  g.send({ type: "weapon", actorId: g.a().id, turnId: g.turn().id, weaponId: g.a().inventory.weapons[0].id,
    handling: { operation: "clear-malfunction" } });
  expect(g.turn().action).toEqual({ status: "spent", kind: "clear-malfunction" });
  expect(g.a().inventory.weapons[0]).toMatchObject({ malfunctioned: false, loadedAmmo: [{ quantity: 2 }] });
  g.reload();
});

it("uses applicable modifiers once on automatic opposed checks, including recorded Bases", () => {
  const g = game((a,b) => {
    a.skills = [{ skillId: "handgun", mode: "base", base: 12, includedModifierIds: ["included"] }];
    a.checkModifiers = [
      { id: "included", source: "Included", value: 1, scope: "ranged-attack" },
      { id: "other", source: "Other", value: -2, scope: "attack" },
    ];
    b.checkModifiers = [
      { id: "reaction", source: "Reaction", value: 2, scope: "skill-check" },
      { id: "action", source: "Action only", value: -3, scope: "all-actions" },
    ];
  },[6,10,2]);
  g.send({ ...g.lock({ defense: { type: "evasion", luck: 0 } }), attack: auto, evasion: auto });
  expect(g.shot()).toMatchObject({ attack: { total: 16 }, evasion: { total: 20 }, hit: false });
  expect(g.random.remaining).toBe(0);
  g.reload();
});

it("round-trips encounter v1 during the damage step and during suspension", () => {
  const g = game();
  g.send(g.lock());
  expect(importEncounter(serializeEncounter(g.map()))).toEqual(g.map());
  g.send(g.damage(6,6,5));
  expect(importEncounter(serializeEncounter(g.map()))).toEqual(g.map());
});
