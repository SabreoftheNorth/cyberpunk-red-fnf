import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../../src/content/catalog";
import { importEncounter, serializeEncounter } from "../../../src/domain/serialization";
import { exportBattlefieldFile } from "../../../src/features/editor/battlefield-files";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { createEncounterStore } from "../../../src/stores/encounter-store";
import { sessionLog } from "../../../src/features/combat-log/session-log";
import { committedTransactions } from "../../../src/domain/combat/contracts";
import { expect, it } from "vitest";
import { createAmmunitionStack, createWeaponInstance } from "../../../src/domain/factories";
import type { CombatantInstance, WeaponHandling } from "../../../src/domain/models";
import { driver } from "./combat-driver";

const draw = { operation: "draw", accessible: true, grip: "left" } as const;
const reload = { operation: "reload", ammunitionId: "basic-heavy-pistol" } as const;
const stack = (id: string, quantity: number) => createAmmunitionStack(WORKSPACE_INDEX.ammunition.get(id)!, quantity);

function setup(configure?: (a: CombatantInstance) => void) {
  const d = driver([], actors => {
    const a = actors[0];
    a.stats.base.BODY = 7;
    a.loadout = { hands: [], activeWeaponId: null };
    a.inventory.weapons = ["heavy-pistol","medium-pistol","shotgun","heavy-melee-2h"].map(id =>
      createWeaponInstance(WORKSPACE_INDEX.weapons.get(id)!));
    a.inventory.weapons[0].loadedAmmo = [{ ammunitionDefinitionId: reload.ammunitionId, quantity: 3 }];
    a.inventory.ammunition = [stack(reload.ammunitionId, 2),stack("basic-slug", 6),stack(reload.ammunitionId, 8)];
    configure?.(a);
  });
  d.start();
  const actor = () => d.read().encounter.combatants[0];
  const turn = () => d.read().encounter.combat.currentTurn!;
  const command = (handling: WeaponHandling, i = 0) => ({
    type: "weapon" as const, actorId: actor().id, turnId: turn().id,
    weaponId: actor().inventory.weapons[i].id, handling,
  });
  const send = (handling: WeaponHandling, i = 0) => d.send(command(handling, i));
  const reject = (handling: WeaponHandling, i = 0) => d.reject(command(handling, i));
  return { d, actor, turn, command, send, reject };
}

it("draws into free hands with confirmation and freely selects a held weapon (Core pp. 128, 169–170)", () => {
  const { actor, turn, send, reject, d, command } = setup();
  const initial = actor();
  reject({ operation: "select" });
  d.reject({ ...command(draw), handling: { ...draw, accessible: false } } as unknown as ReturnType<typeof command>);
  send(draw);
  expect(initial.loadout.hands).toEqual([]);
  expect(actor().loadout.activeWeaponId).toBe(initial.inventory.weapons[0].id);
  reject(draw);
  reject(draw, 1);
  reject({ ...draw, grip: "both" }, 2);
  send({ ...draw, grip: "right" }, 1);
  send({ operation: "select" });
  reject({ operation: "select" });
  expect(actor().loadout.activeWeaponId).toBe(initial.inventory.weapons[0].id);
  expect(turn().action.status).toBe("available");
});

it("stows for an Action and releases both hands. Free handling remains available (Core p. 170)", () => {
  const { actor, send, turn, reject } = setup();
  send({ ...draw, grip: "both" }, 2);
  expect(actor().loadout.hands).toHaveLength(2);
  send({ operation: "stow" }, 2);
  expect(actor().loadout).toEqual({ hands: [], activeWeaponId: null });
  expect(turn().action).toEqual({ status: "spent", kind: "use-object" });
  send(draw);
  reject({ operation: "stow" });
  reject(reload);
  send({ operation: "drop" });
  expect(turn().action).toMatchObject({ kind: "use-object" });
});

