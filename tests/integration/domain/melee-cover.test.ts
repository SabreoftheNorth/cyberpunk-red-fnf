import { expect, it } from "vitest";
import { WORKSPACE_INDEX } from "../../../src/content/catalog";
import { type AttackChoice } from "../../../src/domain/combat/contracts";
import { createWeaponInstance } from "../../../src/domain/factories";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { sessionLog } from "../../../src/features/combat-log/session-log";
import { driver } from "./combat-driver";

const manual = (initialRoll: number, additionalRoll?: number) => ({ mode: "manual" as const, initialRoll, additionalRoll });
function game(weight = "medium", quality: "poor" | "standard" | "excellent" = "standard", breach = false) {
  const blade = createWeaponInstance(WORKSPACE_INDEX.weapons.get(weight + "-melee-1h")!);
  const gun = createWeaponInstance(WORKSPACE_INDEX.weapons.get("heavy-pistol")!);
  blade.quality = quality;
  gun.loadedAmmo = [{ ammunitionDefinitionId: "basic-heavy-pistol", quantity: 5 }];
  const d = driver([8,3,4,3], ([a,b]) => {
    a.stats.base.REF = 8;
    b.position = { x: 2, y: 7 };
    b.luck = { available: true, maximum: 5, remaining: 5 };
    a.inventory.weapons = [blade, gun];
    a.loadout = { activeWeaponId: blade.id, hands: [
      { hand: "left", equipmentInstanceId: blade.id }, { hand: "right", equipmentInstanceId: gun.id },
    ] };
  });
  if (breach) {
    const map = d.read().encounter;
    map.combatants[1].position = { x: 11, y: 8 };
    const wall = map.battlefield.objectLayer.objects.find(o => o.anchor.x === 10 && o.anchor.y === 8)!;
    wall.sections[0].cover!.hitPoints.current = 5;
  }
  d.start();
  const map = () => d.read().encounter;
  const at = { actorId: d.ids[0], turnId: map().combat.currentTurn!.id };
  const body = { type: "combatant", combatantId: d.ids[1] } as const;
  const wall = () => map().battlefield.objectLayer.objects.find(o => o.anchor.x === 10 && o.anchor.y === 8)!;
  const cover = { type: "object", objectId: wall().id, sectionId: wall().sections[0].id } as const;
  const hp = () => wall().sections[0].cover!.hitPoints.current;
  const declare = (melee: boolean, target: AttackChoice["target"] = body) => {
    const w = melee ? blade : gun;
    return { type: "declare-attack" as const, ...at, choice: {
      weaponId: w.id, profileId: WORKSPACE_INDEX.weapons.get(w.definitionId)!.attackProfiles[0].id,
      target, luck: 1, defense: melee ? { type: "evasion" as const, luck: 1 } : { type: "range" as const },
    } };
  };
  const lock = (cmd: ReturnType<typeof declare>) => {
    d.send(cmd);
    return { ...at, declarationId: d.read().session!.pendingAttack!.record.declarationId };
  };
  const strike = () => ({ ...lock(declare(true)), type: "strike" as const, attack: manual(8), evasion: manual(3) });
  const shoot = () => ({ ...lock(declare(false, cover)), type: "fire-cover" as const, attack: manual(10,5) });
  const damage = (...values: number[]) => ({ type: "damage" as const, ...at,
    declarationId: map().combat.rangedPending!.declarationId, dice: { mode: "manual" as const, values } });
  const save = () => structuredClone(captureRecovery(d.read())!);
  const reload = () => {
    const snapshot = save();
    const remaining = d.random.remaining;
    d.restore(restoreRecovery(JSON.parse(JSON.stringify(snapshot))));
    expect(save()).toEqual(snapshot);
    expect(d.random.remaining).toBe(remaining);
  };
  return { ...d, at, map, declare, strike, lock, shoot, damage, cover, hp, save, reload };
}

it.each([["light",1],["medium",2],["heavy",3],["very-heavy",4]] as const)(
  "resolves %s melee with mandatory opposed checks and class dice (pp. 175–176)", (weight,count) => {
    const g = game(weight);
    const cmd = g.strike();
    g.reject(cmd, g.read().revision - 1);
    g.send(cmd);
    g.reject(cmd);
    g.reload();
    expect(g.map().combat.rangedPending).toMatchObject({ melee: true, count });
    g.reject(g.damage(1,2,3,4,5));
    g.send(g.damage(...Array(count).fill(1)));
    expect(g.map().combat.currentTurn!.action.status).toBe(count === 4 ? "spent" : "attacking");
    expect(g.map().combatants[0].inventory.weapons[1].loadedAmmo[0].quantity).toBe(5);
    expect(g.map().combatants[1].luck.remaining).toBe(4);
    g.reload();
  });

it("reproduces p. 175 SP 11 → effective 6, then ablates to 10 and allows mixed ROF", () => {
  const g = game();
  const auto = { mode: "automatic" } as const;
  g.send({ ...g.strike(), attack: auto, evasion: auto });
  g.send({ ...g.damage(), dice: auto });
  expect(g.map().combatants[1].health.hitPoints.current).toBe(34);
  expect(g.map().combatants[1].inventory.armor[0].currentSP).toBe(10);
  g.send({ ...g.lock(g.declare(false)), type: "fire", attack: manual(2) });
  expect(g.map().combat.currentTurn!.action.status).toBe("spent");
  g.reload();
});

