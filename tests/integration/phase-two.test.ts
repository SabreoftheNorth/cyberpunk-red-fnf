import { expect, it } from "vitest";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../src/content/catalog";
import { committedTransactions, type CombatCommand } from "../../src/domain/combat/contracts";
import { DiceEngine, SequenceRandomSource } from "../../src/domain/dice";
import { createArmorInstance } from "../../src/domain/factories";
import { createSpatialIndex } from "../../src/domain/geometry";
import { importEncounter, serializeEncounter } from "../../src/domain/serialization";
import { calculateMeasurement } from "../../src/features/battlefield/measurement";
import { sessionLog } from "../../src/features/combat-log/session-log";
import { exportBattlefieldFile, importBattlefieldFile } from "../../src/features/editor/battlefield-files";
import { newSheet, updateSheetDraft } from "../../src/features/editor/roster-editor";
import { captureRecovery, restoreRecovery } from "../../src/services/persistence/recovery";
import { createEncounterStore } from "../../src/stores/encounter-store";
import { driver } from "./domain/combat-driver";

function prepare() {
  const random = new SequenceRandomSource([10, 1, 10, 2, 4]);
  const engine = new DiceEngine(random);
  const store = createEncounterStore(undefined, { engine });
  const read = store.getState;
  const api = read();
  api.setMode("edit");
  api.createBattlefield({ name: "Depot", columns: 12, rows: 12 });
  const encounter = () => read().encounter;
  const factions = {
    factions: ["crew", "guards"].map(id => ({ id, name: id, color: "#cccccc" })),
    relationships: [{ fromFactionId: "crew", toFactionId: "guards", disposition: "hostile" as const }],
  };
  api.editRoster(encounter(), { type: "factions", factions });
  const courier = updateSheetDraft(newSheet(encounter().id, "advanced"), actor => {
    actor.identity.name = "Courier";
    actor.factionId = "crew";
    Object.assign(actor.stats.base, { REF: 8, MOVE: 7, DEX: 6, WILL: 5, BODY: 6, INT: 6, LUCK: 5 });
    actor.luck = { available: true, maximum: 5, remaining: 5 };
    const piece = createArmorInstance(WORKSPACE_INDEX.armor.get("medium-armorjack")!, "body");
    piece.equipped = true;
    actor.inventory.armor.push(piece);
  });
  const guard = newSheet(encounter().id, "quick");
  guard.identity.name = "Guard";
  guard.factionId = "guards";
  Object.assign(guard.stats.base, { INT: 5, REF: 6, MOVE: 4 });
  guard.skills.push({ skillId: "perception", mode: "base", base: 12 });
  for (const actor of [courier, guard]) {
    api.editRoster(encounter(), { type: "add", actor });
    api.deployCombatant(actor.id, { x: actor === courier ? 2 : 7, y: 2 });
  }
  api.undoEdit();
  expect(encounter().combatants[1].position).toBeNull();
  api.redoEdit();
  return { store, random, engine, courier, guard, encounter };
}

it("keeps deployed sheets in encounter JSON and out of template v1 across editor undo and redo", () => {
  const { encounter } = prepare();
  const current = encounter();
  expect(current.combatants[0].health.hitPoints.current).toBe(40);
  expect(current.combatants[1].position).toEqual({ x: 7, y: 2 });
  expect(importEncounter(serializeEncounter(current), { catalog: WORKSPACE_CONTENT })).toEqual(current);
  const { json } = exportBattlefieldFile(current);
  expect(JSON.parse(json).formatVersion).toBe(1);
  const fresh = importBattlefieldFile(json).encounter;
  expect(fresh.combatants).toEqual([]);
  expect(fresh.factions.factions).toEqual([]);
  expect(fresh.id).not.toBe(current.id);
  expect(fresh.battlefield.grid).toEqual(current.battlefield.grid);
});