it("leaves the same weapon and rounds on the drop square (Core p. 170)", () => {
  const { actor, send, turn, reject } = setup();
  const old = actor().inventory.weapons[0];
  send(draw);
  send({ operation: "drop" });
  expect(actor().inventory.weapons).toHaveLength(4);
  expect(actor().inventory.weapons[0]).toEqual({ ...old, droppedAt: actor().position });
  expect(actor().loadout).toEqual({ hands: [], activeWeaponId: null });
  reject(draw);
  reject(reload);
  reject({ operation: "select" });
  reject({ operation: "drop" });
  expect(turn().action.status).toBe("available");
});

it("checks BODY 8 only for two-handed melee (Core p. 176)", () => {
  const low = setup();
  low.reject(draw, 3);
  low.send({ ...draw, grip: "both" }, 3);
  const high = setup(a => { a.stats.base.BODY = 8; });
  high.reject(draw, 2);
  high.send(draw, 3);
  high.send({ ...draw, grip: "right" });
  expect(high.actor().loadout.hands).toHaveLength(2);
});

it("pools retained rounds across compatible stacks and pays once (Core pp. 169–170)", () => {
  const { actor, turn, send, reject, d, command } = setup();
  reject(reload);
  send(draw);
  send({ ...draw, grip: "right" }, 1);
  reject({ operation: "reload", ammunitionId: "basic-slug" });
  const old = actor().inventory;
  const revision = d.read().revision;
  send(reload);
  expect(old.weapons[0].loadedAmmo[0].quantity).toBe(3);
  expect(actor().inventory.weapons[0].loadedAmmo).toEqual([{ ammunitionDefinitionId: reload.ammunitionId, quantity: 8 }]);
  expect(actor().inventory.ammunition).toEqual([old.ammunition[1], { ...old.ammunition[2], quantity: 5 }]);
  expect(turn().action).toEqual({ status: "spent", kind: "reload" });
  d.reject(command(reload), revision);
  reject({ operation: "stow" });
  d.ids.forEach(() => d.end());
  reject(reload);
});

it("permits a partial load while malfunctioned without clearing or changing quality", () => {
  const { actor, send, reject, d } = setup(a => {
    a.inventory.ammunition.splice(2);
    Object.assign(a.inventory.weapons[0], { malfunctioned: true, quality: "poor" });
  });
  send(draw);
  send(reload);
  expect(actor().inventory.weapons[0]).toMatchObject({ quality: "poor", malfunctioned: true, loadedAmmo: [{ quantity: 5 }] });
  expect(actor().inventory.ammunition.map(a => a.quantity)).toEqual([6]);
  d.ids.forEach(() => d.end());
  reject(reload);
});

it("can reload an empty two-handed shotgun without a third hand", () => {
  const { actor, send } = setup();
  send({ ...draw, grip: "both" }, 2);
  send({ operation: "reload", ammunitionId: "basic-slug" }, 2);
  expect(actor().inventory.weapons[2].loadedAmmo[0].quantity).toBe(4);
  expect(actor().inventory.ammunition[1].quantity).toBe(2);
});

it("does not load melee weapons or use the BODY exception for a firearm", () => {
  const { send, reject } = setup();
  send({ ...draw, grip: "both" }, 3);
  reject(reload, 3);
});

it("clears only an existing held malfunction for one Action without a roll (Core p. 342)", () => {
  const { actor, send, reject, d, turn } = setup(a => {
    Object.assign(a.inventory.weapons[0], { malfunctioned: true, quality: "poor" });
  });
  const clear = { operation: "clear-malfunction" } as const;
  reject(clear);
  send(draw);
  const old = actor().inventory.weapons[0];
  send(clear);
  expect(actor().inventory.weapons[0]).toEqual({ ...old, malfunctioned: false });
  expect(turn().action).toEqual({ status: "spent", kind: "clear-malfunction" });
  reject(reload);
  d.ids.forEach(() => d.end());
  reject(clear);
});

it("rejects stale revisions, wrong turn, actor, foreign equipment and paused handling atomically", () => {
  const { command, d, send } = setup();
  const c = command(draw);
  d.reject(c, d.read().revision - 1);
  d.reject({ ...c, actorId: d.ids[1] });
  d.reject({ ...c, turnId: "stale" });
  d.reject({ ...c, weaponId: d.read().encounter.combatants[1].inventory.weapons[0].id });
  d.send({ type: "pause" });
  d.reject(c);
  d.send({ type: "resume" });
  send(draw);
  d.end();
  d.reject(c);
});