it("defender wins melee ties and Excellent changes the same tie to a hit", () => {
  for (const quality of ["standard","excellent"] as const) {
    const g = game("medium", quality);
    g.send({ ...g.strike(), evasion: manual(8) });
    expect(!!g.map().combat.rangedPending).toBe(quality === "excellent");
    g.reload();
  }
});

it("Poor melee malfunction blocks further use and the body consequence gate survives recovery", () => {
  const g = game("medium","poor");
  g.send({ ...g.strike(), attack: manual(1,1), evasion: manual(1,10) });
  expect(g.map().combatants[0].inventory.weapons[0].malfunctioned).toBe(true);
  g.send(g.damage(6,6));
  expect(g.map().combat.rangedPending).toMatchObject({ critical: true });
  g.reload();
  g.reject({ type: "pause" });
});

it("rejects stationary melee cover, wrong modes, and cover misses spend one round (p. 182)", () => {
  const g = game();
  g.reject(g.declare(true,g.cover));
  const cmd = g.shoot();
  g.reject({ ...cmd, type: "fire" });
  g.send({ ...cmd, attack: manual(9) });
  expect(g.hp()).toBe(25);
  expect(g.map().combatants[0].inventory.weapons[1].loadedAmmo[0].quantity).toBe(4);
  expect(g.map().combat.rangedPending).toBeUndefined();
  g.reload();
});

it("recovers partial cover, destroys only that section with no spill or injury, checks historical geometry", () => {
  const g = game();
  const before = g.map();
  g.send(g.shoot());
  g.reload();
  g.reject({ type: "end-turn", ...g.at });
  const first = g.damage(6,6,3);
  g.send(first);
  g.reject(first);
  expect(g.hp()).toBe(10);
  g.reload();
  g.send(g.shoot());
  g.send(g.damage(5,5,5));
  expect(g.hp()).toBe(0);
  expect(g.map().combat.rangedPending).toBeUndefined();
  expect(g.map().combatants.slice(1)).toEqual(before.combatants.slice(1));
  expect(before.battlefield.objectLayer.objects.find(o => o.id === g.cover.objectId)!.sections[0].cover!.hitPoints.current).toBe(25);
  g.reload();
  const log = sessionLog(g.map(),g.read().session).entries.at(-1)!;
  expect(log.message).toContain("Destroyed");
  expect(log.details?.join(" ")).toContain("5 excess");
});

it.each(["hp","section","cost","dice","excess"])("rejects tampered cover %s", issue => {
  const g = game();
  g.send(g.shoot());
  g.send(g.damage(4,4,4));
  const data = g.save();
  const damage = data.transactions.flatMap(t => t.events).find(e => e.type === "cover.damage")!.payload;
  if (issue === "hp") data.encounter.battlefield.objectLayer.objects.find(o => o.id === g.cover.objectId)!.sections[0].cover!.hitPoints.current++;
  if (issue === "section") damage.sectionId = "bogus";
  if (issue === "cost") data.encounter.combatants[0].inventory.weapons[1].loadedAmmo[0].quantity++;
  if (issue === "dice") damage.dice[0]++;
  if (issue === "excess") damage.excess++;
  expect(() => restoreRecovery(data)).toThrow();
});

it("opens the line only after destruction, then recovers a new target beyond the breach (p. 182)", () => {
  const g = game("medium","standard",true);
  g.reject(g.declare(false));
  g.send(g.shoot());
  g.send(g.damage(6,6,1));
  expect(g.map().combatants[1].health.hitPoints.current).toBe(35);
  g.reload();
  g.reject(g.declare(false,g.cover));
  g.send({ ...g.lock(g.declare(false)), type: "fire", attack: manual(10,5) });
  g.send(g.damage(4,4,4));
  expect(g.map().combatants[1].health.hitPoints.current).toBe(34);
  g.reload();
});

it("rechecks diagonal reach after movement between shots and rejects the obsolete target", () => {
  const g = game();
  g.send({ ...g.lock(g.declare(false)), type: "fire", attack: manual(2) });
  g.send({ type: "move", ...g.at, budget: "standard", destination: { x: 1, y: 9 } });
  g.reject(g.declare(true));
  g.send({ type: "move", ...g.at, budget: "standard", destination: { x: 1, y: 8 } });
  g.send(g.strike());
  g.send(g.damage(3,3));
  expect(g.map().combatants[1].inventory.armor[0].currentSP).toBe(11);
  g.reload();
});

it("rejects melee recovery with a missing mode marker or a forged effective SP", () => {
  const g = game();
  g.send(g.strike());
  const save = g.save();
  const pending = save.encounter.combat.rangedPending!;
  if (pending.type === "damage") delete pending.melee;
  expect(() => restoreRecovery(save)).toThrow();
  g.send(g.damage(3,4));
  const altered = g.save();
  altered.transactions.flatMap(t => t.events).find(e => e.type === "melee.damage")!.payload.sp = 11;
  expect(() => restoreRecovery(altered)).toThrow();
});
