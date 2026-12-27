
# Critical Success and Critical Failure

## Official Source

- Book: Cyberpunk RED Core Rulebook
- Printed page: 130
- Chapter: Getting It Done
- Status: Implemented

## Rule

An initial natural 10 adds one additional d10.

An initial natural 1 subtracts one additional d10.

Initial results between 2 and 9 require no additional die.

Additional dice do not trigger further critical rolls.

Critical roll classification does not independently
determine whether a Skill Check succeeds or fails.

## Implementation

Source:
src/domain/rules/critical-roll.ts

Tests:
tests/unit/domain/critical-roll.test.ts

Public functions:

- classifyCriticalRoll()
- requiresAdditionalRoll()
- resolveCriticalRoll()
- rollCriticalD10()

## Architecture

The generic dice engine remains independent of
Cyberpunk RED-specific critical roll behavior.

The critical roll resolver accepts supplied dice values,
allowing automatic and manual dice resolution to share
the same gameplay calculation.

Individual dice values and adjustments are preserved
for future combat logs.

## Limitations

This module does not resolve complete Skill Checks,
Difficulty Values, opposed checks, LUCK expenditure,
initiative, damage, Death Saves, or Critical Injuries.

Those mechanics are implemented separately.
