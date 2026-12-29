import { expect, it, vi } from "vitest";
import { createWarehouseFixture, WAREHOUSE_CONTENT } from "../../../src/domain/fixtures";
import { createAutosave } from "../../../src/services/persistence/autosave";
import { encode, guardWrite, type RecoveryRow, type RecoveryStorage } from "../../../src/services/persistence/database";
import { createEncounterStore } from "../../../src/stores/encounter-store";
import { driver } from "../domain/combat-driver";

class Storage implements RecoveryStorage {
  row?: RecoveryRow;
  unavailable = false;
  full = false;
  writes: number[] = [];
  async read() {
    if (this.unavailable) throw new Error("Access denied");
    return this.row;
  }
  async replace(expected: RecoveryRow | undefined, next: RecoveryRow) {
    guardWrite(this.row, expected, next.revision);
    this.writes.push(next.revision);
    if (this.full) throw new Error("Quota exceeded");
    this.row = next;
  }
}
async function open(storage = new Storage()) {
  const store = createEncounterStore();
  const save = createAutosave(store, storage);
  await save.start();
  const read = store.getState;
  function load(name: string) {
    read().loadEncounter({ ...createWarehouseFixture().encounter, name });
  }
  return { store, save, storage, read, load };
}

it("orders rapid publishes behind a delayed write, ignoring duplicate and stale revisions", async () => {
  const { save, storage, load, store, read } = await open();
  const original = storage.replace.bind(storage);
  let release!: () => void;
  const gate = new Promise<void>(r => { release = r; });
  const replace = vi.spyOn(storage, "replace").mockImplementationOnce(async (prev, next) => {
    await gate;
    await original(prev, next);
  });
  load("First");
  const stale = read();
  load("Second");
  load("Third");
  store.setState({ revision: 3 });
  store.setState(stale);
  await vi.waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
  expect(save.status.getState().phase).toBe("saving");
  release();
  await save.idle();
  expect(storage.writes).toEqual([1, 2, 3]);
  expect((await open(storage)).read().encounter.name).toBe("Third");
});

it("rejects a competing tab, even if it queues a numerically higher revision", async () => {
  const a = await open();
  a.load("Shared");
  await a.save.idle();
  const b = await open(a.storage);
  a.load("Winner");
  await a.save.idle();
  b.load("Other tab");
  b.load("Other tab again");
  await b.save.idle();
  expect(b.save.status.getState().phase).toBe("conflict");
  expect(b.read().encounter.name).toBe("Other tab again");
  expect((await open(a.storage)).read().encounter.name).toBe("Winner");
  expect(() => guardWrite(a.storage.row, a.storage.row, 2)).toThrow();
});

it("preserves the last good row on quota failure, supports in-memory play and retries", async () => {
  const { save, storage, load, read } = await open();
  load("Good");
  await save.idle();
  storage.full = true;
  load("New");
  await save.idle();
  expect(save.status.getState()).toMatchObject({ phase: "write-error", revision: 1 });
  expect(read().encounter.name).toBe("New");
  expect((await open(storage)).read().encounter.name).toBe("Good");
  storage.full = false;
  await save.retry();
  expect((await open(storage)).read().encounter.name).toBe("New");
});

it("does not poison the queue on transient failures or invalid outgoing encounters", async () => {
  const { save, storage, load, store, read } = await open();
  load("First");
  await save.idle();
  store.setState({ revision: 2, encounter: { ...read().encounter, combatants: [read().encounter.combatants[0], read().encounter.combatants[0]] } });
  await save.idle();
  expect(save.status.getState().phase).toBe("write-error");
  expect(storage.row?.revision).toBe(1);
  load("Later");
  await save.idle();
  expect(storage.row?.revision).toBe(3);
});

it("keeps future versions, malformed and damaged data untouched, without replacing the workspace", async () => {
  for (const row of [
    await encode('{"version":2,"revision":1}', 1), await encode("{", 1),
    { ...await encode("{}", 1), data: "tampered" }, await encode('{"revision":1,"version":1}', 1),
  ]) {
    const storage = new Storage();
    storage.row = row;
    const { save, load, read } = await open(storage);
    expect(save.status.getState().phase).toBe("read-error");
    expect(read().revision).toBe(0);
    load("In memory");
    await save.idle();
    expect(storage.row).toBe(row);
    expect(storage.writes).toEqual([]);
  }
});

