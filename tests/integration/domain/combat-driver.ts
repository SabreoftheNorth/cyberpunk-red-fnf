import { expect } from "vitest";
import { createWarehouseFixture } from "../../../src/domain/fixtures";
import { DiceEngine, SequenceRandomSource } from "../../../src/domain/dice";
import type { CombatCommand } from "../../../src/domain/combat/contracts";
import type { CombatantInstance, RuleMode } from "../../../src/domain/models";
import { createEncounterStore } from "../../../src/stores/encounter-store";

export function driver(sequence: number[] = [], configure?: (actors: CombatantInstance[]) => void) {
  const { encounter } = createWarehouseFixture();
  configure?.(encounter.combatants);
  const ids = encounter.combatants.map(c => c.id);
  const random = new SequenceRandomSource(sequence);
  let serial = 0;
  const store = createEncounterStore(encounter, { engine: new DiceEngine(random), context: {
    generateId: () => "generated-" + ++serial, now: () => "2026-12-28T10:00:00.000Z",
  } });
  const read = store.getState;
  function send(command: CombatCommand, revision = read().revision) {
    const result = read().dispatchCombat(revision, command);
    if (!result.accepted) throw new Error(result.message);
  }
  function reject(command: CombatCommand, revision = read().revision) {
    const before = read();
    const dice = random.remaining;
    expect(read().dispatchCombat(revision, command).accepted).toBe(false);
    expect(read()).toBe(before);
    expect(random.remaining).toBe(dice);
  }
  function roll(index: number, face: number) {
    send({ type: "initiative", actorId: ids[index], mode: "manual", face });
  }
  function start(ruleMode: RuleMode = "strict") {
    send({ type: "prepare", ruleMode, diceMode: "mixed", reactions: [] });
    ids.forEach((_, i) => roll(i, 10 - i));
    send({ type: "start" });
  }
  function end() {
    const turn = read().encounter.combat.currentTurn!;
    send({ type: "end-turn", actorId: turn.combatantId, turnId: turn.id });
  }
  return { restore: store.setState, ids, random, send, reject, read, roll, start, end };
}
