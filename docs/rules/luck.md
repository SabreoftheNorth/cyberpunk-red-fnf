
# LUCK Expenditure

## Official References

Cyberpunk RED Core Rulebook:

- Page 72: LUCK Statistic.
- Page 130: Using Your LUCK.
- Page 412: Mooks and Grunts.

## Official Rules

LUCK Points are spent before rolling a Check.

Each point spent provides a +1 bonus.

Expenditure cannot exceed the remaining pool.

The pool refills at the beginning of a game session.

Standard Mooks and Grunts do not have LUCK unless
otherwise specified.

## Pool Representation

The existing LuckState model is used:

- available
- maximum
- remaining

Availability determines whether the character can
spend LUCK.

Maximum represents the configured pool capacity.

Remaining represents the unspent points.

## Expenditure

resolveLuckExpenditure() validates the pool,
requested amount, availability and timing.

Successful expenditure returns:

- Points spent.
- Numerical bonus.
- Previous pool state.
- Next pool state.

The original pool is not mutated.

Failed expenditure does not produce a new pool state.

## Check Integration

Check Total =
Skill Base
+ Check Modifiers
+ Resolved Dice Contribution
+ LUCK Bonus

LUCK remains separate from ordinary modifiers.

LUCK does not alter the natural dice result or
critical roll calculation.

Spending LUCK does not guarantee success.

A failed Skill Check still consumes declared LUCK.

## Pre-roll Execution

executeLuckyCheck() validates expenditure before
invoking the supplied dice roller.

executeLuckyDifficultyCheck() resolves a complete
fixed DV check.

executeLuckyOpposedCheck() resolves independent
expenditure for both participants.

Both opposed declarations are validated before
either participant rolls.

The dice callback returns an already-resolved
RED Skill Check dice contribution.

## Session Reset

resetLuckForSession() refills an available pool
to its configured maximum.

Unavailable pools remain unavailable.

No automatic replenishment occurs when combat
starts, a round ends, or an encounter concludes.

## Public Functions

- isValidLuckState()
- getAvailableLuck()
- resolveLuckExpenditure()
- resetLuckForSession()
- executeLuckyCheck()
- executeLuckyDifficultyCheck()
- executeLuckyOpposedCheck()

## Architecture Decisions

LUCK state transitions are immutable.

Zero-point declarations are supported.

Late declarations are rejected, including zero-point
declarations, by the expenditure API.

Both participants in opposed checks declare LUCK
before either participant rolls.

The execution success field indicates that a check
was executed, not that the gameplay check succeeded.

The actual gameplay outcome is stored in resolution.

## Limitations

The low-level check resolver accepts a numerical
LUCK bonus without independently validating a pool.

Gameplay callers must use the expenditure pipeline.

Returned next states must be committed by the
application command layer.

The domain engine does not persist expenditure,
prevent stale-state reuse, or create combat events.

Manual dice input timing must be enforced by
the application layer.

Session reset authorization and synchronization
across encounters remain pending.

The configured maximum must be synchronized with
the appropriate LUCK STAT by the calling layer.

Full dice provenance is not yet retained by
the callback-based execution pipeline.

Specialized rules such as Initiative, Death Saves
and damage rolls require separate verification.

## Source Files

src/domain/rules/luck.ts

src/domain/rules/lucky-check.ts

src/domain/rules/check-resolution.ts

tests/unit/domain/luck.test.ts

tests/unit/domain/lucky-check.test.ts
