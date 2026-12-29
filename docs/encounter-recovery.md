# Phase 2 Batch D · Live log and local recovery

## What reload restores

The workspace keeps one rolling save per browser profile and site origin. Open the same protocol, host and port. Check the header for **Saved** and a revision before closing the tab. On startup **Restored** identifies the revision loaded. Select this control for details and the time of the last good save. Preparing a battlefield restores Edit Mode. Once the owner locks initiative, the recovered workspace uses Combat Mode through completion or abandonment.

Creating or importing a battlefield replaces the rolling save on the next successful write. The development Warehouse preview never replaces it. Editor undo, active form drafts, movement previews, viewport selection, camera, log filters and open dialogs are local UI state. Reopening a triggered interruption may require **Resolve Held Action**, or **Resume** first if paused. Ordinary play remains blocked until the decision is made.

A pre-roll declaration locks play in the current tab. Its pending revision is excluded from autosave. A reload returns to the preceding saved state, including any previously triggered hold or paid task installment. After resolution the committed report includes the original check inputs, both sides when applicable, the authorization, final rolls and balances. Cancellation preserves the transaction notes without a report. The command history continues to support retries and consumed complementary bonuses.

## Boundaries and data flow

1. `src/main.tsx` starts the coordinator once before mounting the workspace. A read failure or a blocked read after five seconds still opens the workspace. A late response cannot replace play.
2. `src/stores/recovery-store.ts` connects the existing encounter store to `src/services/persistence/autosave.ts`. The subscriber skips open editor transactions, unrolled checks, previews and duplicate or older revisions. The end of a brush stroke can publish its final revision without incrementing it again. Mode changes follow the established editor policy for visible edits.
3. `captureRecovery` selects encounter, revision, ordered transactions and resolved reports. The encounter includes combatants, equipment, battlefield, clock, initiative, Action and both movement pools, held declarations, interruption, tasks and conclusion. No store methods, editor undo, UI store, generated log text or historical map copies enter the wire format.
4. The coordinator serializes writes in publication order. It validates the JSON representation before writing. `database.ts` uses the existing Dexie dependency with IndexedDB database `cyberpunk-red-fnf`, database version 1, table `recovery`, key `latest`. The row contains the key, save time, revision, JSON data and a Web Crypto SHA-256 digest for accidental corruption. Local data is unencrypted. This digest is no protection against deliberate rewriting.
5. A single read/write transaction compares the current row with the last successful read or write, checks increasing revision and puts the new row. No deletion precedes the put. Another tab changing the row, even at the same revision, blocks the stale writer. The saved revision advances only after commit.
6. `recovery-schema.ts` defines recovery payload version 1 separately from database, domain encounter and battlefield template versions. `recovery.ts` checks strict schemas, catalog and domain validation, queue and turn consistency, transaction ownership and continuity, event sequence and context, recorded combat balances, positions, holds, tasks, check reports and LUCK. A valid result is published in one store update. No command handler or random source runs during restore.
7. Prior transactions form a read-only prefix in `session.archivedTransactions`. The latest encounter becomes one independent snapshot using the existing last snapshot ID, revision and timestamp. New history begins there and continues event numbering. Use `committedTransactions(session)` for the complete log or the next save. No historical undo snapshots or checkpoint UI are introduced.
8. `sessionLog` projects events in sequence order. It links resolved checks by ID to the recorded breakdown and resolves names against the locked roster. Rule references belong to individual events. Application decisions can have no Core reference. The log distinguishes the acting participant from the interrupted turn owner and records the source of Action payment.

## Failure handling

| Header | Effect and owner options |
|---|---|
| Saving | The last completed write is the recovery point. Wait for Saved before leaving. |
| Draft · memory only | Finish the editor stroke or resolve or cancel the declaration. |
| Recovery unavailable · memory only | The read failed or the row is damaged, invalid or from an unsupported version. Existing data is left alone. Retry storage after the cause is resolved. |
| Save failed · memory only | A write or outgoing validation failed. The prior successful row remains. Retry save on a stable encounter or make a later valid change. |
| Save conflict · memory only | The stored encounter changed, or retry found data after local play began. Review local changes before reloading. Reload discards those changes and uses the saved encounter. |

