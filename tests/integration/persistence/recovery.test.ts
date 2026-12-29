import { expect, it } from "vitest";
import { committedTransactions } from "../../../src/domain/combat/contracts";
import { availableBonuses, isRetry } from "../../../src/domain/combat/declarations";
import { createEncounterStore } from "../../../src/stores/encounter-store";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { driver } from "../domain/combat-driver";

type Driver = ReturnType<typeof driver>;
function reload({ read }: Driver) {
  const state = read();
  const copy = restoreRecovery(JSON.parse(JSON.stringify(captureRecovery(state))));
  expect(copy.encounter).toEqual(state.encounter);
  expect(copy.revision).toBe(state.revision);
  if (state.session) {
    expect(copy.session?.reports).toEqual(state.session.reports);
    expect(committedTransactions(copy.session!)).toEqual(committedTransactions(state.session));
  }
  return copy;
}
function at({ read }: Driver) {
  const turn = read().encounter.combat.currentTurn!;
  return { actorId: turn.combatantId, turnId: turn.id };
}
const action = { kind: "use-object", notes: "Open lock", target: { type: "self" } } as const;
const actor = (actorId: string) => ({ actorId, skillId: "perception", luck: 1, modifiers: [], mode: "manual" as const, isAction: true });

it("recovers setup, partial initiative, a tie pass and abandonment (Core pp. 126–127, 168)", () => {
  const d = driver([], actors => { actors.length = 2; });
  expect(reload(d).session).toBeNull();
  d.send({ type: "prepare", ruleMode: "strict", diceMode: "mixed", reactions: [] });
  reload(d);
  d.roll(0, 6);
  reload(d);
  const entries = d.read().encounter.combat.initiative.entries;
  const second = d.read().encounter.combatants[1];
  d.roll(1, entries[0].initiativeValue - second.stats.base.REF);
  expect(reload(d).encounter.combat.initiative.status).toBe("resolving-ties");
  d.roll(1, 7);
  reload(d);
  d.send({ type: "abandon" });
  reload(d);
});

it("keeps both movement pools, positions, Action, time and terminal state (Core pp. 127, 168–169)", () => {
  const d = driver();
  d.start();
  d.ids.forEach(() => d.end());
  d.send({ type: "move", ...at(d), destination: { x: 2, y: 7 }, budget: "standard" });
  d.send({ type: "run", ...at(d) });
  d.send({ type: "move", ...at(d), destination: { x: 1, y: 8 }, budget: "run" });
  reload(d);
  d.send({ type: "pause" });
  reload(d);
  d.send({ type: "complete", outcome: "victory", summary: "Safe" });
  reload(d);
});

it("continues the original transaction and event order across repeated recovery", () => {
  const d = driver();
  d.start();
  let state = reload(d);
  for (const type of ["pause", "resume", "pause"] as const) {
    const store = createEncounterStore();
    store.setState(state);
    expect(store.getState().dispatchCombat(state.revision, { type }).accepted).toBe(true);
    state = restoreRecovery(captureRecovery(store.getState()));
    expect(state.session!.snapshots).toHaveLength(1);
    const events = committedTransactions(state.session!).flatMap(t => t.events);
    expect(events.map(e => e.sequence)).toEqual(events.map((_, i) => i + 1));
  }
});

it("retains a waiting hold, the interruption and a paused interruption without consuming either turn", () => {
  const d = driver();
  d.start();
  d.send({ type: "hold", ...at(d), action, trigger: { type: "initiative-position", initiativePosition: 2 } });
  reload(d);
  d.end();
  const heldId = reload(d).encounter.combat.pendingHeldAction!.heldActionId;
  d.send({ type: "pause" });
  reload(d);
  d.send({ type: "resume" });
  d.send({ type: "execute-held", ...at(d), heldId, outcome: "Opened" });
  expect(reload(d).encounter.combat.currentTurn?.action.status).toBe("available");
});

it("round trips paid installments, skipped-turn ruling and final partial installment (pp. 128, 169)", () => {
  const d = driver();
  d.start();
  d.send({ type: "begin-task", ...at(d), action, seconds: 5 });
  const taskId = reload(d).encounter.combat.ongoingTasks[0].id;
  d.ids.forEach(() => d.end());
  reload(d);
  d.send({ type: "end-turn", ...at(d), rulings: [{ taskId, decision: "retain" }] });
  d.ids.slice(1).forEach(() => d.end());
  expect(reload(d).encounter.combat.ongoingTasks[0].investedSeconds).toBe(3);
  d.send({ type: "continue-task", ...at(d), taskId, outcome: "Opened" });
  reload(d);
});

it("excludes a declaration but retains committed opposed dice, LUCK and retry/bonus history (pp. 128–130)", () => {
  const d = driver([1, 9], ([, npc]) => {
    npc.luck = { available: true, maximum: 4, remaining: 4 };
    npc.skills.push({ skillId: "perception", mode: "base", base: 13 });
  });
  d.start("assisted");
  for (const overrideReason of [undefined, "Owner approved"]) {
    d.send({ type: "declare", check: {
      task: "Spot", overrideReason, actor: { ...actor(d.ids[0]), mode: overrideReason ? "manual" : "automatic" },
      opposition: { kind: "opposed", defender: { ...actor(d.ids[1]) } },
    } });
    expect(captureRecovery(d.read())).toBeNull();
    d.send({ type: "resolve", checkId: d.read().session!.pending!.id,
      actor: overrideReason ? { initialRoll: 4 } : undefined, defender: { initialRoll: 10, additionalRoll: 7 } });
    const restored = reload(d);
    expect(isRetry(restored.session!.reports, d.ids[0], "Spot")).toBe(true);
    expect(availableBonuses(restored.session!.reports)).toHaveLength(overrideReason ? 2 : 1);
    expect(d.random.remaining).toBe(0);
  }
});

