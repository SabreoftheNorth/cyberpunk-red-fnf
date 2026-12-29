# Development roadmap

Status as of 2026-12-30. Phase 3 accepted and v0.1 Basic Playable Release finalized locally. Phases 0 and 1 accepted. Phase 2 Batch A accepted. Batch B accepted. Batch C accepted. Batch D accepted. Phase 2 officially accepted after 13/13 final owner checks. One phase per day is an aspiration, not a deadline. Scope below is the established direction; detailed ordering for future phases is provisional and requires owner agreement. Do not implement later phases automatically.

## Phase 0 — Domain foundation (complete)
Typed models, factories, identity, validation, content structure, serialization, fixtures, combat state/history primitives, tests. Inspect existing rule helpers before writing duplicates.

## Phase 1 — Battlefield editor (complete)
1.1 Encounter store; 1.2 workspace integration; 1.3 battlefield creation; 1.4 terrain; 1.5 objects/cover; 1.6 deployment; 1.7 geometry and measurement; 1.8.1 history engine; 1.8.2 store integration; 1.8.3 history UI; 1.8.4 reusable templates; 1.8.5 JSON import/export; 1.9 final acceptance. Baseline 1765 tests, 24 final manual checks. Preserve all.

## Phase 2 — Combatants and turn execution (complete)

The owner approved five consolidated batches. Batch A passed 1,791 automated and 16/16 owner checks. Batch A is committed at `9ba83a5`. Batch B passed 1,813 automated tests. [Owner acceptance](docs/phase-2-batch-b-acceptance.md) passed 20/20. Batch B is committed at `11a37a4`. Batch C passed 1,834 automated tests. [Manual acceptance](docs/phase-2-batch-c-acceptance.md) passed 20/20. Batch C is committed locally at `a5f1788`. Batch D passed 1,856 automated tests. [Manual acceptance](docs/phase-2-batch-d-acceptance.md) passed 23/23. Batch D is committed locally at `fdb5231`. The Phase 2 checkpoint is `phase-2-complete`. Phase 3 Batch A is accepted. Batch B passed 12/12 owner checks. Batch C passed 12/12 owner checks. Batch D passed 12/12 owner checks.

- **A · 2.1** — Sheet entry, 66 Core skills, eight standard armor definitions, ten Roles, three standard pistols and basic ammunition, faction management and roster history. Accepted on 2026-12-28.
- **B · 2.2–2.4 and command foundation of 2.8** — Implemented in memory with a basic projection of committed events into the log. Owner selected single-d10 initiative without Skill Check criticals or LUCK and repeated REF + d10 within tied groups, preserving original scores.
- **C · 2.5–2.7** — Implemented ordinary movement, Get Up, Run, Hold, quick and multi-turn Skill and Object Actions in memory. Owner selected Run after at least one square with remaining standard movement preserved, explicit retain/cancel rulings for interrupted tasks, and segmented movement with manual event triggers and queue-position prompts.
- **D · 2.8–2.9** — Implemented the committed event log, filters, calculation details and [versioned local recovery](docs/encounter-recovery.md) with ordered, conflict-checked IndexedDB writes.
- **E · 2.10** — Integrated checks passed 1,861 tests and browser verification. [Final owner acceptance](docs/phase-2-final-acceptance.md) passed 13/13.

### Detailed milestone index
- 2.1 Combatant creation/management: quick NPC and advanced character workflows, existing ten STATs, skills, HP, armor, Luck, equipment, roles, faction, statuses; distinguish reusable templates and instances. Inspect existing model support and avoid recreating it. No invented character generation rules. Manual entry should support existing sheets.
- 2.2 Dice and skill checks: injectable RNG, manual dice entry, critical d10 handling, modifiers, Luck declaration, transparent result breakdown. Reuse existing helpers. Distinguish initiative roll from skill check; verify rulebook.
- 2.3 Initiative: eligible deployed actors, REF+d10, tie resolution, explicit order, no hidden AI choices. Validate eligibility and lifecycle transitions.
- 2.4 Lifecycle/rounds: start encounter, current actor, turn start/end, round wrap, three-second rounds, pause/resume as supported. Avoid advancing on invalid commands. Ensure state and logs agree.
- 2.5 Movement: legal destination/path, MOVE allowance, diagonal and split movement, occupancy and obstruction handling. Separate path preview from authoritative execution. Review special movement and defer unsupported cases explicitly.
- 2.6 Action economy and Run: one Move Action plus one Action, split movement, Run adds another Move Action under official conditions. Preserve independent movement/action/ROF state. No action-point system.
- 2.7 Held Actions: explicit trigger/target, expiry, legal timing and restrictions; manual resolution when needed. Verify rule text before implementation.
- 2.8 Commands and combat log: typed results/events, errors and override records; connect enabled UI only to implemented actions. Preserve deterministic/replay-friendly design where practical.
- 2.9 Basic encounter autosave: local IndexedDB, schema version, validated restore, error handling, no silent overwrite. Scope to basic recovery; reusable library/checkpoints later.
- 2.10 Acceptance: prepare encounter, initiative, several rounds of movement/actions, hold/run, log, restore, regression tests and owner manual checks. Attacks remain disabled until implemented. Stop at phase boundary.

