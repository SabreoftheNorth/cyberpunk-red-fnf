import { describe, expect, it } from "vitest";

import type { Encounter } from "../../../src/domain/models";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  createEditorHistory,
  clearEditorHistory,
  canUndoEditorHistory,
  canRedoEditorHistory,
  recordEditorChange,
  beginEditorTransaction,
  commitEditorTransaction,
  cancelEditorTransaction,
  undoEditorHistory,
  redoEditorHistory,
} from "../../../src/features/editor/editor-history";

function createEncounter(): Encounter {
  return createCombatStateFixture().encounter;
}

function edit(
  encounter: Encounter,
  name: string,
): Encounter {
  return {
    ...encounter,
    battlefield: {
      ...encounter.battlefield,
      name,
    },
  };
}

describe("Editor history initialization", () => {
  it("starts with empty history", () => {
    const history = createEditorHistory();

    expect(history.past).toEqual([]);
    expect(history.future).toEqual([]);
    expect(history.transaction).toBeNull();
    expect(history.limit).toBe(50);
  });

  it("accepts a custom history limit", () => {
    expect(createEditorHistory(10).limit).toBe(10);
  });

  it.each([0, -1, 1.5, NaN, Infinity])(
    "rejects invalid limit %s",
    (limit) => {
      expect(() => createEditorHistory(limit))
        .toThrow(RangeError);
    },
  );

  it("cannot undo or redo empty history", () => {
    const history = createEditorHistory();

    expect(canUndoEditorHistory(history)).toBe(false);
    expect(canRedoEditorHistory(history)).toBe(false);
  });
});

describe("Recording editor changes", () => {
  it("records a change with its label", () => {
    const before = createEncounter();
    const after = edit(before, "Edited");

    const history = recordEditorChange(
      createEditorHistory(),
      before,
      after,
      "Paint terrain",
    );

    expect(history.past).toHaveLength(1);
    expect(history.past[0]).toEqual({
      label: "Paint terrain",
      before,
      after,
    });

    expect(canUndoEditorHistory(history)).toBe(true);
  });

  it("does not record an unchanged encounter", () => {
    const encounter = createEncounter();
    const history = createEditorHistory();

    expect(
      recordEditorChange(
        history,
        encounter,
        encounter,
        "No change",
      ),
    ).toBe(history);
  });

  it("does not mutate the original history", () => {
    const before = createEncounter();
    const history = createEditorHistory();

    recordEditorChange(
      history,
      before,
      edit(before, "Edited"),
      "Edit",
    );

    expect(history.past).toEqual([]);
  });

  it("rejects changes between different encounters", () => {
    const before = createEncounter();

    const after = {
      ...before,
      id: `${before.id}-different`,
    };

    expect(() =>
      recordEditorChange(
        createEditorHistory(),
        before,
        after,
        "Invalid",
      ),
    ).toThrow();
  });

  it("discards the oldest entries at the limit", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");
    const d = edit(c, "D");

    let history = createEditorHistory(2);

    history = recordEditorChange(history, a, b, "B");
    history = recordEditorChange(history, b, c, "C");
    history = recordEditorChange(history, c, d, "D");

    expect(history.past.map((entry) => entry.label))
      .toEqual(["C", "D"]);
  });
});

describe("Undo and redo", () => {
  it("restores the previous encounter", () => {
    const before = createEncounter();
    const after = edit(before, "Edited");

    const history = recordEditorChange(
      createEditorHistory(),
      before,
      after,
      "Edit",
    );

    const result = undoEditorHistory(history, after);

    expect(result.encounter).toBe(before);
    expect(result.history.past).toHaveLength(0);
    expect(result.history.future).toHaveLength(1);
    expect(canRedoEditorHistory(result.history)).toBe(true);
  });

  it("restores the edited encounter on redo", () => {
    const before = createEncounter();
    const after = edit(before, "Edited");

    const history = recordEditorChange(
      createEditorHistory(),
      before,
      after,
      "Edit",
    );

    const undone = undoEditorHistory(history, after);

    const redone = redoEditorHistory(
      undone.history,
      undone.encounter,
    );

    expect(redone.encounter).toBe(after);
    expect(redone.history.past).toHaveLength(1);
    expect(redone.history.future).toHaveLength(0);
  });

  it("supports multiple undo and redo operations", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");

    let history = createEditorHistory();

    history = recordEditorChange(history, a, b, "B");
    history = recordEditorChange(history, b, c, "C");

    let result = undoEditorHistory(history, c);

    expect(result.encounter).toBe(b);

    result = undoEditorHistory(
      result.history,
      result.encounter,
    );

    expect(result.encounter).toBe(a);

    result = redoEditorHistory(
      result.history,
      result.encounter,
    );

    expect(result.encounter).toBe(b);

    result = redoEditorHistory(
      result.history,
      result.encounter,
    );

    expect(result.encounter).toBe(c);
  });

  it("does nothing when undo history is empty", () => {
    const encounter = createEncounter();
    const history = createEditorHistory();

    expect(undoEditorHistory(history, encounter))
      .toEqual({ history, encounter });
  });

  it("does nothing when redo history is empty", () => {
    const encounter = createEncounter();
    const history = createEditorHistory();

    expect(redoEditorHistory(history, encounter))
      .toEqual({ history, encounter });
  });

  it("clears redo history after a new edit", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(a, "C");

    const history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "B",
    );

    const undone = undoEditorHistory(history, b);

    const branched = recordEditorChange(
      undone.history,
      undone.encounter,
      c,
      "C",
    );

    expect(branched.future).toEqual([]);
    expect(branched.past[0].after).toBe(c);
  });

  it("preserves redo history after a no-op", () => {
    const a = createEncounter();
    const b = edit(a, "B");

    const history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "B",
    );

    const undone = undoEditorHistory(history, b);

    const unchanged = recordEditorChange(
      undone.history,
      a,
      a,
      "No change",
    );

    expect(canRedoEditorHistory(unchanged)).toBe(true);
  });

  it("rejects undo against an unrelated snapshot", () => {
    const a = createEncounter();
    const b = edit(a, "B");

    const history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "B",
    );

    expect(() =>
      undoEditorHistory(history, edit(b, "External")),
    ).toThrow();
  });

  it("rejects redo against an unrelated snapshot", () => {
    const a = createEncounter();
    const b = edit(a, "B");

    const history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "B",
    );

    const undone = undoEditorHistory(history, b);

    expect(() =>
      redoEditorHistory(
        undone.history,
        edit(a, "External"),
      ),
    ).toThrow();
  });
});

