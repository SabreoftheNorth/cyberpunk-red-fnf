
# Skill Base Calculations

## Official References

Cyberpunk RED Core Rulebook:

- Page 128: STAT and Skill Level form a Skill Base.
- Page 130: Untrained skill attempts.
- Page 412: Precalculated NPC Skill Bases.

## Supported Calculation Modes

### Advanced Character

Skill Base = Effective STAT + Skill Level

Applicable skill modifiers are added separately.

### Untrained Character

Skill Base = Effective STAT

Missing skill entries are treated as untrained.

### Quick NPC

Adjusted Skill Base =
Recorded Skill Base
+ (Effective STAT - Reference STAT)

Applicable modifiers not already included in the
recorded Skill Base are then added.

The recorded reference STAT should represent the
effective STAT used when the base was originally
calculated.

If no reference STAT is supplied, the original
character STAT is used as a fallback.

## Modifier Handling

Skill modifiers are distinct from STAT modifiers
and situational Action modifiers.

Modifiers are matched by skill identifier and,
where applicable, specialization.

Included modifier identifiers prevent bonuses
already embedded in NPC Skill Bases from being
added a second time.

Duplicate applicable modifier IDs are rejected.

## Specializations

Specialized skill entries are matched independently.

A modifier without a specialization applies to
all specializations of its associated skill.

Specialization identifiers are matched exactly.

## Public Functions

- findSkillEntry()
- collectSkillModifiers()
- resolveSkillBase()
- getSkillBase()

## Implementation Boundaries

The resolver does not roll dice, spend LUCK,
resolve Difficulty Values, or determine whether
a Skill Check succeeds.

Skill modifiers supplied to the resolver must
already have been approved by the relevant rules.

The Batch A sheet editor captures the current effective STAT for new recorded Bases unless the owner sets a specific reference. It uses the existing raw STAT fallback when opening a legacy Base. Worn armor and explicit owner adjustments flow through resolveSheet. Automatic cyberware, Role Ability and injury modifiers remain pending.

The removal or alteration of bonuses already
embedded in a recorded NPC Skill Base requires
explicit adjustment of that recorded baseline.

The sheet editor copies existing sheets without enforcing creation budgets or advancement limits.

## Source Files

src/domain/rules/skill-base.ts

tests/unit/domain/skill-base.test.ts
