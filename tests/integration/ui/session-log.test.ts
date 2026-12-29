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
