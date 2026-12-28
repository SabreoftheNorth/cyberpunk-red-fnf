
# Action Toolbar and Combat Log

## Purpose

Phase 0.5.6 introduces the structured action
toolbar and combat log interface.

## Phase 2 Batch B

A fresh preparation encounter uses CombatControls in Combat Mode. The active toolbar shows the actor, remaining squares, Action state, dice and enforcement mode. Queue and Results expose roll details. The owner confirms End turn or Finish. Pause blocks rolls and advancement. A locked check must resolve or be cancelled first. Closing the dialog keeps the declaration pending.

`dispatchCombat` validates the expected workspace revision and routes a strict command through `src/domain/combat/commands.ts`. Successful commands publish an encounter, a new revision, a transaction with ordered events and an independent snapshot together. A rejection leaves the prior store and history in place. Combat history is separate from editor undo. Declarations and resolved reports live alongside that history in the in-memory session. A serialized encounter alone cannot restore them.

The existing log panel displays `sessionLog` entries projected from committed events. Each event carries its own actor, round, turn, elapsed time and transaction context. Preparation starts empty. Only the development fixture uses the preview messages. Persistence, recovery and expanded log work remain deferred.

## Development fixture toolbar

The toolbar follows the active initiative
combatant, independently of UI selection.

The current acting turn must match the
active combatant and encounter round.

Standard and Run movement budgets are
displayed separately.

Action availability and remaining Attack
Action capacity use existing domain state.

Attack capacity is not equivalent to the
number of attacks remaining.

Weapon attack profiles are resolved from
the active weapon's catalog definition.

Profile selection is a UI-only operation.

## Combat Log

The log consumes CombatLogState and
CombatLogEntry domain objects.

Supported presentation features include:

- Category filtering.
- Severity filtering.
- Case-insensitive text search.
- Expandable entry details.
- Sequence ordering.
- Automatic scrolling.
- Collapsible panel.
- Visible entry counts.

The filtering helper also supports round
and involved-combatant filters.

Filtering does not modify original entries.

## Development Preview

The preview log contains six structured
development messages.

These are not resolved combat events.

No initiative rolls, attacks, movement,
damage or resource expenditure are executed.

## Preview limitations

- All execution controls remain disabled.
- Full action eligibility is not evaluated.
- Attack profile selection is local UI state.
- No encounter transaction integration.
- No actual combat event generation.
- No persistent log storage.
- Round and combatant filters are not yet
  exposed through the interface.

## Verification

Presentation helpers and preview log
generation have deterministic unit tests.

Browser interactions are verified manually.
