
# Unified Skill Check Pipeline

## Purpose

The unified pipeline combines the general-purpose
rules modules implemented during Phase 0.4.

It provides a shared execution entry point for
fixed Difficulty Value and opposed Skill Checks.

## Official References

Cyberpunk RED Core Rulebook:

- Page 72: LUCK Statistic.
- Pages 128–129: Skills and Skill Check Resolution.
- Page 130: Critical rolls, modifiers and LUCK.

Enforcement modes and override authorization are
application architecture, not official RED rules.

## Execution Order

1. Evaluate rule enforcement.
2. Validate any explicit override.
3. Adapt prepared Skill Bases and modifiers.
4. Validate LUCK declarations.
5. Invoke the dice provider.
6. Validate and preserve dice provenance.
7. Calculate the final check total.
8. Resolve the gameplay outcome.
9. Return resource transitions and audit records.

For opposed checks, both LUCK declarations must
be validated before either dice provider is invoked.

## Public Entry Points

- executeDifficultySkillCheck()
- executeOpposedSkillCheck()

Dice providers:

- createAutomaticCheckDice()
- createManualCheckDice()
- validateCheckDiceRecord()

## Dice Provenance

Each dice record preserves:

- Automatic or manual source.
- Initial natural d10.
- Additional critical die.
- Critical classification.
- Numerical adjustment.
- Final dice contribution.

Critical rolls are not recursively expanded.

The pipeline rejects internally inconsistent
dice records.

## Execution and Gameplay Outcomes

The executed field indicates whether a Skill Check
was performed.

The resolution.success field indicates whether
the character succeeded at the gameplay check.

An executed but unsuccessful check still consumes
declared LUCK when its resource transition is committed.

## Enforcement

Blocked actions do not invoke dice providers.

Assisted exceptions require explicit authorization.

Sandbox exceptions return an override audit record.

Integrity and configuration violations remain blocked.

## Resource Management

The pipeline returns immutable LUCK state transitions.

The application command layer is responsible for
committing the resulting state.

Session replenishment is an explicit operation.

## Architectural Boundaries

This pipeline accepts prepared Skill Base and
modifier results.

Gameplay handlers remain responsible for selecting
the correct skill, resolving applicable effects,
and identifying gameplay violations.

The pipeline does not mutate an encounter.

It does not consume Actions, movement, ammunition,
or other combat resources.

It does not persist dice or override records.

Manual dice providers are synchronous. Phase 2 Batch B stages the interaction in `src/domain/combat/declarations.ts` and `checks.ts`. The declaration locks both participants, modifiers, bonuses, LUCK and source before dice entry. Resolving validates every manual face before automatic draws. The command commits both resulting pools, consumes approved bonuses and records the report and events atomically. Cancelling before rolling spends nothing. The standalone workflow leaves all turn budgets intact.

Malformed input and inconsistent dice records throw
errors rather than returning gameplay failures.

Dice source state is not rolled back when execution
throws after a provider has been invoked.

Encounter transactions, stale-state protection,
and atomic resource commitment remain pending.

## Specialized Mechanics

The standard Skill Check pipeline must not be
automatically applied to Initiative, Death Saves,
damage rolls or other specialized mechanics.

Those mechanics require their own rule verification.

## Source Files

src/domain/rules/check-dice.ts

src/domain/rules/skill-check-pipeline.ts

tests/unit/domain/check-dice.test.ts

tests/integration/domain/skill-check-pipeline.test.ts

## Phase 2 Batch C

An optional `useSkill` declaration binds a roll to a quick Action, final task installment or triggered hold. The domain validates the current turn and any previously fixed actor, target, skill, specialization and task before dice. The acting side always applies Action modifiers. Opposed checks for held and multi-turn work require the declared combatant target.

The command commits the result and resource changes together on success or failure. A held check spends the reserved Action. An ordinary quick check spends the active Action. A final task check pays the remaining installment and closes the task. Cancelling a pending roll spends nothing and preserves the underlying task or triggered hold. See Core pp. 127–130, 168–169 and the application conventions in RULES_REFERENCE.md.
