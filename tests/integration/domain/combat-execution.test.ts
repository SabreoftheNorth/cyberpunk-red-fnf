import { describe, expect, it } from "vitest";
import { WORKSPACE_CONTENT } from "../../../src/content/catalog";
import { movementPreview } from "../../../src/domain/combat/movement";
import type { CheckDeclaration, CombatCommand, SkillUse } from "../../../src/domain/combat/contracts";
import { driver } from "./combat-driver";

const object = { kind: "use-object", notes: "Pull lever", target: { type: "position", position: { x: 2, y: 8 } } } as const;
const skill = { kind: "use-skill", notes: "Track", skillId: "perception", target: { type: "self" } } as const;
const event = { type: "event", description: "Crosses the line" } as const;
const slot = (initiativePosition: number) => ({ type: "initiative-position" as const, initiativePosition });

function game(prone = false) {
  const d = driver([5], ([actor]) => { if (prone) actor.posture = "prone"; });
  d.start();
  const encounter = () => d.read().encounter;
  const combat = () => encounter().combat;
  const turn = () => combat().currentTurn!;
  const at = () => ({ actorId: turn().combatantId, turnId: turn().id });
  const move = (x: number, y: number, budget: "standard" | "run" = "standard") =>
    ({ ...at(), type: "move" as const, destination: { x, y }, budget });
  const skillCommand = (binding: SkillUse, id = at().actorId): Extract<CombatCommand, { type: "declare" }> => {
    const check: CheckDeclaration = {
      task: skill.notes, useSkill: binding,
      actor: { actorId: id, mode: "automatic", skillId: skill.skillId, isAction: true, luck: 1, modifiers: [] },
      opposition: { kind: "difficulty", dv: 13 },
    };
    return { type: "declare", check };
  };
  const finish = () => d.send({ type: "resolve", checkId: d.read().session!.pending!.id });
  const nextRound = () => d.ids.forEach(() => d.end());
  return { ...d, encounter, combat, turn, at, move, skillCommand, finish, nextRound };
}

describe("Core pp. 127, 168–169 · movement and Actions", () => {
  it("previews without mutating and commits diagonal steps split around an Action", () => {
    const { move, send, at, turn, encounter, read } = game();
    const first = encounter();
    expect(movementPreview(first, WORKSPACE_CONTENT, { x: 2, y: 7 }, "standard").cost).toBe(1);
    expect(first.combatants[0].position).toEqual({ x: 1, y: 8 });
    send(move(2, 7));
    send({ type: "object", ...at(), action: object, outcome: "Lever pulled" });
    send(move(2, 5));
    expect(turn().movement.standard.spentSquares).toBe(3);
    expect(turn().action).toEqual({ status: "spent", kind: "use-object" });
    expect(read().session!.history.transactions.at(-1)!.events[0]).toMatchObject({
      type: "movement.resolved", payload: { result: { movementSpent: 2, movementRemaining: 2 } },
    });
    expect(first.combatants[0].position).toEqual({ x: 1, y: 8 });
  });

  it("rejects stale, spoofed, occupied, obstructed, zero and over-budget routes", () => {
    const { move, send, reject, read, ids } = game();
    const rev = read().revision;
    for (const [x, y] of [[3, 10], [1, 8], [-1, 5], [2.5, 7], [6, 6], [9, 8]]) reject(move(x, y));
    reject({ ...move(1, 7), actorId: ids[1] });
    reject({ ...move(1, 7), turnId: "old" });
    reject({ ...move(1, 7), cost: 0 } as CombatCommand);
    reject(move(1, 7, "run"));
    send(move(1, 7));
    reject(move(1, 6), rev);
    send({ type: "pause" });
    reject(move(1, 6));
  });

  it("detours around occupied corners and unsupported cells, honoring authored costs", () => {
    const { encounter, move } = game();
    const state = structuredClone(encounter());
    const destination = move(2, 7).destination;
    state.combatants[1].position = { x: 2, y: 8 };
    state.battlefield.terrain.tiles.push({
      position: destination, elevation: 0, terrainDefinitionId: state.battlefield.terrain.defaultTerrainDefinitionId,
      movementCostOverride: 2,
    });
    expect(movementPreview(state, WORKSPACE_CONTENT, destination, "standard").cost).toBe(3);
    state.battlefield.terrain.tiles.at(-1)!.elevation = 1;
    expect(() => movementPreview(state, WORKSPACE_CONTENT, destination, "standard")).toThrow(/route/);
  });

  it("Run needs a step, preserves unspent standard movement and cannot be bought twice", () => {
    const { send, reject, move, at, turn, nextRound } = game();
    const run = { ...at(), type: "run" as const };
    reject(run);
    send(move(2, 8));
    send(run);
    expect(turn().movement.run?.grantedSquares).toBe(5);
    reject(run);
    reject({ type: "object", ...at(), action: object, outcome: "Extra" });
    send(move(2, 3, "run"));
    reject(move(2, 4, "run"));
    send(move(2, 7));
    expect(turn().movement.standard.spentSquares).toBe(5);
    nextRound();
    expect(turn().movement.run).toBeNull();
    expect(turn().movement.standard.spentSquares).toBe(0);
  });

  it("permits Run after exhausting standard movement", () => {
    const { send, move, at, turn } = game();
    send(move(1, 3));
    send({ type: "run", ...at() });
    expect(turn().movement.run?.grantedSquares).toBe(5);
  });

  it("blocks prone movement until Get Up, preserving the Move Action", () => {
    const { send, reject, move, at, turn, nextRound } = game(true);
    reject(move(1, 7));
    reject({ type: "run", ...at() });
    send({ type: "get-up", ...at() });
    send(move(1, 7));
    expect(turn().action).toEqual({ status: "spent", kind: "get-up" });
    nextRound();
    reject({ type: "get-up", ...at() });
  });

  it("spends an Action on a failed quick check only at resolution", () => {
    const { send, reject, skillCommand, finish, turn, at, read, ids } = game();
    const binding = { source: "quick", turnId: turn().id } as const;
    reject(skillCommand(binding, ids[1]));
    const command = skillCommand(binding);
    command.check.actor.isAction = false;
    reject(command);
    send(skillCommand(binding));
    reject({ type: "get-up", ...at() });
    send({ type: "cancel-check", checkId: read().session!.pending!.id });
    expect(turn().action.status).toBe("available");
    send(skillCommand(binding));
    finish();
    expect(read().session!.reports[0].actor.outcome).toBe("failure");
    expect(turn().action).toEqual({ status: "spent", kind: "use-skill" });
    reject(skillCommand(binding));
  });
});

