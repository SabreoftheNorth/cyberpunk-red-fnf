import { describe, expect, it } from "vitest";
import { validateHistory } from "../../../src/domain/validation";
import { createArmorInstance } from "../../../src/domain/factories";
import { CORE_ARMOR } from "../../../src/content/core";
import { driver } from "./combat-driver";

const setup = { type: "prepare" as const, ruleMode: "strict" as const, diceMode: "mixed" as const, reactions: [] };

describe("Core pp. 126–127, 168 · owner-directed initiative", () => {
  it("revalidates occupied squares and blocks injuries before committing a queue", () => {
    driver([], ([a, b]) => { b.position = a.position; }).reject(setup);
    driver([], ([a]) => {
      a.injuries.push({ id: "injury", definitionId: "broken-arm", location: "body", treatmentState: "untreated" });
    }).reject({ ...setup, ruleMode: "sandbox" });
  });

  it("resolves disjoint tie groups independently and refuses cross-group rolls", () => {
    const { send, reject, ids, read, roll } = driver();
    send(setup);
    [4, 8, 8, 4].forEach((n, i) => roll(i, n));
    reject({ type: "initiative", actorId: ids[3], mode: "manual", face: 8 });
    roll(2, 2);
    roll(1, 1);
    roll(0, 9);
    roll(3, 10);
    expect(read().encounter.combat.initiative.entries.map(e => e.combatantId))
      .toEqual([ids[2], ids[1], ids[3], ids[0]]);
  });

  it("preserves prior Solo Reaction and handles zero MOVE and a single participant", () => {
    const { send, read, roll, end } = driver([], actors => {
      actors.length = 1;
      actors[0].stats.base.MOVE = 0;
      actors[0].roles.roles = [{ roleId: "solo", rank: 3 }];
      actors[0].roles.allocations = [{ id: "existing", roleId: "solo", abilityId: "initiative-reaction", points: 2 }];
    });
    send(setup);
    roll(0, 10);
    send({ type: "start" });
    end();
    const { clock, initiative, currentTurn } = read().encounter.combat;
    expect(initiative.entries[0].initiativeValue).toBe(18);
    expect(clock.completedRounds).toBe(1);
    expect(currentTurn?.movement.standard.grantedSquares).toBe(0);
    expect(currentTurn?.action.status).toBe("available");
  });

  it("preserves initial totals through partial, repeated and nested ties", () => {
    const { read, send, reject, roll, ids } = driver();
    send(setup);
    reject({ type: "start" });
    [9, 9, 9, 8].forEach((face, index) => roll(index, face));
    const queue = () => read().encounter.combat.initiative;
    expect(queue().status).toBe("resolving-ties");
    roll(1, 1);
    roll(2, 1);
    reject({ type: "initiative", actorId: ids[1], mode: "automatic" });
    reject({ type: "initiative", actorId: ids[3], mode: "automatic" });
    roll(0, 5);
    roll(2, 1);
    roll(1, 1);
    reject({ type: "start" });
    roll(1, 8);
    roll(2, 10);
    expect(queue().status).toBe("ready");
    expect(queue().entries.map(e => e.combatantId)).toEqual([ids[0], ids[2], ids[1], ids[3]]);
    expect(queue().entries.map(e => e.initiativeValue)).toEqual([15, 15, 15, 14]);
    expect(queue().entries[1].tieBreakRolls.map(r => r.dieResult)).toEqual([1, 1, 10]);
    const event = read().session!.history.transactions[2].events[1];
    if (event.type !== "initiative.rolled") throw new Error("Missing roll");
    expect(event.payload.entry.tieBreakRolls).toEqual([]);
  });

  it("rolls a single d10 even on 1 or 10 and refuses wrong mode, extra faces and stale commands", () => {
    const { send, reject, read, ids, random } = driver([1, 10]);
    send({ ...setup, diceMode: "automatic" });
    const roll = { type: "initiative", actorId: ids[0], mode: "automatic" } as const;
    reject({ ...roll, mode: "manual", face: 10 });
    reject({ ...roll, face: 4 });
    reject(roll, 0);
    send(roll);
    reject(roll);
    send({ ...roll, actorId: ids[1] });
    expect(random.remaining).toBe(0);
    expect(read().encounter.combat.initiative.entries.slice(0, 2).map(e => e.initiativeValue)).toEqual([7, 16]);
  });

  it("locks valid Solo allocations and applies armor and scoped modifiers once (pp. 96, 146, 184–185)", () => {
    const { read, send, reject, roll, ids } = driver([], ([actor]) => {
      actor.roles.roles.push({ roleId: "solo", rank: 4 });
      actor.roles.allocations.push({ id: "keep", roleId: "solo", abilityId: "spot-weakness", points: 1 });
      const armor = createArmorInstance(CORE_ARMOR.find(a => a.name === "Flak")!, "body");
      actor.inventory.armor.push({ ...armor, equipped: true });
      actor.checkModifiers.push({ scope: "initiative", source: "Test", value: 2, id: "test" });
    });
    const reaction = { actorId: ids[0], points: 3 };
    reject({ ...setup, reactions: [{ ...reaction, points: 4 }] });
    reject({ ...setup, reactions: [{ actorId: ids[1], points: 1 }] });
    send({ ...setup, reactions: [reaction] });
    [10, 4, 3, 2].forEach((face, i) => roll(i, face));
    send({ type: "start" });
    const { combat, combatants } = read().encounter;
    expect(combatants[0].roles.allocations).toHaveLength(2);
    expect(combat.initiative.entries[0].initialRoll).toMatchObject({ reflex: 2, total: 17 });
    expect(combat.currentTurn?.movement.standard.grantedSquares).toBe(1);
  });

  it("excludes reserves and removed actors, and gates unsupported states even in Sandbox", () => {
    const { send, read } = driver([], actors => {
      actors[1].participation = "reserve";
      actors[1].position = null;
      actors[2].participation = "removed";
      actors[2].position = null;
    });
    send(setup);
    expect(read().encounter.combat.initiative.entries).toHaveLength(2);
    for (const reason of ["dead", "mortal", "unconscious", "automated", "empty"]) {
      driver([], actors => {
        const actor = actors[0];
        if (reason === "dead") actor.health.lifeState = "dead";
        if (reason === "mortal") actor.health.hitPoints.current = 0;
        if (reason === "unconscious") actor.health.consciousness = "unconscious";
        if (reason === "automated") actor.controlMode = "automated";
        if (reason === "empty") actors.length = 0;
      }).reject({ ...setup, ruleMode: "sandbox" });
    }
  });
});