function recover(d: ReturnType<typeof driver>) {
  const restored = restoreRecovery(JSON.parse(JSON.stringify(captureRecovery(d.read()))));
  expect(restored.encounter).toEqual(d.read().encounter);
  return restored;
}

it("validates reload totals and the original instance across multiple reloads and archived commands", () => {
  const { d, send, command } = setup();
  send(draw);
  const store = createEncounterStore();
  store.setState(recover(d));
  const revision = store.getState().revision;
  expect(store.getState().dispatchCombat(revision, command(reload)).accepted).toBe(true);
  const state = restoreRecovery(captureRecovery(store.getState()));
  expect(state.encounter.combat.currentTurn!.action).toEqual({ status: "spent", kind: "reload" });
  expect(state.encounter.combatants[0].inventory.ammunition.at(-1)?.quantity).toBe(5);
  store.setState(state);
  expect(store.getState().dispatchCombat(revision, command(reload)).accepted).toBe(false);
  expect(store.getState().dispatchCombat(state.revision, command(reload)).accepted).toBe(false);
  expect(store.getState().dispatchCombat(state.revision, command({ operation: "drop" })).accepted).toBe(true);
  const again = restoreRecovery(captureRecovery(store.getState()));
  expect(again.encounter).toEqual(store.getState().encounter);
  const changes = committedTransactions(again.session!).flatMap(t => t.events).filter(e => e.type === "weapon.handled");
  expect(changes.map(e => !!e.payload.initial)).toEqual([true,false,false]);
  expect(changes[1].payload.transfer).toMatchObject({ loadedBefore: 3, loadedAfter: 8, reserveBefore: 10, reserveAfter: 5 });
  const log = sessionLog(again.encounter, again.session).entries.filter(e => e.category === "equipment");
  expect(log.map(e => e.eventId)).toEqual(changes.map(e => e.id));
  expect(log[1].message).toContain("Action spent");
  expect(log[1].details?.join(" ")).toContain("reserve 10 → 5");
  expect(log[2].details?.join(" ")).toContain("Ground · 1, 8");
});

it("keeps a dropped weapon on its original square after moving, pausing and concluding", () => {
  const { d, send, turn, actor } = setup();
  send(draw);
  send({ operation: "drop" });
  d.send({ type: "move", actorId: actor().id, turnId: turn().id, budget: "standard", destination: { x: 2, y: 7 } });
  d.send({ type: "pause" });
  expect(recover(d).encounter.combatants[0].inventory.weapons[0].droppedAt).toEqual({ x: 1, y: 8 });
  d.send({ type: "complete", outcome: "victory" });
  recover(d);
});

it("restores clearing, stowing and subsequent free draws without repeating a cost", () => {
  const { d, send } = setup(a => { a.inventory.weapons[0].malfunctioned = true; });
  send(draw);
  send({ operation: "clear-malfunction" });
  recover(d);
  d.ids.forEach(() => d.end());
  send({ operation: "stow" });
  send({ ...draw, grip: "both" }, 2);
  recover(d);
});

it("blocks even free handling during pending checks and Held Action interruptions", () => {
  const { d, send, reject, turn, actor } = setup();
  d.send({ type: "declare", check: { task: "Look", actor: {
    actorId: actor().id, skillId: "perception", isAction: false, mode: "automatic", luck: 0, modifiers: [],
  }, opposition: { kind: "difficulty", dv: 13 } } });
  reject(draw);
  d.send({ type: "cancel-check", checkId: d.read().session!.pending!.id });
  send(draw);
  d.send({ type: "hold", actorId: actor().id, turnId: turn().id,
    action: { kind: "use-object", notes: "Lock", target: { type: "self" } },
    trigger: { type: "initiative-position", initiativePosition: 2 } });
  d.end();
  const active = d.read().encounter.combatants[1];
  const drop = { type: "weapon", weaponId: active.inventory.weapons[0].id, actorId: active.id,
    turnId: turn().id, handling: { operation: "drop" } } as const;
  d.reject(drop);
  recover(d);
  d.send({ type: "forgo", actorId: active.id, turnId: turn().id, heldId: d.read().encounter.combat.heldActions[0].id });
  d.send(drop);
  recover(d);
});

