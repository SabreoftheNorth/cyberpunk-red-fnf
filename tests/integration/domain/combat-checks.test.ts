import { describe, expect, it } from "vitest";
import type { CheckDeclaration, CheckSide, CombatCommand } from "../../../src/domain/combat/contracts";
import { availableBonuses } from "../../../src/domain/combat/declarations";
import { driver } from "./combat-driver";

function side(actorId: string, fields: Partial<CheckSide> = {}): CheckSide {
  return { actorId, skillId: "perception", luck: 0, mode: "manual", modifiers: [], isAction: true, ...fields };
}
function check(actor: CheckSide, options: Partial<CheckDeclaration> = {}) {
  return { type: "declare" as const, check: {
    task: "Spot the courier", actor, opposition: { kind: "difficulty" as const, dv: 13 }, ...options,
  } };
}
const face = (initialRoll: number, additionalRoll?: number) => ({ initialRoll, additionalRoll });

describe("Core pp. 128–130 · standalone Skill Checks", () => {
  it("locks the declaration, spends LUCK on a failed DV tie once and leaves the turn alone", () => {
    const { start, send, reject, ids, read, end } = driver();
    start();
    const before = read().encounter;
    const command = check(side(ids[0], { luck: 2 }));
    send(command);
    const pending = read().session!.pending!;
    command.check.actor.luck = 4;
    expect(pending.actor.pointsToSpend).toBe(2);
    expect(read().encounter.combatants[0].luck.remaining).toBe(5);
    reject({ type: "pause" });
    reject(command);
    const roll = { type: "resolve", checkId: pending.id, actor: face(6) } as const;
    reject({ ...roll, luck: 0 } as CombatCommand);
    reject({ ...roll, checkId: "stale" });
    reject({ ...roll, actor: face(0) });
    reject({ ...roll, actor: face(6, 1) });
    send(roll);
    reject(roll);
    expect(read().session!.reports[0].actor).toMatchObject({ finalTotal: 13, outcome: "failure", margin: 0 });
    expect(read().encounter.combat).toEqual(before.combat);
    expect(before.combatants[0].luck.remaining).toBe(5);
    ids.forEach(() => end());
    expect(read().encounter.combatants[0].luck.remaining).toBe(3);
  });

  it("prevalidates manual critical dice before any RNG, and awards opposed ties to the defender", () => {
    const { start, send, reject, ids, read, random } = driver([10, 10], ([, npc]) => {
      npc.luck = { available: true, maximum: 5, remaining: 5 };
      npc.skills.push({ skillId: "perception", mode: "base", base: 33 });
    });
    start();
    const actor = side(ids[0], { mode: "automatic", luck: 1 });
    const oppose = (luck: number) => check(actor, { opposition: { kind: "opposed", defender: side(ids[1], { luck }) } });
    reject(oppose(6));
    send(oppose(2));
    const resolve = { type: "resolve", checkId: read().session!.pending!.id } as const;
    reject({ ...resolve, defender: face(1) });
    reject({ ...resolve, defender: face(1, 11) });
    expect(random.remaining).toBe(2);
    send({ ...resolve, defender: face(1, 10) });
    expect(random.remaining).toBe(0);
    const { actor: a, defender: b } = read().session!.reports[0];
    expect(a).toMatchObject({ finalTotal: 26, margin: 0, outcome: "failure", criticalState: "critical-success" });
    expect(b).toMatchObject({ finalTotal: 26, outcome: "success", criticalState: "critical-failure" });
    expect(b!.roll.dice.map(d => d.contribution)).toEqual([1, -10]);
    expect(b!.opposition).toMatchObject({ opponentRollId: a.roll.id });
    expect(read().encounter.combatants.slice(0, 2).map(c => c.luck.remaining)).toEqual([4, 3]);
  });

  it("applies recorded Base, scoped modifiers and serious wounds once (pp. 186, 412)", () => {
    const { start, send, ids, read } = driver([], ([, npc]) => {
      npc.health.hitPoints.current = 10;
      npc.skills.push({ skillId: "language", specialization: "French", mode: "base", base: 12,
        referenceStatValue: 4, includedModifierIds: ["included"] });
      npc.skillModifiers.push({ id: "included", skillId: "language", value: 2, source: "Already in Base" });
      npc.checkModifiers.push({ id: "excluded", scope: "attack", source: "Attack", value: 5 });
    });
    start();
    send(check(side(ids[1], { skillId: "language", specialization: "french", modifiers: [{ source: "Stress", value: -2 }] })));
    const pending = read().session!.pending!;
    expect(pending.actor.skillBase.finalBase).toBe(13);
    expect(pending.actor.modifiers.total).toBe(-4);
    send({ type: "resolve", checkId: pending.id, actor: face(5) });
    expect(read().session!.reports[0].actor.finalTotal).toBe(14);
  });

  it("requires valid participants and specialization, and supports cancelling before any roll", () => {
    const { start, send, reject, ids, read, random } = driver([4]);
    start();
    reject(check(side("missing")));
    reject(check(side(ids[0], { skillId: "language" })));
    reject(check(side(ids[0], { skillId: "missing" })));
    reject(check(side(ids[1], { luck: 1 })));
    reject(check(side(ids[0]), { opposition: { kind: "opposed", defender: side(ids[0]) } }));
    send(check(side(ids[0], { mode: "automatic", luck: 5 })));
    const checkId = read().session!.pending!.id;
    send({ type: "cancel-check", checkId });
    reject({ type: "resolve", checkId });
    expect(read().encounter.combatants[0].luck.remaining).toBe(5);
    expect(random.remaining).toBe(1);
    expect(read().session!.reports).toEqual([]);
  });

  it("requires 4× time and consumes one approved complementary result only on resolution", () => {
    const { start, send, reject, ids, read } = driver();
    start();
    send(check(side(ids[0])));
    send({ type: "resolve", checkId: read().session!.pending!.id, actor: face(9) });
    const complementaryId = availableBonuses(read().session!.reports)[0].id;
    const next = (actualSeconds: number) => side(ids[1], { complementaryId, extraTime: { normalSeconds: 3, actualSeconds } });
    reject(check(next(11)));
    reject(check(next(12), { opposition: { kind: "opposed", defender: side(ids[0], { complementaryId }) } }));
    send(check(next(12)));
    send({ type: "cancel-check", checkId: read().session!.pending!.id });
    send(check(next(120)));
    send({ type: "resolve", checkId: read().session!.pending!.id, actor: face(2) });
    expect(read().session!.reports[1].actor.finalTotal).toBe(9);
    expect(availableBonuses(read().session!.reports)).toEqual([]);
    reject(check(next(12), { task: "Different" }));
  });

  it("rejects unsafe margins and mode mismatches before rolling in manual-only combat", () => {
    const { ids, send, reject, roll } = driver([5]);
    send({ type: "prepare", ruleMode: "sandbox", diceMode: "manual", reactions: [] });
    reject({ type: "initiative", mode: "automatic", actorId: ids[0] });
    ids.forEach((_, i) => roll(i, i + 1));
    send({ type: "start" });
    reject(check(side(ids[0], { mode: "automatic" })));
    reject(check(side(ids[0]), { opposition: { kind: "difficulty", dv: Number.MIN_SAFE_INTEGER } }));
  });

  it("validates a mixed check in both directions and applies only the declared Action scopes", () => {
    const { ids, start, send, read, reject, random } = driver([1, 1], ([a, b]) => {
      a.health.hitPoints.current = 18;
      b.health.hitPoints.current = 17;
      a.skills = [{ skillId: "perception", mode: "level", level: 5 }];
    });
    start();
    send(check(side(ids[0]), { opposition: { kind: "opposed", defender: side(ids[1], { mode: "automatic", isAction: false }) } }));
    const checkId = read().session!.pending!.id;
    reject({ type: "resolve", checkId, actor: face(10) });
    send({ type: "resolve", checkId, actor: face(10, 10) });
    expect(random.remaining).toBe(0);
    expect(read().session!.reports[0]).toMatchObject({ actor: { finalTotal: 30 }, defender: { finalTotal: 5 } });
  });

  it.each(["strict", "assisted", "sandbox"] as const)("enforces retries in %s and logs exceptions", mode => {
    const { start, send, reject, ids, read } = driver([2, 7]);
    start(mode);
    const actor = side(ids[0], { mode: "automatic" });
    const attempt = () => send({ type: "resolve", checkId: read().session!.pending!.id });
    send(check(actor));
    attempt();
    const retry = check(actor, { task: "  SPOT   the courier " });
    const override = check(actor, { overrideReason: "Owner exception" });
    reject(override, read().revision - 1);
    if (mode !== "sandbox") reject(retry);
    if (mode === "strict") {
      reject(override);
      send(check(actor, { improvedOdds: "Better lighting" }));
    } else send(mode === "assisted" ? override : retry);
    attempt();
    const events = read().session!.history.transactions.at(-1)!.events;
    const exceptions = events.filter(e => e.type === "rule.overridden");
    expect(exceptions.length).toBe(mode === "strict" ? 0 : 1);
    if (mode === "assisted") expect(exceptions[0].payload.override.reason).toBe("Owner exception");
    if (mode !== "strict") {
      const record = read().session!.reports.at(-1)!.override!;
      expect(record.stateRevision).toBe(read().revision - 1);
      expect(exceptions[0].payload.override).toMatchObject({
        actionId: record.actionId, mode, stateRevision: record.stateRevision, violationId: "retry",
        authorization: mode === "sandbox" ? "sandbox-policy" : "explicit-override",
      });
    }
  });
});
