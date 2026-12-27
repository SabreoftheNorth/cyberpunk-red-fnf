
# Check Modifier Aggregation

## Official References

Cyberpunk RED Core Rulebook, printed page 130:

- Modifying the Attempt
- Complementary Skills
- Taking Extra Time
- Trying Again

## Modifier Layers

STAT modifiers alter effective character attributes.

Skill modifiers alter individual Skill Bases.

Check modifiers alter the attempted check.

These layers remain separate to prevent accidental
double application.

## Situational Modifiers

Ten official negative modifier examples are registered
in situational-modifiers.ts.

The examples are discretionary and cumulative when
applicable.

They are not automatically applied based solely on
battlefield conditions.

## Modifier Scopes

Supported scopes:

- all-actions
- attack
- ranged-attack
- melee-attack
- skill-check
- initiative
- death-save
- custom

Scope applicability is determined using an explicitly
supplied CheckContext.

Ranged and melee attack checks support Skill Check
modifiers.

Initiative and Death Saves are not ordinary Skill Checks.

## Conditional Modifiers

Modifiers with condition handler identifiers apply
only when the corresponding condition is explicitly
identified as active.

Unresolved conditions are excluded.

Previously included modifier IDs can also be excluded.

Duplicate modifier IDs are rejected.

## Complementary Skills

An approved and unused complementary bonus provides +1.

Multiple complementary bonuses do not stack.

The resolver identifies the first eligible bonus but
does not consume or mutate it.

Consumption and attempt-specific expiration must be
handled by the application command layer.

## Taking Extra Time

An approved attempt taking at least four times its
normal duration receives a single +1 bonus.

Additional duration does not increase this bonus.

The resolver does not independently determine whether
taking extra time is legal for a particular Action.

## Calculation

Total Check Modifier =
Ordinary Modifier Total
+ Complementary Bonus
+ Extra Time Bonus

## Public Functions

- createSituationalModifier()
- matchesCheckScope()
- resolveComplementaryBonus()
- resolveExtraTimeBonus()
- resolveCheckModifiers()
- getCheckModifierTotal()

## Limitations

Automatic modifier generation remains pending.

The resolver does not enforce retry eligibility,
Action timing, complementary bonus consumption,
wound-state rules, equipment requirements, or
LUCK expenditure.

The caller is responsible for determining which
modifiers are applicable and approved.

Special stacking restrictions outside the implemented
page 130 bonuses require separate gameplay handlers.

## Source Files

src/domain/rules/situational-modifiers.ts

src/domain/rules/check-modifiers.ts

tests/unit/domain/check-modifiers.test.ts
