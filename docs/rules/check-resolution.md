
# Difficulty Values and Opposed Checks

## Official References

Cyberpunk RED Core Rulebook:

- Page 128: Skill Bases.
- Page 129: Skill Check Resolution.
- Page 130: Critical rolls and modifiers.

## General Difficulty Values

| Rating | DV |
| --- | --- |
| Simple | 9 |
| Everyday | 13 |
| Difficult | 15 |
| Professional | 17 |
| Heroic | 21 |
| Incredible | 24 |
| Legendary | 29 |

Specialized gameplay rules may supply other DVs.

## Check Total

Check Total =
Resolved Skill Base
+ Check Modifiers
+ Resolved Dice Contribution

The resolution engine does not generate random numbers.

Dice contributions must already incorporate the
standard RED Critical Success or Critical Failure
calculation when applicable.

## Fixed Difficulty Checks

A check succeeds only when its total exceeds the DV.

Meeting the DV is a failure.

Margin = Check Total - DV

## Opposed Checks

Both participants calculate their totals independently.

The defender's total becomes the effective DV.

The attacker succeeds only when their total exceeds
the defender's total.

The defender wins ties.

Margin = Attacker Total - Defender Total

## Critical Rolls

Critical Success does not guarantee success.

Critical Failure does not guarantee failure.

The final numerical comparison determines the outcome.

Valid standard RED Skill Check dice contributions:

- Critical Failure: -9 through 0
- Ordinary roll: 2 through 9
- Critical Success: 11 through 20

## Public Functions

Difficulty definitions:

- getDifficultyValue()
- getDifficultyDefinition()
- listDifficultyDefinitions()

Check resolution:

- calculateCheckTotal()
- resolveDifficultyCheck()
- resolveOpposedCheck()
- createSkillCheckInput()
- resolveSkillDifficultyCheck()
- resolveOpposedSkillCheck()

## Architecture

The resolution engine is deterministic and stateless.

It accepts already-resolved Skill Bases and modifiers.

Both manual and automatic dice modes can use the
same resolution functions.

Signed margins and negative totals are preserved.

The original input objects are not modified.

## Implementation Boundaries

LUCK expenditure remains pending.

Weapon range DVs, Autofire damage, ranged evasion,
melee attacks, grappling and specialized checks
will use their own gameplay handlers.

Initiative, damage rolls and Death Saves do not use
this standard Skill Check dice contribution validator.

Dice provenance and the full critical roll record
must be retained by the calling layer.

The engine validates possible numerical contributions,
but cannot verify that the supplied dice were actually
rolled or correctly recorded.

Retry eligibility, Action consumption, complementary
bonus consumption and encounter state changes remain
outside this module.

## Source Files

src/domain/rules/difficulty-values.ts

src/domain/rules/check-resolution.ts

tests/unit/domain/check-resolution.test.ts
