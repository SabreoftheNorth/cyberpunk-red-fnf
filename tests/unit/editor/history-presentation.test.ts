
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  Encounter,
} from "../../../src/domain/models";

import {
  createCombatStateFixture,
} from "../../../src/domain/fixtures";

import {
  createEditorHistory,
  recordEditorChange,
  beginEditorTransaction,
  undoEditorHistory,
} from "../../../src/features/editor/editor-history";

import {
  getHistoryShortcut,
  getEditorHistoryPresentation,
  resolveHistorySelection,
} from "../../../src/features/editor/history-presentation";

import type {
  HistoryShortcutInput,
} from "../../../src/features/editor/history-presentation";

function shortcut(
  overrides: Partial<HistoryShortcutInput> = {},
): HistoryShortcutInput {
  return {
    key: "z",
    ctrlKey: true,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...overrides,
  };
}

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

describe("History keyboard shortcuts", () => {
  it("recognizes Ctrl+Z", () => {
    expect(
      getHistoryShortcut(shortcut()),
    ).toBe("undo");
  });

  it("recognizes uppercase Z", () => {
    expect(
      getHistoryShortcut(
        shortcut({ key: "Z" }),
      ),
    ).toBe("undo");
  });

  it("recognizes Ctrl+Shift+Z", () => {
    expect(
      getHistoryShortcut(
        shortcut({ shiftKey: true }),
      ),
    ).toBe("redo");
  });

  it("recognizes Ctrl+Y", () => {
    expect(
      getHistoryShortcut(
        shortcut({ key: "y" }),
      ),
    ).toBe("redo");
  });

  it("recognizes uppercase Y", () => {
    expect(
      getHistoryShortcut(
        shortcut({ key: "Y" }),
      ),
    ).toBe("redo");
  });

  it("recognizes Meta+Z", () => {
    expect(
      getHistoryShortcut(
        shortcut({
          ctrlKey: false,
          metaKey: true,
        }),
      ),
    ).toBe("undo");
  });

  it("recognizes Meta+Shift+Z", () => {
    expect(
      getHistoryShortcut(
        shortcut({
          ctrlKey: false,
          metaKey: true,
          shiftKey: true,
        }),
      ),
    ).toBe("redo");
  });

  it("ignores Z without a modifier", () => {
    expect(
      getHistoryShortcut(
        shortcut({ ctrlKey: false }),
      ),
    ).toBeNull();
  });

  it("ignores Y without a modifier", () => {
    expect(
      getHistoryShortcut(
        shortcut({
          key: "y",
          ctrlKey: false,
        }),
      ),
    ).toBeNull();
  });

  it("ignores unrelated shortcuts", () => {
    expect(
      getHistoryShortcut(
        shortcut({ key: "s" }),
      ),
    ).toBeNull();
  });

  it("ignores Ctrl+Alt+Z", () => {
    expect(
      getHistoryShortcut(
        shortcut({ altKey: true }),
      ),
    ).toBeNull();
  });

  it("ignores Ctrl+Shift+Y", () => {
    expect(
      getHistoryShortcut(
        shortcut({
          key: "y",
          shiftKey: true,
        }),
      ),
    ).toBeNull();
  });

  it("ignores already handled events", () => {
    expect(
      getHistoryShortcut(
        shortcut({
          defaultPrevented: true,
        }),
      ),
    ).toBeNull();
  });

  it("ignores text composition events", () => {
    expect(
      getHistoryShortcut(
        shortcut({
          isComposing: true,
        }),
      ),
    ).toBeNull();
  });
});

describe("Editor history presentation", () => {
  it("presents empty history", () => {
    expect(
      getEditorHistoryPresentation(
        createEditorHistory(),
      ),
    ).toEqual({
      canUndo: false,
      canRedo: false,
      undoLabel: null,
      redoLabel: null,
      pastCount: 0,
      futureCount: 0,
      limit: 50,
      transactionActive: false,
    });
  });

  it("presents an available undo operation", () => {
    const a = createEncounter();
    const b = edit(a, "B");

    const history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "Paint terrain",
    );

    const presentation =
      getEditorHistoryPresentation(history);

    expect(presentation.canUndo).toBe(true);
    expect(presentation.canRedo).toBe(false);
    expect(presentation.undoLabel)
      .toBe("Paint terrain");
    expect(presentation.pastCount).toBe(1);
  });

  it("presents an available redo operation", () => {
    const a = createEncounter();
    const b = edit(a, "B");

    const history = recordEditorChange(
      createEditorHistory(),
      a,
      b,
      "Place objects",
    );

    const undone =
      undoEditorHistory(history, b);

    const presentation =
      getEditorHistoryPresentation(
        undone.history,
      );

    expect(presentation.canUndo).toBe(false);
    expect(presentation.canRedo).toBe(true);
    expect(presentation.redoLabel)
      .toBe("Place objects");
    expect(presentation.futureCount).toBe(1);
  });

  it("uses the latest undo label", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");

    let history = createEditorHistory();

    history = recordEditorChange(
      history,
      a,
      b,
      "First",
    );

    history = recordEditorChange(
      history,
      b,
      c,
      "Second",
    );

    expect(
      getEditorHistoryPresentation(history)
        .undoLabel,
    ).toBe("Second");
  });

  it("uses the next redo label", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");

    let history = createEditorHistory();

    history = recordEditorChange(
      history,
      a,
      b,
      "First",
    );

    history = recordEditorChange(
      history,
      b,
      c,
      "Second",
    );

    const firstUndo =
      undoEditorHistory(history, c);

    const secondUndo =
      undoEditorHistory(
        firstUndo.history,
        firstUndo.encounter,
      );

    expect(
      getEditorHistoryPresentation(
        secondUndo.history,
      ).redoLabel,
    ).toBe("First");
  });

  it("disables controls during a transaction", () => {
    const a = createEncounter();
    const b = edit(a, "B");
    const c = edit(b, "C");

    let history = createEditorHistory();

    history = recordEditorChange(
      history,
      a,
      b,
      "First",
    );

    history = recordEditorChange(
      history,
      b,
      c,
      "Second",
    );

    const undone =
      undoEditorHistory(history, c);

    history = beginEditorTransaction(
      undone.history,
      undone.encounter,
      "Stroke",
    );

    const presentation =
      getEditorHistoryPresentation(history);

    expect(presentation.canUndo).toBe(false);
    expect(presentation.canRedo).toBe(false);
    expect(presentation.transactionActive)
      .toBe(true);
  });

  it("presents the configured history limit", () => {
    expect(
      getEditorHistoryPresentation(
        createEditorHistory(25),
      ).limit,
    ).toBe(25);
  });
});

describe("History selection synchronization", () => {
  it("preserves a valid selection", () => {
    expect(
      resolveHistorySelection(
        "combatant-a",
        ["combatant-a", "combatant-b"],
      ),
    ).toBe("combatant-a");
  });

  it("clears a missing combatant selection", () => {
    expect(
      resolveHistorySelection(
        "combatant-a",
        ["combatant-b"],
      ),
    ).toBeNull();
  });

  it("preserves an empty selection", () => {
    expect(
      resolveHistorySelection(
        null,
        ["combatant-a"],
      ),
    ).toBeNull();
  });

  it("clears selection when no combatants remain", () => {
    expect(
      resolveHistorySelection(
        "combatant-a",
        [],
      ),
    ).toBeNull();
  });

  it("does not automatically select another combatant", () => {
    expect(
      resolveHistorySelection(
        "missing",
        ["combatant-a", "combatant-b"],
      ),
    ).toBeNull();
  });
});