it.each(["rounds","load","cost","event","baseline","selection","quality","duplicate","position","payment","grip"])(
  "rejects inconsistent recovered weapon %s", problem => {
    const { d, send } = setup();
    send(draw);
    send(reload);
    const save = structuredClone(captureRecovery(d.read())!);
    const a = save.encounter.combatants[0];
    const [first, last] = save.transactions.flatMap(t => t.events).filter(e => e.type === "weapon.handled");
    switch (problem) {
      case "rounds": a.inventory.ammunition[1].quantity++; break;
      case "load": a.inventory.weapons[0].loadedAmmo[0].quantity--; break;
      case "cost": last.payload.cost = null; break;
      case "event": last.payload.transfer!.reserveAfter++; break;
      case "baseline": delete first.payload.initial; break;
      case "selection": a.loadout.activeWeaponId = null; break;
      case "quality": a.inventory.weapons[0].quality = "excellent"; break;
      case "duplicate": a.inventory.weapons.push(a.inventory.weapons[0]); break;
      case "position": last.payload.position.x++; break;
      case "payment": save.encounter.combat.currentTurn!.action = { status: "available" }; break;
      case "grip": first.payload.handling = { ...draw, grip: "both" }; break;
    }
    expect(() => restoreRecovery(save)).toThrow();
  },
);

it("serializes a loaded ground weapon once and keeps equipment out of battlefield v1", () => {
  const { d, send } = setup();
  send(draw);
  send(reload);
  send({ operation: "drop" });
  const { encounter } = d.read();
  const restored = importEncounter(serializeEncounter(encounter), { catalog: WORKSPACE_CONTENT });
  expect(restored).toEqual(encounter);
  const { json } = exportBattlefieldFile(encounter);
  expect(JSON.parse(json).formatVersion).toBe(1);
  expect(json).not.toContain("droppedAt");
  const a = restored.combatants[0];
  a.loadout.activeWeaponId = a.inventory.weapons[0].id;
  expect(() => importEncounter(serializeEncounter(restored), { catalog: WORKSPACE_CONTENT })).toThrow();
  a.loadout.activeWeaponId = null;
  a.inventory.weapons[0].droppedAt = { x: -1, y: 0 };
  expect(() => importEncounter(serializeEncounter(restored), { catalog: WORKSPACE_CONTENT })).toThrow();
});

it("conserves shared Medium Pistol ammunition across a pistol and an SMG on consecutive turns", () => {
  const rounds = "basic-medium-pistol";
  const { actor, d, send } = setup(a => {
    a.inventory.weapons[0] = createWeaponInstance(WORKSPACE_INDEX.weapons.get("smg")!);
    a.inventory.ammunition = [stack(rounds, 9), stack(rounds, 29)];
  });
  send(draw);
  send({ ...draw, grip: "right" }, 1);
  send({ operation: "reload", ammunitionId: rounds });
  expect(actor().inventory.ammunition[0].quantity).toBe(8);
  d.ids.forEach(() => d.end());
  send({ operation: "reload", ammunitionId: rounds }, 1);
  expect(actor().inventory.ammunition).toEqual([]);
  expect(actor().inventory.weapons.slice(0,2).map(w => w.loadedAmmo[0].quantity)).toEqual([30,8]);
  recover(d);
});

it("releases only the stowed weapon's hand and leaves the selected peer unchanged", () => {
  const { actor, send } = setup();
  send(draw);
  send({ ...draw, grip: "right" }, 1);
  send({ operation: "stow" });
  const id = actor().inventory.weapons[1].id;
  expect(actor().loadout).toEqual({ activeWeaponId: id, hands: [{ hand: "right", equipmentInstanceId: id }] });
});

it("rejects action and free commands after conclusion", () => {
  const { d, send, command } = setup();
  send(draw);
  const paid = command(reload);
  const free = command({ operation: "drop" });
  d.send({ type: "complete", outcome: "victory" });
  d.reject(paid);
  d.reject(free);
});
