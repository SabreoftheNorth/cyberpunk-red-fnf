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
