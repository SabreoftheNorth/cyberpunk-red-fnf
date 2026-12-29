import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { createEmptyLogFilter, filterCombatLog } from "../../../src/features/combat-log/log-presentation";
import { expect, it } from "vitest";
import { sessionLog } from "../../../src/features/combat-log/session-log";
import { driver } from "../domain/combat-driver";

it("projects committed combat events in order without development messages or rejected actions", () => {
  const { read, start, end, reject, send, ids } = driver();
  const entries = () => sessionLog(read().encounter, read().session).entries;
  expect(entries()).toEqual([]);
  start("assisted");
  end();
  reject({ type: "resume" });
  for (const reason of [undefined, "Owner ruling"]) {
    send({ type: "declare", check: { task: "Test", overrideReason: reason,
      actor: { actorId: ids[0], mode: "manual", skillId: "perception", isAction: true, luck: 0, modifiers: [] },
      opposition: { kind: "difficulty", dv: 17 },
    } });
    send({ type: "resolve", checkId: read().session!.pending!.id, actor: { initialRoll: 5 } });
  }
  const events = read().session!.history.transactions.flatMap(t => t.events);
  const log = entries();
  expect(log.map(e => e.eventId)).toEqual(events.map(e => e.id));
  expect(log.find(e => e.severity === "warning")?.message).toContain("Owner ruling");
  expect(log.at(-1)).toMatchObject({ category: "dice", actorId: ids[0], roundNumber: 1 });
  expect(log.at(-1)?.message).toContain("10 vs DV 17 · failure");
  expect(log.some(e => e.message.includes("Development"))).toBe(false);
});

it("reports the actual route, Run allowance, held trigger, ruling and missed installment", () => {
  const { read, start, send, end, ids } = driver();
  const at = () => {
    const turn = read().encounter.combat.currentTurn!;
    return { actorId: turn.combatantId, turnId: turn.id };
  };
  const action = { kind: "use-object", notes: "Open hatch", target: { type: "self" } } as const;
  start();
  send({ type: "move", ...at(), destination: { x: 2, y: 7 }, budget: "standard" });
  send({ type: "run", ...at() });
  end();
  send({ type: "hold", ...at(), action, trigger: { type: "event", description: "Signal" } });
  end();
  const heldId = read().encounter.combat.heldActions[0].id;
  send({ type: "trigger", ...at(), heldId });
  send({ type: "execute-held", ...at(), heldId, outcome: "Hatch open" });
  send({ type: "begin-task", ...at(), action, seconds: 7 });
  ids.forEach(() => end());
  const taskId = read().encounter.combat.ongoingTasks[0].id;
  send({ type: "end-turn", ...at(), rulings: [{ taskId, decision: "retain" }] });
  const log = sessionLog(read().encounter, read().session).entries;
  expect(log.find(e => e.category === "movement")?.details).toEqual(["1, 8 → 2, 7"]);
  expect(log.find(e => e.eventType === "action.resolved")?.details).toEqual(["Run · Target self"]);
  const messages = log.map(e => e.message).join("\n");
  expect(messages).toContain("Held Action triggered");
  expect(messages).toContain("Signal");
  expect(messages).toContain("Hatch open");
  expect(messages).toContain("Retain progress · Open hatch · 3/7 s");
});

it("searches committed calculations, transaction, involved targets and rule references after recovery", () => {
  const d = driver();
  d.start();
  const side = (actorId: string) => ({ actorId, mode: "manual" as const, skillId: "perception", isAction: true, luck: 0, modifiers: [] });
  d.send({ type: "declare", check: {
    task: "Find trail", actor: { ...side(d.ids[0]), luck: 2, modifiers: [{ source: "Glare", value: -1 }] },
    opposition: { kind: "opposed", defender: side(d.ids[1]) },
  } });
  d.send({ type: "resolve", checkId: d.read().session!.pending!.id, actor: { initialRoll: 1, additionalRoll: 6 },
    defender: { initialRoll: 5 } });
  const before = sessionLog(d.read().encounter, d.read().session);
  const state = restoreRecovery(captureRecovery(d.read()));
  const after = sessionLog(state.encounter, state.session);
  expect(after).toEqual(before);
  const search = (searchQuery: string, roundNumber = 1) => filterCombatLog(after.entries, {
    ...createEmptyLogFilter(), combatantIds: [d.ids[1]], roundNumber, categories: ["dice"], searchQuery,
  });
  const [result] = search("LUCK spent 2");
  expect(result.actorId).toBe(d.ids[0]);
  expect(result.targetIds).toEqual([d.ids[1]]);
  expect(result.details?.join(" ")).toContain("Glare (-1) + LUCK (2) + d10 (1) + d10 (-6)");
  expect(result.details?.join(" ")).toContain("LUCK spent 2 · 5 → 3");
  expect(search("FIND TRAIL")).toHaveLength(2);
  expect(search("412")).toContain(result);
  expect(search(result.transactionId!)).toContain(result);
  expect(search(result.eventId!)).toEqual([result]);
  expect(search("Find trail", 2)).toHaveLength(0);
});

it("preserves initial initiative and each tie pass with original actor and transaction identities", () => {
  const d = driver([], actors => { actors.length = 2; });
  d.send({ type: "prepare", ruleMode: "strict", reactions: [], diceMode: "manual" });
  for (const face of [1, 10]) {
    d.roll(0, face);
    d.roll(1, face);
  }
  d.roll(0, 6);
  d.roll(1, 3);
  const entries = sessionLog(d.read().encounter, d.read().session).entries;
  const rolls = entries.filter(e => e.eventType === "initiative.rolled" && e.actorId === d.ids[0]);
  expect(rolls[0].message).toContain("Initiative 7");
  expect(rolls[1].details?.[0]).toContain("Tie pass 1 · effective REF 6 + d10 10 = 16");
  expect(rolls[2].message).toContain("Initiative 7 · tie 16 · tie 12");
  expect(new Set(rolls.map(e => e.transactionId)).size).toBe(3);
  expect(rolls.every(e => e.turnId === null && e.roundNumber === 0)).toBe(true);
});

it("uses the original trigger, owner and reserved cost even when viewing later turns", () => {
  const d = driver();
  d.start();
  const turn = d.read().encounter.combat.currentTurn!;
  d.send({ type: "hold", actorId: turn.combatantId, turnId: turn.id,
    action: { kind: "use-object", notes: "Door", target: { type: "combatant", combatantId: d.ids[1] } },
    trigger: { type: "initiative-position", initiativePosition: 2 } });
  d.end();
  const interrupted = d.read().encounter.combat.currentTurn!;
  d.send({ type: "execute-held", actorId: interrupted.combatantId, turnId: interrupted.id,
    heldId: d.read().encounter.combat.pendingHeldAction!.heldActionId, outcome: "Opened" });
  const withoutHolds = structuredClone(d.read().encounter);
  withoutHolds.combat.heldActions = [];
  const entries = sessionLog(withoutHolds, d.read().session).entries;
  expect(entries.find(e => e.message.includes("Held Action triggered"))?.message).toContain("Queue #2");
  const resolved = entries.find(e => e.eventType === "action.resolved")!;
  expect(resolved).toMatchObject({ actorId: d.ids[0], targetIds: [d.ids[1]], turnId: interrupted.id });
  expect(resolved.message).toContain("Held Action resolved");
  expect(resolved.message).not.toContain("Action spent");
});
