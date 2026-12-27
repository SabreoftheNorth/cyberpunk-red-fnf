
import { describe, expect, it } from "vitest";

import type {
  EncounterTransaction,
  EncounterCheckpoint,
  CombatEvent,
} from "../../../src/domain/models";

import {
  createEncounterSnapshot,
} from "../../../src/domain/factories";

import {
  createWarehouseFixture,
} from "../../../src/domain/fixtures";

import {
  validateHistory,
} from "../../../src/domain/validation";

function setup() {
  const {
    encounter,
    initialSnapshot,
    history,
  } = createWarehouseFixture();

  const snapshots = [initialSnapshot];

  return {
    encounter,
    initialSnapshot,
    history,
    snapshots,

    validate: () =>
      validateHistory(history, snapshots),
  };
}

function setupTransaction() {
  const fixture = setup();

  const {
    encounter,
    initialSnapshot,
    history,
    snapshots,
  } = fixture;

  const nextState = structuredClone(encounter);

  nextState.name = "Warehouse - Updated";

  const nextSnapshot = createEncounterSnapshot(
    nextState,
    1,
  );

  const transaction: EncounterTransaction = {
    id: "test-transaction-1",

    encounterId: encounter.id,

    kind: "manual-adjustment",

    description: "Update encounter name",

    beforeSnapshotId: initialSnapshot.id,

    afterSnapshotId: nextSnapshot.id,

    events: [],

    createdAt: "2045-01-01T00:00:00.000Z",
  };

  snapshots.push(nextSnapshot);

  history.transactions.push(transaction);

  history.cursor = 1;

  history.currentSnapshotId = nextSnapshot.id;

  return {
    ...fixture,
    transaction,
    nextSnapshot,
  };
}

function setupEvent() {
  const fixture = setupTransaction();

  const event: CombatEvent = {
    id: "test-event-1",

    transactionId: fixture.transaction.id,

    sequence: 1,

    context: {
      encounterId: fixture.encounter.id,

      roundNumber: 0,

      turnId: null,

      activeCombatantId: null,

      elapsedSeconds: 0,
    },

    origin: "system",

    type: "system.note",

    payload: {
      message: "Test history event",
    },

    createdAt: "2045-01-01T00:00:00.000Z",

    ruleReferences: [],
  };

  fixture.transaction.events.push(event);

  return {
    ...fixture,
    event,
  };
}

function setupCheckpoint() {
  const fixture = setupTransaction();

  const checkpoint: EncounterCheckpoint = {
    id: "test-checkpoint-1",

    encounterId: fixture.encounter.id,

    snapshotId: fixture.nextSnapshot.id,

    transactionId: fixture.transaction.id,

    name: "Test checkpoint",

    kind: "manual",

    createdAt: "2045-01-01T00:00:00.000Z",
  };

  fixture.history.checkpoints.push(checkpoint);

  return {
    ...fixture,
    checkpoint,
  };
}

describe("History validation - snapshots", () => {
  it("accepts initial Warehouse history", () => {
    const { validate } = setup();

    expect(validate()).toEqual({
      valid: true,
      issues: [],
      errorCount: 0,
      warningCount: 0,
    });
  });

  it("rejects empty snapshot IDs", () => {
    const { initialSnapshot, validate } = setup();

    initialSnapshot.id = "";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_EMPTY_SNAPSHOT_ID",
      }),
    );
  });

  it("rejects duplicate snapshot IDs", () => {
    const {
      snapshots,
      initialSnapshot,
      validate,
    } = setup();

    snapshots.push(
      structuredClone(initialSnapshot),
    );

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_DUPLICATE_SNAPSHOT",
      }),
    );
  });

  it("rejects snapshots from another encounter", () => {
    const { initialSnapshot, validate } = setup();

    initialSnapshot.encounterId = "other-encounter";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_SNAPSHOT_OWNER_MISMATCH",
      }),
    );
  });

  it("rejects mismatched snapshot state ownership", () => {
    const { initialSnapshot, validate } = setup();

    initialSnapshot.state.id = "other-encounter";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_SNAPSHOT_OWNER_MISMATCH",
      }),
    );
  });

  it("rejects negative snapshot revisions", () => {
    const { initialSnapshot, validate } = setup();

    initialSnapshot.revision = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_INVALID_REVISION",
      }),
    );
  });

  it("rejects mismatched schema versions", () => {
    const { initialSnapshot, validate } = setup();

    initialSnapshot.schemaVersion += 1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_SCHEMA_VERSION_MISMATCH",
      }),
    );
  });

  it("rejects missing initial snapshots", () => {
    const { history, validate } = setup();

    history.initialSnapshotId = "missing-snapshot";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_UNKNOWN_SNAPSHOT",
      }),
    );
  });
});