it("rejects unknown versions, malformed, cross-encounter, stale or inconsistent data", () => {
  const d = driver();
  d.start();
  const raw = captureRecovery(d.read())!;
  expect(() => restoreRecovery({ ...raw, version: 2 })).toThrow(/Unsupported/);
  for (const change of [
    (s: typeof raw) => { s.encounter.schemaVersion = 99; },
    (s: typeof raw) => { s.revision = 0; },
    (s: typeof raw) => { s.transactions[0].events[0].sequence = 42; },
    (s: typeof raw) => { s.transactions[1].events[0].context.encounterId = "wrong"; },
    (s: typeof raw) => { s.transactions[1].beforeSnapshotId = "wrong"; },
    (s: typeof raw) => { s.transactions[1].events[0].payload = { message: "wrong" }; },
    (s: typeof raw) => { s.encounter.combat.clock.completedRounds++; },
    (s: typeof raw) => { s.encounter.combat.currentTurn!.movement.standard.grantedSquares++; },
    (s: typeof raw) => { s.encounter.combat.initiative.entries.reverse(); },
    (s: typeof raw) => { s.encounter.combat.initiative.activeCombatantId = d.ids[1]; },
  ]) {
    const copy = structuredClone(raw);
    change(copy);
    expect(() => restoreRecovery(copy)).toThrow();
  }
});

it("recovers HP, worn gear, loaded equipment, posture, statuses and scoped check modifiers", () => {
  const d = driver([], ([actor]) => {
    actor.health.hitPoints.current = 10;
    actor.posture = "prone";
    actor.statusEffects.push({
      id: "temporary", definitionId: "owner", targetCombatantId: actor.id, duration: { type: "indefinite" },
      statModifiers: [], skillModifiers: [],
      checkModifiers: [{ id: "difficulty", scope: "skill-check", value: -1, source: "Lighting" }],
    });
  });
  d.start();
  const restored = reload(d).encounter.combatants[0];
  expect(restored.inventory.armor[0].equipped).toBe(true);
  expect(restored.inventory.weapons[0].loadedAmmo[0].quantity).toBe(8);
  expect(restored.health.hitPoints.current).toBe(10);
  expect(restored.posture).toBe("prone");
  d.send({ type: "declare", check: { task: "Read", actor: { ...actor(d.ids[0]), modifiers: [] },
    opposition: { kind: "difficulty", dv: 15 } } });
  d.send({ type: "resolve", checkId: d.read().session!.pending!.id, actor: { initialRoll: 5 } });
  expect(reload(d).session!.reports[0].check.actor.modifiers.total).toBe(-3);
});

it("preserves simultaneous queue choices and the second interruption after the first is forgone", () => {
  const d = driver();
  d.start();
  for (const notes of ["First", "Second"]) {
    d.send({ type: "hold", ...at(d), action: { ...action, notes },
      trigger: { type: "initiative-position", initiativePosition: 3 } });
    d.end();
  }
  const combat = reload(d).encounter.combat;
  expect(combat.pendingHeldAction).toBeNull();
  const heldId = combat.heldActions[1].id;
  d.send({ type: "trigger", ...at(d), heldId });
  const before = captureRecovery(d.read())!;
  const copy = structuredClone(before);
  copy.encounter.combat.pendingHeldAction!.interruptedTurnId = "stale";
  expect(() => restoreRecovery(copy)).toThrow();
  d.send({ type: "forgo", ...at(d), heldId });
  expect(reload(d).encounter.combat.pendingHeldAction?.heldActionId).toBe(combat.heldActions[0].id);
});

it("rejects a refunded Action, falsified task payment, altered die or mismatched LUCK", () => {
  const d = driver();
  d.start();
  d.send({ type: "begin-task", ...at(d), action, seconds: 7 });
  d.send({ type: "declare", check: { task: "Listen", actor: { ...actor(d.ids[0]), modifiers: [] },
    opposition: { kind: "difficulty", dv: 13 } } });
  d.send({ type: "resolve", checkId: d.read().session!.pending!.id, actor: { initialRoll: 3 } });
  const raw = captureRecovery(d.read())!;
  for (const change of [
    (s: typeof raw) => { s.encounter.combat.currentTurn!.action = { status: "available" }; },
    (s: typeof raw) => { s.encounter.combat.ongoingTasks[0].investedSeconds = 6; },
    (s: typeof raw) => { s.reports[0].actor.roll.dice[0].value = 8; },
    (s: typeof raw) => { s.encounter.combatants[0].luck.remaining++; },
    (s: typeof raw) => { s.reports.length = 0; },
  ]) {
    const copy = structuredClone(raw);
    change(copy);
    expect(() => restoreRecovery(copy)).toThrow();
  }
});