## Phase 3 — Weapon combat (v0.1.0 accepted)
The owner approved eight batches and [nine decisions](RULES_REFERENCE.md#phase-3--owner-decisions-and-core-references). Each batch requires its own tests, owner acceptance and explicit authorization to continue. Preserve manual control, revision checks, immutable commands, deterministic dice, strict recovery and transaction order throughout.

- **A · Catalog and preparation** — Committed locally at `648ef0e`, [12/12 owner checks passed](docs/phase-3-batch-a-acceptance.md). Eight single-shot firearms, five basic round types, four melee classes with explicit designs, quality and reference prices, range tables and grip validation. Attack execution stays disabled.
- **B · Runtime handling and ammunition** — Committed locally at `0c3b496`, [12/12 owner checks passed](docs/phase-3-batch-b-acceptance.md). Confirmed draws, selection, stow, drop at square, full and partial reloads and clearing existing malfunctions use authoritative equipment transactions. Pickup remains deferred.
- **C · Targeting and declarations** — Committed locally at `3136943`, [12/12 owner checks passed](docs/phase-3-batch-c-acceptance.md). Explicit combatant or section, checked readiness, Chebyshev attack distance, single-shot DV, sight and attack traces, defense and pre-roll LUCK choices. Locks are cancelable and memory-only. No attack resolution.
- **D · Ranged resolution** — Committed as `a80ce6f`, 1,979 automated tests passed. [12/12 owner checks passed](docs/phase-3-batch-d-acceptance.md). Single shots, Evasion, LUCK, quality, ammunition, split ROF, damage, body SP and ablation. Required damage and deferred injury or mortality survive recovery.
- **E · Melee and destructible cover** — Committed locally at `aa5fc59`, 1,996 tests passed. [12/12 owner checks passed](docs/phase-3-batch-e-acceptance.md). Melee defense and armor, mixed ROF, ranged section damage and recovery across destruction. Stationary melee cover attacks await a ruling.
- **F · Essential consequences** — Committed locally at `f09568a`, 2,027 tests passed. [13/13 owner checks passed](docs/phase-3-batch-f-acceptance.md). Body injuries, wound effects, overlapping triggers, Death Saves, basic stabilization, timed unconsciousness and recovery. Owner authorized the local commit and Batch G only.
- **G · Held Attacks** — Committed as `b99bba5`, 2,042 tests passed. [12/12 owner checks passed](docs/phase-3-batch-g-acceptance.md). Reserved targets, weapon instances and triggers, separate ROF, explicit resume or forfeit, interruption effects and durable recovery.
- **H · Integrated verification** — Accepted. Batch H implementation is in `d968b5e`. The [milestone report](docs/phase-3-milestone.md) records 2,052 passing tests and 17 browser reloads. [14/14 final owner checks](docs/phase-3-final-acceptance.md) passed. Local tags `phase-3-complete` and `v0.1.0` mark the release.

## Phase 4 — Advanced Friday Night Firefight
Aimed shots, Autofire, Suppressive Fire, explosives, grapple/choke/throw, martial arts, special actions, head injuries, advanced treatment and other advanced cases outside Phase 3. Archery, unarmed attacks and specialized ammunition or weapon modes remain deferred. Maintain official timing, damage and eligibility. No generic video-game buffs/debuffs substituted for rules.

## Phase 5 — Persistence and campaign tools (v0.2 target)
Full encounter saves, named checkpoints, combat undo/recovery semantics, reusable combatant/battlefield libraries, import/export, content pack management, migration and recovery tests. Keep template vs instance distinction. Never lose current encounter on invalid import. Background assets and authored configuration improvements where approved.

## Phase 6 — Expansion systems
Cyberware, netrunning, optional automation, expansion content packs and PWA improvements. Core Rulebook first; Edgerunners Mission Kit and other supplements not baseline requirements. House rules explicitly labeled, optional and separately tested. Vilde-specific quickhacks/Sandevistan integration requires owner approval and must not alter default RED rules.

## Original onboarding task (completed)
Read-only orientation: inspect Git, scripts, existing domain rules, tests, phase-1 documentation and local rulebook availability. Confirm baseline and identify existing implementations relevant to Phase 2. Propose Phase 2 plan with files, rules/pages, acceptance criteria and decisions needed. Do not edit production code until owner approves the plan. Consolidate compatible milestones if safe; no unnecessary rewrites.