The store has no automatic merge, migration, deletion of rejected rows, multiple slots, named checkpoints, combat undo, external transfer or guaranteed save on tab close. Clearing site data or losing a profile removes its recovery data. The complete journal grows with play and is validated and written as a unit. Quota limits and write latency depend on browser and encounter size. A template export contains reusable battlefield data only. Existing encounter JSON codecs are unchanged.

See the [owner checks](phase-2-batch-d-acceptance.md) and the focused tests under `tests/integration/persistence/` and `tests/integration/ui/session-log.test.ts`.

## Phase 3 Batch A · Catalog compatibility

Recovery v1 and the encounter export envelope keep their existing fields. Only definition IDs and instance data travel with the encounter. The workspace catalog supplies design, DV, skill, capacity and price references at read time. Both recovery and catalog-aware encounter import use the extended validators for unknown IDs, hand assignments, ammunition compatibility and capacity. Melee weapons cannot carry loaded rounds or magazine overrides. Existing pistol and fixture IDs still resolve. Battlefield template JSON v1 remains roster-free.

No pending attack, new transaction, event, schema migration or recovery replay was introduced. When later batches add runtime commands, extend event validation, journal consistency, log rendering and interrupted-state recovery together.

## Phase 3 Batch B · Equipment consistency

Recovery v1 now accepts a strict `equipment-change` transaction containing one `weapon.handled` event and the optional `droppedAt` field on weapon instances. Earlier Phase 2 and Batch A snapshots require neither. An older build may reject saves containing new variants. No migration or battlefield template change is needed.

The first event per actor captures that actor's original weapons, reserves and loadout. The existing transaction scan checks the archived prefix too, so restoring never resets that baseline. Later events record the explicit operation, position, instance, cost and applicable transfer. Restore validates event order, active actor, interruptions, references, grip, movement continuity and Action availability. It computes expected changes on a separate copy, checks the recorded ammunition deltas and compares final weapons, reserve stacks and loadout with the saved encounter. Optional ground fields are normalized through the strict schema before comparison. The saved encounter remains the sole authoritative state. Recovery spends nothing and rolls no dice.

The extra baseline is stored once per actor who handles a weapon. Validation work grows with journal length. Later batches that change ammunition, equipment or effective BODY through other events must account for those changes in the same history checks.

## Phase 3 Batch C · Unrolled attack declarations

A pending attack lives in `CombatSession.pendingAttack`. Like pending Skill Checks, it prevents autosave capture. The header shows Draft · memory only. Closing the dialog keeps the lock. Reload restores the last successfully saved revision without a pending declaration. Cancelling permits autosave of the paired declaration and cancellation audit entries. Recovery never recreates the pending lock from those entries.

Recovery v1 accepts strict `attack.declaration` events in matching, consecutive lock and cancel transactions. It checks actor, turn, Action availability, interruptions, transaction identity, references, choice and numerical details. A private roster uses the earliest recorded positions, LUCK and equipment then follows committed changes in sequence. This permits validation of past declarations after later movement, weapon changes or Skill Check expenditure. No attack roll is replayed. The battlefield is static during this batch. Future changes to cover, injuries or effective stats must be reflected in historical validation before those commands are enabled.

Existing Phase 2 and Batch A–B saves lacking these events stay readable. Encounter JSON and battlefield template v1 gain no pending declaration fields. Long journals with many cancelled declarations require additional validation work, including spatial tracing.

## Phase 3 Batch D · Paid attacks

Recovery v1 accepts a lock followed immediately by either cancellation or a committed shot. Optional encounter state `combat.rangedPending` distinguishes mandatory damage from suspended consequences. It contains the declaration ID, target and either the damage count or both flags. Incomplete dice form values stay outside the save. The first handling or firing event for each actor carries the original equipment baseline. Older saves need no new fields. Older builds may reject newer events. Encounter JSON and battlefield template v1 retain their existing versions. A standalone encounter file does not include the session journal.