it("carries armor-adjusted initiative and movement into a recovered opposed Action without double charges", () => {
  // Core pp. 96, 126–130, 168–169, 412. Owner choice: initiative uses one die even on 1 or 10.
  const { store, random, engine, courier, guard, encounter } = prepare();
  const initial = structuredClone(encounter());
  const draft = encounter();
  const read = store.getState;
  const send = (command: CombatCommand) => expect(read().dispatchCombat(read().revision, command)).toMatchObject({ accepted: true });
  read().setMode("combat");
  send({ type: "prepare", diceMode: "automatic", ruleMode: "strict", reactions: [] });
  for (const actorId of [courier.id, guard.id]) send({ type: "initiative", actorId, mode: "automatic" });
  send({ type: "start" });
  expect(random.remaining).toBe(3);
  expect(encounter().combat.initiative.entries.map(e => e.initiativeValue)).toEqual([16, 7]);
  const turn = encounter().combat.currentTurn!;
  expect(turn.movement.standard.grantedSquares).toBe(5);
  const destination = { x: 3, y: 3 };
  const index = createSpatialIndex(encounter(), WORKSPACE_CONTENT);
  const origin = encounter().combatants[0].position!;
  expect(calculateMeasurement("distance", index, origin, destination)).toMatchObject({ squares: 1, gridDistance: 2 });
  const before = read();
  send({ type: "move", actorId: courier.id, turnId: turn.id, destination, budget: "standard" });
  expect(before.encounter.combatants[0].position).toEqual({ x: 2, y: 2 });
  expect(turn.movement.standard.spentSquares).toBe(0);
  const side = (actorId: string, luck: number) => ({
    actorId, luck, skillId: "perception", mode: "automatic" as const, isAction: true, modifiers: [],
  });
  send({ type: "declare", check: { task: "Signal", actor: side(courier.id, 1),
    useSkill: { source: "quick", turnId: turn.id }, opposition: { kind: "opposed", defender: side(guard.id, 0) } } });
  const resolve = { type: "resolve", checkId: read().session!.pending!.id } as const;
  const locked = read();
  expect(locked.dispatchCombat(before.revision, resolve).accepted).toBe(false);
  expect(read()).toBe(locked);
  expect(random.remaining).toBe(3);
  send(resolve);
  expect(random.remaining).toBe(0);
  expect(draft).toEqual(initial);
  expect(locked.encounter.combatants[0].luck.remaining).toBe(5);
  const restored = createEncounterStore(undefined, { engine });
  restored.setState(restoreRecovery(JSON.parse(JSON.stringify(captureRecovery(read())))));
  const saved = restored.getState();
  expect(saved.session!.reports[0]).toMatchObject({ actor: { finalTotal: 19 }, defender: { finalTotal: 16 } });
  expect(saved.encounter.combat.currentTurn).toMatchObject({ action: { status: "spent" }, movement: { standard: { spentSquares: 1 } } });
  expect(saved.encounter.combatants[0].luck.remaining).toBe(4);
  expect(saved.encounter.factions).toEqual(initial.factions);
  expect(saved.dispatchCombat(saved.revision, resolve).accepted).toBe(false);
  expect(restored.getState()).toBe(saved);
  expect(saved.dispatchCombat(saved.revision, { type: "complete", outcome: "negotiated" }).accepted).toBe(true);
  const closed = restoreRecovery(captureRecovery(restored.getState()));
  expect(importEncounter(serializeEncounter(closed.encounter), { catalog: WORKSPACE_CONTENT })).toEqual(closed.encounter);
  const entries = sessionLog(closed.encounter, closed.session).entries;
  expect(entries.map(e => e.sequence)).toEqual(entries.map((_, i) => i + 1));
  expect(entries.filter(e => e.eventType === "check.resolved")).toHaveLength(2);
  expect(random.remaining).toBe(0);
});

it.each(["transaction", "event", "snapshot"] as const)("rejects a reused archived %s ID after recovery", kind => {
  const d = driver();
  d.start();
  const state = restoreRecovery(captureRecovery(d.read()));
  const first = committedTransactions(state.session!)[0];
  const reused = { transaction: first.id, event: first.events[0].id, snapshot: first.beforeSnapshotId }[kind];
  let serial = 0;
  const store = createEncounterStore(undefined, { context: {
    now: () => "2026-12-29T00:00:00.000Z", generateId: () => ++serial === 1 ? reused : "fresh-" + serial,
  } });
  store.setState(state);
  const before = store.getState();
  expect(before.dispatchCombat(before.revision, { type: "pause" }).accepted).toBe(false);
  expect(store.getState()).toBe(before);
});