describe("Core pp. 128, 169 · three-second installments", () => {
  it("pays 3 + 3 + final Action on a seven-second skill task and rolls once", () => {
    const { send, reject, at, skillCommand, finish, random, combat, nextRound, read } = game();
    send({ type: "begin-task", ...at(), seconds: 7, action: skill });
    const taskId = combat().ongoingTasks[0].id;
    const check = () => skillCommand({ source: "task", taskId, turnId: at().turnId });
    reject({ type: "continue-task", ...at(), taskId });
    nextRound();
    reject(check());
    send({ type: "continue-task", ...at(), taskId });
    nextRound();
    expect(combat().ongoingTasks[0].investedSeconds).toBe(6);
    reject({ type: "continue-task", ...at(), taskId, outcome: "Skip check" });
    const altered = check();
    altered.check.actor.skillId = "brawling";
    reject(altered);
    send(check());
    expect(random.remaining).toBe(1);
    send({ type: "cancel-check", checkId: read().session!.pending!.id });
    expect(combat().ongoingTasks[0].investedSeconds).toBe(6);
    send(check());
    finish();
    expect(combat().ongoingTasks[0]).toMatchObject({ investedSeconds: 7, status: "completed" });
    expect(random.remaining).toBe(0);
  });

  it("requires a recorded owner interruption decision and an object ruling at completion", () => {
    const { send, reject, at, combat, nextRound, ids, end, read } = game();
    send({ type: "begin-task", ...at(), seconds: 6, action: object });
    nextRound();
    const taskId = combat().ongoingTasks[0].id;
    reject({ type: "end-turn", ...at() });
    reject({ type: "end-turn", ...at(), rulings: [{ taskId: "bad", decision: "cancel" }] });
    send({ type: "end-turn", ...at(), rulings: [{ taskId, decision: "retain" }] });
    expect(read().session!.history.transactions.at(-1)!.events[0]).toMatchObject({
      type: "task.changed", payload: { decision: "retain" },
    });
    ids.slice(1).forEach(() => end());
    reject({ type: "continue-task", ...at(), taskId });
    send({ type: "continue-task", ...at(), taskId, outcome: "Lever moved" });
    expect(combat().ongoingTasks[0].status).toBe("completed");
    nextRound();
    reject({ type: "continue-task", ...at(), taskId, outcome: "Again" });
  });

  it("can cancel an interrupted task after spending the Action elsewhere", () => {
    const { send, at, combat, nextRound, reject } = game();
    reject({ type: "begin-task", ...at(), seconds: 3, action: object });
    send({ type: "begin-task", ...at(), seconds: 9, action: object });
    nextRound();
    send({ type: "object", ...at(), action: object, outcome: "Manual" });
    const taskId = combat().ongoingTasks[0].id;
    send({ type: "end-turn", ...at(), rulings: [{ taskId, decision: "cancel" }] });
    expect(combat().ongoingTasks[0].status).toBe("cancelled");
  });
});