The validator reconstructs an isolated roster using the earliest recorded positions, gear, LUCK, HP and individual SP values. Eligibility is checked at that point so a later documented mortal hit can recover. It follows events in order, checking active actor, interruptions, legal source and budget, rolled faces, critical adjustments, declared LUCK including interleaved Skill Checks, malfunctions, ammunition, penetration and every affected layer. It compares final balances, pending state and Action with the saved encounter. No RNG or command dispatch runs during restore. A paid hit can only lead to its matching damage or remain pending. A suspended encounter can only remain suspended or be abandoned.

The one-slot autosave guarantee applies to successfully persisted revisions. Wait for Saved before closing. Storage failure permits memory-only play and may leave an earlier durable revision. Journal validation scales with history. Current geometry and persistent modifiers are assumed stable across the encounter except for the state changes tracked here.

## Phase 3 Batch E · Changing cover

Recovery v1 adds strict melee strike, melee damage and section damage records. Existing firearm body records retain their wire shape. The optional damage step now distinguishes a melee hit or an exact section on an object. Only the matching damage command can finish a paid hit. The historical validator rewinds a private battlefield copy to the earliest recorded HP of each changed section and advances it alongside the roster. It rechecks each declaration against the obstruction state at that revision and compares the final map with the saved map. Restoring invokes no RNG and applies no effects to the authoritative snapshot. Standalone encounter and battlefield template file versions are unchanged. Older builds can reject newer event variants.

## Phase 3 Batch F · Medical consequences

The former suspension can now continue. Version 1 accepts the old consequence flags and two optional fields for the extra already-mortal injury and committed body-table sum. A duplicate roll remains in the journal with another roll due. Side selection is transient until application. A start-stage turn records a mandatory Death Save. Reloading restores the exact pending step. Unrolled stabilization declarations follow ordinary memory-only Skill Check behavior.

Body damage records allow signed starting HP and retain prior stabilization when ordinary HP loss clears it. Section HP rules are unchanged. The journal validator reverses medical changes on its private roster, including forced releases. It then checks deterministic transitions, dice, check linkage, paths, timing, turn-opening mobility, Action state, injury identities, health and equipment against the saved encounter. A successful restore dispatches no commands and consumes no random values. Existing encounter and battlefield template versions remain unchanged. Older application builds may reject the new medical events.

## Phase 3 Batch G · Interrupted combat

Recovery v1 carries optional reserved weapon IDs on the intent, a separate attack budget on a triggered reservation, and an optional interrupted actor ID on an injury. Old non-attack holds use their prior shape. The validator tracks the held budget alongside the active Action and checks the reservation at its historical position, trigger, attack owner, locked target and weapon, capacity, paid outcomes, movement caps and completion. The final pending budget must match the projection. Cover damage, medical steps and expenditure reuse their original event variants. Existing encounter and battlefield template versions are unchanged.

A saved reservation, pending hit, rolled injury, partial ROF or spent reservation awaiting resume is durable. An unrolled strike lock is memory-only. After loading, use Resolve Held Action, Resolve damage or Resolve consequences according to the saved step. Wait for Saved before reloading. Older builds may reject new records.

## Phase 3 Batch H · Integrated consistency checks

The saved position uses the same section blocking rules as live movement, including destroyed cover and open doors. The recovery projection checks each segment against the route on the battlefield at that point in the journal. It verifies movement costs, remaining balances and the effective MOVE used for Run. Route tie-breaking must remain compatible with recorded paths in future format changes.

Resolved checks are validated in historical order. The shared declaration policy uses the original actor, task, prior attempts, mode and locked revision. Recorded authorizations, exception reasons and log entries must agree. Validation uses no fresh dice. Recovery and battlefield templates remain version 1. These checks add work proportional to the history being processed, including pathfinding for each movement segment.
