
import type {
  EncounterHistoryState,
  EncounterSnapshot,
} from "../models";

import { ValidationCollector } from "./collector";

import type {
  ValidationOptions,
  ValidationResult,
} from "./types";

export function validateHistory(
  history: EncounterHistoryState,
  snapshots: readonly EncounterSnapshot[],
  options: ValidationOptions = {},
): ValidationResult {
  const collector =
    new ValidationCollector(options);

  const snapshotIndex =
    new Map<string, EncounterSnapshot>();

  // SNAPSHOT INTEGRITY

  snapshots.forEach((snapshot, index) => {
    const path = `snapshots[${index}]`;

    if (snapshot.id.trim().length === 0) {
      collector.error(
        "HISTORY_EMPTY_SNAPSHOT_ID",
        `${path}.id`,
        "Snapshot ID cannot be empty.",
      );
    }

    if (snapshotIndex.has(snapshot.id)) {
      collector.error(
        "HISTORY_DUPLICATE_SNAPSHOT",
        `${path}.id`,
        "Snapshot ID is duplicated.",
      );
    }

    snapshotIndex.set(snapshot.id, snapshot);

    if (
      snapshot.encounterId !== history.encounterId ||
      snapshot.state.id !== history.encounterId
    ) {
      collector.error(
        "HISTORY_SNAPSHOT_OWNER_MISMATCH",
        path,
        "Snapshot belongs to another encounter.",
      );
    }

    if (
      !Number.isSafeInteger(snapshot.revision) ||
      snapshot.revision < 0
    ) {
      collector.error(
        "HISTORY_INVALID_REVISION",
        `${path}.revision`,
        "Snapshot revision must be a nonnegative integer.",
      );
    }

    if (
      snapshot.schemaVersion !==
      snapshot.state.schemaVersion
    ) {
      collector.error(
        "HISTORY_SCHEMA_VERSION_MISMATCH",
        `${path}.schemaVersion`,
        "Snapshot and encounter schema versions differ.",
      );
    }
  });

  function checkSnapshot(
    id: string,
    path: string,
  ): void {
    if (!snapshotIndex.has(id)) {
      collector.error(
        "HISTORY_UNKNOWN_SNAPSHOT",
        path,
        `Snapshot ${id} does not exist.`,
      );
    }
  }

  checkSnapshot(
    history.initialSnapshotId,
    "history.initialSnapshotId",
  );

  checkSnapshot(
    history.currentSnapshotId,
    "history.currentSnapshotId",
  );

  // TRANSACTION CHAIN

  const transactionIds = new Set<string>();
  const eventIds = new Set<string>();

  let previousSnapshotId =
    history.initialSnapshotId;

  history.transactions.forEach(
    (transaction, index) => {
      const path =
        `history.transactions[${index}]`;

      if (transactionIds.has(transaction.id)) {
        collector.error(
          "HISTORY_DUPLICATE_TRANSACTION",
          `${path}.id`,
          "Transaction ID is duplicated.",
        );
      }

      transactionIds.add(transaction.id);

      if (
        transaction.encounterId !==
        history.encounterId
      ) {
        collector.error(
          "HISTORY_TRANSACTION_OWNER_MISMATCH",
          `${path}.encounterId`,
          "Transaction belongs to another encounter.",
        );
      }

      checkSnapshot(
        transaction.beforeSnapshotId,
        `${path}.beforeSnapshotId`,
      );

      checkSnapshot(
        transaction.afterSnapshotId,
        `${path}.afterSnapshotId`,
      );

      if (
        transaction.beforeSnapshotId !==
        previousSnapshotId
      ) {
        collector.error(
          "HISTORY_BROKEN_TRANSACTION_CHAIN",
          `${path}.beforeSnapshotId`,
          "Transaction does not continue the snapshot chain.",
        );
      }

      const before = snapshotIndex.get(
        transaction.beforeSnapshotId,
      );

      const after = snapshotIndex.get(
        transaction.afterSnapshotId,
      );

      if (
        before &&
        after &&
        after.revision <= before.revision
      ) {
        collector.error(
          "HISTORY_INVALID_REVISION_ORDER",
          path,
          "Transaction must advance the snapshot revision.",
        );
      }

      previousSnapshotId =
        transaction.afterSnapshotId;

      // EVENT OWNERSHIP

      transaction.events.forEach(
        (event, eventIndex) => {
          const eventPath =
            `${path}.events[${eventIndex}]`;

          if (eventIds.has(event.id)) {
            collector.error(
              "HISTORY_DUPLICATE_EVENT",
              `${eventPath}.id`,
              "Combat event ID is duplicated.",
            );
          }

          eventIds.add(event.id);

          if (
            event.transactionId !== transaction.id
          ) {
            collector.error(
              "HISTORY_EVENT_TRANSACTION_MISMATCH",
              `${eventPath}.transactionId`,
              "Event belongs to another transaction.",
            );
          }

          if (
            event.context.encounterId !==
            history.encounterId
          ) {
            collector.error(
              "HISTORY_EVENT_OWNER_MISMATCH",
              `${eventPath}.context.encounterId`,
              "Event belongs to another encounter.",
            );
          }
        },
      );
    },
  );

  // CHECKPOINT REFERENCES

  const checkpointIds = new Set<string>();

  history.checkpoints.forEach(
    (checkpoint, index) => {
      const path =
        `history.checkpoints[${index}]`;

      if (checkpointIds.has(checkpoint.id)) {
        collector.error(
          "HISTORY_DUPLICATE_CHECKPOINT",
          `${path}.id`,
          "Checkpoint ID is duplicated.",
        );
      }

      checkpointIds.add(checkpoint.id);

      if (
        checkpoint.encounterId !==
        history.encounterId
      ) {
        collector.error(
          "HISTORY_CHECKPOINT_OWNER_MISMATCH",
          `${path}.encounterId`,
          "Checkpoint belongs to another encounter.",
        );
      }

      checkSnapshot(
        checkpoint.snapshotId,
        `${path}.snapshotId`,
      );

      if (
        checkpoint.transactionId !== null &&
        !transactionIds.has(checkpoint.transactionId)
      ) {
        collector.warning(
          "HISTORY_CHECKPOINT_ARCHIVED_TRANSACTION",
          `${path}.transactionId`,
          "Checkpoint references a transaction outside the current history.",
        );
      }
    },
  );


  // UNDO / REDO CURSOR

  if (
    !Number.isSafeInteger(history.cursor) ||
    history.cursor < 0 ||
    history.cursor > history.transactions.length
  ) {
    collector.error(
      "HISTORY_INVALID_CURSOR",
      "history.cursor",
      "History cursor is outside the transaction range.",
    );
  } else {
    const expectedSnapshotId =
      history.cursor === 0
        ? history.initialSnapshotId
        : history.transactions[history.cursor - 1]!
            .afterSnapshotId;

    if (
      history.currentSnapshotId !==
      expectedSnapshotId
    ) {
      collector.error(
        "HISTORY_CURSOR_SNAPSHOT_MISMATCH",
        "history.currentSnapshotId",
        "Current snapshot does not match the history cursor.",
      );
    }
  }

  return collector.result();
}
