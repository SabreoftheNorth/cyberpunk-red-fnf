
# Action Toolbar and Combat Log

## Purpose

Phase 0.5.6 introduces the structured action
toolbar and combat log interface.

## Action Toolbar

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

## Current Limitations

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