describe("Grouped editor transactions", () => {
  it("opens a transaction", () => {
    const encounter = createEncounter();

    const history = beginEditorTransaction(
      createEditorHistory(),
      encounter,
      "Paint stroke",
    );

    expect(history.transaction).toEqual({
      before: encounter,
      label: "Paint stroke",
    });
  });

  it("rejects nested transactions", () => {
    const encounter = createEncounter();

    const history = beginEditorTransaction(
      createEditorHistory(),
      encounter,
      "First",
    );

    expect(() =>
      beginEditorTransaction(
        history,
        encounter,
        "Second",
      ),
    ).toThrow();
  });

  it("groups multiple changes into one entry", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");

    let history = beginEditorTransaction(
      createEditorHistory(),
      a,
      "Paint stroke",
    );

    history = recordEditorChange(history, a, b, "Paint");
    history = recordEditorChange(history, b, c, "Paint");

    expect(history.past).toHaveLength(0);

    history = commitEditorTransaction(history, c);

    expect(history.past).toHaveLength(1);
    expect(history.past[0].before).toBe(a);
    expect(history.past[0].after).toBe(c);
    expect(history.past[0].label).toBe("Paint stroke");
    expect(history.transaction).toBeNull();

    expect(
      undoEditorHistory(history, c).encounter,
    ).toBe(a);
  });

  it("does not record an empty transaction", () => {
    const encounter = createEncounter();

    let history = beginEditorTransaction(
      createEditorHistory(),
      encounter,
      "Empty",
    );

    history = commitEditorTransaction(
      history,
      encounter,
    );

    expect(history.past).toEqual([]);
    expect(history.transaction).toBeNull();
  });

  it("disables undo and redo during a transaction", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");

    let history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "B",
    );

    history = recordEditorChange(history, b, c, "C");

    const undone = undoEditorHistory(history, c);

    history = beginEditorTransaction(
      undone.history,
      undone.encounter,
      "Stroke",
    );

    expect(canUndoEditorHistory(history)).toBe(false);
    expect(canRedoEditorHistory(history)).toBe(false);

    expect(
      undoEditorHistory(history, b).encounter,
    ).toBe(b);

    expect(
      redoEditorHistory(history, b).encounter,
    ).toBe(b);
  });

  it("restores the original state on cancellation", () => {
    const before = createEncounter();
    const after = edit(before, "Edited");

    const history = beginEditorTransaction(
      createEditorHistory(),
      before,
      "Stroke",
    );

    const cancelled = cancelEditorTransaction(
      history,
      after,
    );

    expect(cancelled.encounter).toBe(before);
    expect(cancelled.history.transaction).toBeNull();
    expect(cancelled.history.past).toEqual([]);
  });

  it("preserves redo history on cancellation", () => {
    const a = createEncounter();
    const b = edit(a, "B");

    const history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "B",
    );

    const undone = undoEditorHistory(history, b);

    const transaction = beginEditorTransaction(
      undone.history,
      a,
      "Stroke",
    );

    const cancelled = cancelEditorTransaction(
      transaction,
      edit(a, "Temporary"),
    );

    expect(cancelled.encounter).toBe(a);
    expect(canRedoEditorHistory(cancelled.history))
      .toBe(true);
  });

  it("ignores commit without an active transaction", () => {
    const history = createEditorHistory();

    expect(
      commitEditorTransaction(history, createEncounter()),
    ).toBe(history);
  });

  it("ignores cancellation without a transaction", () => {
    const history = createEditorHistory();
    const encounter = createEncounter();

    expect(
      cancelEditorTransaction(history, encounter),
    ).toEqual({ history, encounter });
  });
});

describe("Clearing editor history", () => {
  it("clears history and active transactions", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");

    let history = recordEditorChange(
      createEditorHistory(10),
      a,
      b,
      "B",
    );

    history = recordEditorChange(history, b, c, "C");

    const undone = undoEditorHistory(history, c);

    history = beginEditorTransaction(
      undone.history,
      b,
      "Stroke",
    );

    expect(clearEditorHistory(history)).toEqual({
      past: [],
      future: [],
      transaction: null,
      limit: 10,
    });
  });
});