it("resumes saving after a failed read only when storage is empty", async () => {
  const storage = new Storage();
  storage.unavailable = true;
  const { load, save } = await open(storage);
  load("Local");
  expect(save.status.getState().phase).toBe("read-error");
  storage.unavailable = false;
  await save.retry();
  expect((await open(storage)).read().encounter.name).toBe("Local");
  storage.unavailable = true;
  const b = await open(storage);
  b.load("Keep me");
  storage.unavailable = false;
  await b.save.retry();
  expect(b.save.status.getState().phase).toBe("conflict");
  expect(b.read().encounter.name).toBe("Keep me");
  expect((await open(storage)).read().encounter.name).toBe("Local");
});

it("ignores previews and incomplete edits, then saves the committed stroke at its existing revision", async () => {
  const { read, save, storage } = await open();
  read().setMode("edit");
  expect(storage.writes).toHaveLength(0);
  read().createBattlefield({ name: "Street", columns: 10, rows: 10 });
  await save.idle();
  const previous = storage.row;
  read().beginEditTransaction("Paint");
  const floor = read().encounter.battlefield.terrain.defaultTerrainDefinitionId;
  read().applyTerrainStroke({
    tool: "paint", terrainDefinitionId: WAREHOUSE_CONTENT.terrain.find(t => t.id !== floor)!.id,
    positions: [{ x: 2, y: 2 }],
  });
  await save.idle();
  expect(storage.row).toBe(previous);
  const revision = read().revision;
  read().commitEditTransaction();
  await save.idle();
  expect(storage.row?.revision).toBe(revision);
  read().resetDevelopmentEncounter();
  await save.idle();
  const next = (await open(storage)).read();
  expect(next.encounter.name).toBe("Street");
  expect(next.mode).toBe("edit");
  expect(next.editorHistory.past).toEqual([]);
  expect(next.encounter.battlefield.terrain.tiles).toHaveLength(1);
  expect(storage.row?.data).not.toMatch(/editorHistory|snapshots|camera/);
});

it("restores a triggered hold behind a discarded dice declaration, then saves resolution exactly once", async () => {
  const d = driver();
  d.start();
  const turn = d.read().encounter.combat.currentTurn!;
  d.send({ type: "hold", actorId: turn.combatantId, turnId: turn.id,
    action: { kind: "use-skill", skillId: "perception", notes: "Spot", target: { type: "self" } },
    trigger: { type: "initiative-position", initiativePosition: 2 } });
  d.end();
  const { store, save, storage, read } = await open();
  const { encounter, session, revision } = d.read();
  store.setState({ encounter, session, revision });
  const { currentTurn, pendingHeldAction } = read().encounter.combat;
  const declaration = { type: "declare" as const, check: {
    task: "Spot", actor: { actorId: turn.combatantId, skillId: "perception", isAction: true,
      mode: "manual" as const, modifiers: [], luck: 2 },
    opposition: { kind: "difficulty" as const, dv: 10 },
    useSkill: { source: "held" as const, turnId: currentTurn!.id, heldId: pendingHeldAction!.heldActionId },
  } };
  // Dispatch through the actual receiving store, preserving its injected services.
  expect(read().dispatchCombat(read().revision, declaration).accepted).toBe(true);
  await save.idle();
  expect(storage.row?.data).not.toContain("Check locked");
  const b = await open(storage);
  expect(b.read().session?.pending).toBeNull();
  expect(b.read().encounter.combat.pendingHeldAction).toEqual(pendingHeldAction);
  expect(b.read().dispatchCombat(b.read().revision, declaration).accepted).toBe(true);
  expect(b.read().dispatchCombat(b.read().revision, { type: "resolve", checkId: b.read().session!.pending!.id,
    actor: { initialRoll: 7 } }).accepted).toBe(true);
  await b.save.idle();
  const c = await open(storage);
  expect(c.read().encounter.combat.pendingHeldAction).toBeNull();
  expect(c.read().encounter.combatants[0].luck.remaining).toBe(3);
  expect(c.read().session?.reports).toHaveLength(1);
});

it("times out a blocked read and ignores the late response after in-memory edits", async () => {
  const a = await open();
  a.load("Saved");
  await a.save.idle();
  let finish!: (row: RecoveryRow) => void;
  vi.spyOn(a.storage, "read").mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  vi.useFakeTimers();
  try {
    const startup = open(a.storage);
    await vi.advanceTimersByTimeAsync(5001);
    const b = await startup;
    expect(b.save.status.getState().phase).toBe("read-error");
    b.load("In memory");
    finish(a.storage.row!);
    await b.save.idle();
    expect(b.read().encounter.name).toBe("In memory");
    expect(a.storage.writes).toEqual([1]);
  } finally {
    vi.useRealTimers();
  }
});
