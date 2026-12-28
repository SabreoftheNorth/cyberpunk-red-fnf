
# Rule Enforcement and Manual Overrides

## Purpose

The enforcement engine determines whether a proposed
gameplay action is permitted, blocked, or requires
explicit GM authorization.

The enforcement modes are application features,
not official Cyberpunk RED mechanics.

## Enforcement Modes

### Strict

Official gameplay violations block execution.

Manual gameplay overrides are prohibited.

### Assisted

Legal actions are permitted.

Overrideable gameplay violations require explicit
GM authorization and a recorded reason.

Assisted is the default encounter mode.

### Sandbox

Overrideable gameplay violations are permitted
automatically.

Every permitted exception generates an override
record.

## Violation Categories

- Advisory: informational and nonblocking.
- Gameplay: a gameplay rule restriction.
- Integrity: a structural domain restriction.
- Configuration: an encounter configuration restriction.

Integrity and configuration violations cannot be
bypassed through gameplay overrides.

Gameplay violations marked as non-overrideable
also block execution in every mode.

## Override Authorization

Explicit overrides require:

- Matching action ID.
- Matching encounter state revision.
- A nonempty reason.
- Exact acknowledgement of applicable violations.
- No non-overrideable blockers.

The enforcement engine reevaluates current violations
before authorizing an override.

## Audit Records

Override records contain:

- Action ID.
- Encounter state revision.
- Enforcement mode.
- Authorization method.
- Reason.
- Acknowledged violations.
- Rule references when supplied.

The command layer must persist these records with
the corresponding encounter transaction.

## Structural Validation

Existing domain validation errors are converted
into integrity violations.

Existing domain validation warnings are converted
into advisory violations.

The adapter does not weaken existing validation.

Some existing validators combine structural and
gameplay constraints. These must be separated
where necessary during gameplay implementation.

## Homebrew Configuration

Homebrew permission is independent of enforcement mode.

Content explicitly classified as homebrew requires
allowHomebrew to be enabled.

Custom content does not automatically constitute
homebrew.

Content introducing custom mechanics must be correctly
classified by its content provider.

## Public Functions

- isHardRuleViolation()
- isOverrideableViolation()
- evaluateRuleEnforcement()
- authorizeRuleOverride()
- createIntegrityViolations()
- evaluateContentPermission()

## Implementation Boundaries

The enforcement engine does not execute actions,
modify combatants, consume resources, or roll dice.

Authorization does not guarantee that the resulting
state will satisfy all domain invariants.

Gameplay commands must validate proposed state changes
before committing them.

The engine does not independently authenticate
the encounter revision or prevent replay of approvals.

Action IDs and revisions must be managed by the
application command layer.

Phase 2 Batch B binds retry exceptions to the locked check ID and revision. The session keeps the full override in the check report and records the reason, mode, authorization, revision and violation in the resolution transaction. Sandbox uses the policy record. The UI explicitly surfaces retry exceptions. Application integrity and unsupported-state guards remain mandatory in every mode.

Manual dice entry is staged. Durable storage, state corrections and numerical overrides remain deferred.

Official gameplay validators will be implemented
alongside their corresponding gameplay mechanics.

## Source Files

src/domain/rules/enforcement-types.ts

src/domain/rules/rule-enforcement.ts

src/domain/rules/enforcement-adapters.ts

tests/unit/domain/rule-enforcement.test.ts

tests/unit/domain/enforcement-adapters.test.ts
