
# Effective STAT Calculations

## Official References

Cyberpunk RED Core Rulebook:

- Page 96: Armor penalties.
- Pages 184–185: Armor penalty application.
- Page 186: Wound states and movement penalties.

## Implementation Status

General STAT calculation infrastructure implemented.

Phase 2 Batch A adds resolveSheet in src/domain/rules/character-sheet.ts. It supplies worn armor (pp. 96, 184–185), recorded Humanity (p. 80) and active owner-entered STAT modifiers. Wound consequences, injuries, cyberware and automatic effect generation remain pending.

## Calculation

Raw STAT = Base STAT + Applicable STAT Modifiers

Effective STAT = Raw STAT with explicitly supplied limits.

The original character STAT block is never modified
by the calculation.

## Public Functions

- collectStatModifiers()
- resolveEffectiveStat()
- getEffectiveStat()
- resolveEffectiveStats()
- getEffectiveStats()

## Architecture

STAT modifiers and Action modifiers are separate concepts.

The resolver combines already-approved additive modifiers.
It does not independently determine which gameplay
effects stack or whether an effect is currently active.

Minimum and maximum values must be supplied explicitly
by the relevant gameplay rule.

No universal character creation limit is applied to
effective STAT values.

Duplicate applicable modifier IDs are rejected to
prevent accidental double application.

Calculation breakdowns preserve the original STAT,
individual modifiers, raw value, limit adjustment,
and effective value.

## Official Rule Boundaries

Armor penalties affect REF, DEX, and MOVE.

Only the worst applicable armor penalty is applied.

Armor penalties have a minimum resulting STAT of zero.

Seriously Wounded Action penalties must not be
represented as general STAT reductions.

Mortally Wounded movement penalties have their own
rule-specific minimum.

Interactions between different rule-specific minimums
must be resolved by the appropriate gameplay handler.

## Source Files

src/domain/rules/effective-stats.ts

tests/unit/domain/effective-stats.test.ts