describe("Core pp. 127, 169 · Held Actions", () => {
  it("locks a later slot, forces a decision and leaves the interrupted turn intact", () => {
    const { at, send, end, reject, turn, combat, move } = game();
    const hold = { type: "hold", ...at(), action: object, trigger: slot(2) } as const;
    reject({ ...hold, trigger: slot(1) });
    reject({ ...hold, trigger: slot(5) });
    reject({ ...hold, trigger: { type: "event", description: "  " } });
    for (const kind of ["move", "run", "net-actions", "attack", "hold-action"]) {
      reject({ ...hold, action: { ...object, kind } } as CombatCommand);
    }
    send(hold);
    const heldId = combat().heldActions[0].id;
    reject({ ...hold, trigger: slot(3) });
    reject({ type: "trigger", ...at(), heldId });
    end();
    const interrupted = turn();
    expect(combat().pendingHeldAction?.interruptedTurnId).toBe(interrupted.id);
    reject(move(3, 9));
    reject({ type: "end-turn", ...at() });
    reject({ type: "execute-held", ...at(), heldId });
    send({ type: "execute-held", ...at(), heldId, outcome: "Activated" });
    expect(turn()).toEqual(interrupted);
    expect(combat().heldActions[0].status).toBe("resolved");
    reject({ type: "forgo", ...at(), heldId });
  });

  it("interrupts a segment with a held skill, preserves owner and target, and resumes movement", () => {
    const { send, reject, combat, at, end, turn, move, skillCommand, finish, ids, encounter } = game();
    send({ type: "hold", ...at(), trigger: event,
      action: { ...skill, target: { type: "combatant", combatantId: ids[1] } } });
    end();
    send(move(3, 9));
    const heldId = combat().heldActions[0].id;
    send({ type: "trigger", ...at(), heldId });
    const interrupted = turn();
    const binding = { source: "held", turnId: interrupted.id, heldId } as const;
    const command = skillCommand(binding, ids[0]);
    reject(skillCommand(binding, ids[1]));
    reject({ type: "execute-held", ...at(), heldId, outcome: "Skip check" });
    command.check.opposition = { kind: "opposed", defender: {
      actorId: ids[2], skillId: "stealth", luck: 0, mode: "manual", modifiers: [], isAction: false,
    } };
    reject(command);
    send(skillCommand(binding, ids[0]));
    reject({ type: "forgo", ...at(), heldId });
    finish();
    expect(turn()).toEqual(interrupted);
    expect(encounter().combatants[0].luck.remaining).toBe(4);
    expect(combat().pendingHeldAction).toBeNull();
    send(move(3, 8));
    expect(turn().movement.standard.spentSquares).toBe(2);
  });

  it("allows the owner to choose among simultaneous holds and forgo both", () => {
    const { send, reject, at, end, combat } = game();
    for (let i = 0; i < 2; i++) {
      send({ type: "hold", ...at(), action: object, trigger: slot(3) });
      end();
    }
    const [first, second] = combat().heldActions;
    reject({ type: "end-turn", ...at() });
    send({ type: "trigger", ...at(), heldId: second.id });
    send({ type: "forgo", ...at(), heldId: second.id });
    expect(combat().pendingHeldAction?.heldActionId).toBe(first.id);
    send({ type: "forgo", ...at(), heldId: first.id });
    expect(combat().heldActions.map(h => h.status)).toEqual(["forgone", "forgone"]);
    end();
  });

  it("expires waiting events at round wrap", () => {
    const { send, reject, at, combat, nextRound } = game();
    send({ type: "hold", ...at(), action: object, trigger: event });
    nextRound();
    const held = combat().heldActions[0];
    expect(held.status).toBe("expired");
    reject({ type: "trigger", ...at(), heldId: held.id });
  });

  it("allows held Get Up for a prone owner without spending another actor's Action", () => {
    const { send, at, end, combat, turn, encounter } = game(true);
    send({ type: "hold", ...at(), trigger: slot(2), action: { kind: "get-up", target: { type: "self" } } });
    end();
    send({ type: "execute-held", ...at(), heldId: combat().heldActions[0].id });
    expect(encounter().combatants[0].posture).toBe("standing");
    expect(turn().action.status).toBe("available");
  });
});