describe("History validation - transactions", () => {
  it("accepts a valid transaction chain", () => {
    const { validate } = setupTransaction();

    expect(validate().valid).toBe(true);
  });

  it("rejects duplicate transaction IDs", () => {
    const {
      history,
      transaction,
      validate,
    } = setupTransaction();

    history.transactions.push(
      structuredClone(transaction),
    );

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_DUPLICATE_TRANSACTION",
      }),
    );
  });

  it("rejects transactions from another encounter", () => {
    const {
      transaction,
      validate,
    } = setupTransaction();

    transaction.encounterId = "other-encounter";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_TRANSACTION_OWNER_MISMATCH",
      }),
    );
  });

  it("rejects missing transaction snapshots", () => {
    const {
      transaction,
      validate,
    } = setupTransaction();

    transaction.afterSnapshotId = "missing-snapshot";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_UNKNOWN_SNAPSHOT",
      }),
    );
  });

  it("rejects broken transaction chains", () => {
    const {
      transaction,
      nextSnapshot,
      validate,
    } = setupTransaction();

    transaction.beforeSnapshotId = nextSnapshot.id;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_BROKEN_TRANSACTION_CHAIN",
      }),
    );
  });

  it("rejects non-increasing revisions", () => {
    const {
      nextSnapshot,
      validate,
    } = setupTransaction();

    nextSnapshot.revision = 0;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_INVALID_REVISION_ORDER",
      }),
    );
  });
});

describe("History validation - events", () => {
  it("accepts a correctly owned combat event", () => {
    const { validate } = setupEvent();

    expect(validate().valid).toBe(true);
  });

  it("rejects duplicate combat event IDs", () => {
    const {
      transaction,
      event,
      validate,
    } = setupEvent();

    transaction.events.push(
      structuredClone(event),
    );

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_DUPLICATE_EVENT",
      }),
    );
  });

  it("rejects incorrect event transaction ownership", () => {
    const { event, validate } = setupEvent();

    event.transactionId = "other-transaction";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_EVENT_TRANSACTION_MISMATCH",
      }),
    );
  });

  it("rejects incorrect event encounter ownership", () => {
    const { event, validate } = setupEvent();

    event.context.encounterId = "other-encounter";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_EVENT_OWNER_MISMATCH",
      }),
    );
  });
});

describe("History validation - checkpoints", () => {
  it("accepts a valid checkpoint", () => {
    const { validate } = setupCheckpoint();

    expect(validate().valid).toBe(true);
  });

  it("rejects duplicate checkpoint IDs", () => {
    const {
      history,
      checkpoint,
      validate,
    } = setupCheckpoint();

    history.checkpoints.push(
      structuredClone(checkpoint),
    );

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_DUPLICATE_CHECKPOINT",
      }),
    );
  });

  it("rejects checkpoints from another encounter", () => {
    const {
      checkpoint,
      validate,
    } = setupCheckpoint();

    checkpoint.encounterId = "other-encounter";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_CHECKPOINT_OWNER_MISMATCH",
      }),
    );
  });

  it("rejects missing checkpoint snapshots", () => {
    const {
      checkpoint,
      validate,
    } = setupCheckpoint();

    checkpoint.snapshotId = "missing-snapshot";

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_UNKNOWN_SNAPSHOT",
      }),
    );
  });

  it("warns about archived checkpoint transactions", () => {
    const {
      checkpoint,
      validate,
    } = setupCheckpoint();

    checkpoint.transactionId = "archived-transaction";

    const result = validate();

    expect(result.valid).toBe(true);

    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_CHECKPOINT_ARCHIVED_TRANSACTION",

        severity: "warning",
      }),
    );
  });
});

describe("History validation - undo and redo cursor", () => {
  it("accepts history after undo", () => {
    const {
      history,
      initialSnapshot,
      validate,
    } = setupTransaction();

    history.cursor = 0;

    history.currentSnapshotId = initialSnapshot.id;

    expect(validate().valid).toBe(true);
  });

  it("accepts history after redo", () => {
    const {
      history,
      nextSnapshot,
      validate,
    } = setupTransaction();

    history.cursor = 1;

    history.currentSnapshotId = nextSnapshot.id;

    expect(validate().valid).toBe(true);
  });

  it("rejects negative cursors", () => {
    const { history, validate } = setup();

    history.cursor = -1;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_INVALID_CURSOR",
      }),
    );
  });

  it("rejects cursors beyond the transaction range", () => {
    const {
      history,
      validate,
    } = setupTransaction();

    history.cursor = 2;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_INVALID_CURSOR",
      }),
    );
  });

  it("rejects fractional cursors", () => {
    const {
      history,
      validate,
    } = setupTransaction();

    history.cursor = 0.5;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_INVALID_CURSOR",
      }),
    );
  });

  it("rejects current snapshots inconsistent with cursor", () => {
    const {
      history,
      initialSnapshot,
      validate,
    } = setupTransaction();

    history.currentSnapshotId = initialSnapshot.id;

    expect(validate().issues).toContainEqual(
      expect.objectContaining({
        code: "HISTORY_CURSOR_SNAPSHOT_MISMATCH",
      }),
    );
  });
});

describe("History validation - immutability", () => {
  it("does not mutate history or snapshots", () => {
    const {
      history,
      snapshots,
      validate,
    } = setupCheckpoint();

    const beforeHistory = structuredClone(history);

    const beforeSnapshots = structuredClone(snapshots);

    validate();

    expect(history).toEqual(beforeHistory);

    expect(snapshots).toEqual(beforeSnapshots);
  });
});