describe("atomic combat lifecycle · Core p. 168", () => {
  it("wraps three rounds, preserving order, fresh budgets, timestamps and the transaction chain", () => {
    const { start, read, ids, end } = driver();
    start();
    const first = read().encounter;
    for (let i = 0; i < 12; i++) {
      const turn = read().encounter.combat.currentTurn!;
      expect(turn.combatantId).toBe(ids[i % 4]);
      expect(turn.action).toEqual({ status: "available" });
      expect(turn.movement).toEqual({ standard: { grantedSquares: 5, spentSquares: 0, started: false, closed: false }, run: null });
      end();
    }
    const { history, snapshots } = read().session!;
    expect(first.combat.clock.completedRounds).toBe(0);
    expect(read().encounter.combat.clock).toEqual({ completedRounds: 3, roundNumber: 4, totalTurnsCompleted: 12 });
    expect(validateHistory(history, snapshots).valid).toBe(true);
    expect(history.transactions.at(-1)!.events.map(e => [e.type, e.context.elapsedSeconds])).toEqual([
      ["turn.ended", 6], ["round.ended", 9], ["round.started", 9], ["turn.started", 9],
    ]);
    const events = history.transactions.flatMap(t => t.events);
    expect(events.every((e, i) => e.sequence === i + 1)).toBe(true);
    expect(snapshots.at(-1)!.state).not.toBe(read().encounter);
    expect(read().encounter.combat.currentTurn?.id).not.toBe(first.combat.currentTurn?.id);
  });

  it("rejects wrong turns, editor changes and stale confirmations, and preserves paused state", () => {
    const { send, reject, read, start, ids } = driver();
    read().setMode("edit");
    reject(setup);
    read().setMode("combat");
    reject(setup, 0);
    start();
    const { combat } = read().encounter;
    const turn = { type: "end-turn", actorId: ids[0], turnId: combat.currentTurn!.id } as const;
    reject({ ...turn, actorId: ids[1] });
    reject({ ...turn, turnId: "stale" });
    send({ type: "pause" });
    reject(turn);
    reject({ type: "pause" });
    read().setMode("edit");
    read().undoEdit();
    expect(read().mode).toBe("combat");
    expect(() => read().resetDevelopmentEncounter()).toThrow();
    expect(() => read().reserveCombatant(ids[0])).toThrow();
    send({ type: "resume" });
    expect(read().encounter.combat).toEqual(combat);
    send(turn);
    reject(turn);
  });

  it("concludes explicitly without counting a partial round or restoring LUCK", () => {
    const { read, send, reject, start, end } = driver();
    start();
    end();
    send({ type: "complete", outcome: "retreat", summary: "Time to go" });
    expect(read().encounter.conclusion).toEqual({ outcome: "retreat", summary: "Time to go", concludedAt: "2026-12-28T10:00:00.000Z" });
    expect(read().encounter.combat.currentTurn).toBeNull();
    expect(read().encounter.combat.clock.completedRounds).toBe(0);
    reject({ type: "resume" });
    reject({ type: "abandon" });
    read().createBattlefield({ name: "Fresh", columns: 10, rows: 10 });
    expect(read().session).toBeNull();
  });

  it("can abandon unfinished initiative without declaring an outcome", () => {
    const { read, send, reject } = driver();
    send(setup);
    reject({ type: "complete", outcome: "custom" });
    send({ type: "abandon" });
    expect(read().encounter.status).toBe("abandoned");
    expect(read().encounter.conclusion).toBeNull();
    reject(setup);
  });
});