describe("Batch C boundaries", () => {
  it("keeps unsupported zero-cost, fractional and hazardous tiles out of committed paths", () => {
    const { encounter } = game();
    const state = structuredClone(encounter());
    const destination = { x: 2, y: 8 };
    const tile = { position: destination, elevation: 0, terrainDefinitionId: state.battlefield.terrain.defaultTerrainDefinitionId };
    for (const option of [{ movementCostOverride: 0 }, { movementCostOverride: 0.5 },
      { additionalHazards: [{ type: "fire" as const }] }]) {
      state.battlefield.terrain.tiles = [{ ...tile, ...option }];
      expect(() => movementPreview(state, WORKSPACE_CONTENT, destination, "standard")).toThrow(/route/);
    }
  });

  it("rejects unknown targets, unsupported areas and an omitted object ruling before spending", () => {
    const { at, reject, turn } = game();
    const command = { ...at(), type: "object", action: object, outcome: "Done" } as const;
    for (const target of [{ type: "combatant", combatantId: "unknown" }, { type: "object", objectId: "unknown" },
      { type: "position", position: { x: -1, y: 0 } }, { type: "area", positions: [] }, { type: "none" }]) {
      reject({ ...command, action: { ...object, target } } as CombatCommand);
    }
    reject({ ...command, outcome: "  " });
    expect(turn().action.status).toBe("available");
  });

  it("requires extra time to fit the task and preserves specialized skill identity", () => {
    const { send, reject, at, skillCommand, combat, nextRound, finish, read } = game();
    const quick = skillCommand({ source: "quick", turnId: at().turnId });
    quick.check.actor.extraTime = { normalSeconds: 2, actualSeconds: 8 };
    reject(quick);
    const language = { ...skill, skillId: "language", specialization: "French" };
    send({ type: "begin-task", ...at(), action: language, seconds: 8 });
    const taskId = combat().ongoingTasks[0].id;
    nextRound();
    send({ type: "continue-task", ...at(), taskId });
    nextRound();
    const command = skillCommand({ source: "task", taskId, turnId: at().turnId });
    command.check.actor.skillId = "language";
    command.check.actor.specialization = "Spanish";
    reject(command);
    command.check.actor.specialization = "French";
    command.check.actor.extraTime = quick.check.actor.extraTime;
    send(command);
    finish();
    expect(read().session!.reports[0].check.actor.modifiers.extraTimeBonus).toBe(1);
    expect(combat().ongoingTasks[0].status).toBe("completed");
  });

  it("retains the triggered decision after cancelling a held roll and after pause/resume", () => {
    const { send, reject, end, at, skillCommand, combat, turn, read, random, ids } = game();
    send({ type: "hold", ...at(), action: skill, trigger: slot(2) });
    end();
    const heldId = combat().heldActions[0].id;
    const before = turn();
    send(skillCommand({ source: "held", heldId, turnId: before.id }, ids[0]));
    send({ type: "cancel-check", checkId: read().session!.pending!.id });
    send({ type: "pause" });
    reject({ type: "forgo", ...at(), heldId });
    send({ type: "resume" });
    expect(combat().pendingHeldAction?.heldActionId).toBe(heldId);
    send({ type: "forgo", ...at(), heldId });
    expect(turn()).toEqual(before);
    expect(random.remaining).toBe(1);
    expect(read().encounter.combatants[0].luck.remaining).toBe(5);
  });

  it("requires distinct rulings for multiple missed tasks and closes unfinished work on conclusion", () => {
    const { send, reject, end, at, combat, nextRound, ids } = game();
    send({ type: "begin-task", ...at(), action: object, seconds: 10 });
    nextRound();
    send({ type: "begin-task", ...at(), action: skill, seconds: 12 });
    const retain = { taskId: combat().ongoingTasks[0].id, decision: "retain" as const };
    send({ type: "end-turn", ...at(), rulings: [retain] });
    ids.slice(1).forEach(() => end());
    reject({ type: "end-turn", ...at(), rulings: [retain, retain] });
    send({ type: "hold", ...at(), trigger: event, action: object });
    send({ type: "complete", outcome: "retreat" });
    expect(combat().ongoingTasks.map(t => t.status)).toEqual(["cancelled", "cancelled"]);
    expect(combat().heldActions[0].status).toBe("expired");
  });
});
