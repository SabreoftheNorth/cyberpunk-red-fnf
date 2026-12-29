# Phase 3 · v0.1 Basic Playable Release

30 December 2026 · Batch H verification report · **Phase 3 accepted · v0.1.0**

The Batch G checkpoint was `b99bba508b48ca18a79a778d51d62f205b2f05bd` on `phase-3-weapon-resolution`. The owner committed Batch G and confirmed all 12 checks. Batch H implementation and tests are in `d968b5e`. The owner passed [all 14 final checks](phase-3-final-acceptance.md). Local tags `phase-3-complete` and `v0.1.0` identify the same accepted release commit.

## Milestone evidence

| Batch | Delivered scope | Passing tests at checkpoint | Owner checks |
|---|---|---:|---:|
| Phase 2 | Accepted architecture, editor and combat foundation | 1,861 | 13/13 final |
| A | Core weapon catalog, equipment preparation and range tables | 1,878 | 12/12 |
| B | Runtime handling, compatible ammunition and clearing malfunctions | 1,907 | 12/12 |
| C | Direct targeting, readiness, geometry and cancelable declarations | 1,938 | 12/12 |
| D | Firearms, defensive Evasion, quality, split ROF, HP and armor | 1,979 | 12/12 |
| E | Melee, mixed attacks and destructible sections | 1,996 | 12/12 |
| F | Body injuries, wound penalties, mortality and basic stabilization | 2,027 | 13/13 |
| G | Held Attacks, interruption order and turn resumption | 2,042 | 12/12 |
| H | Integrated verification and recovery corrections | 2,052 | 14/14 |

The complete check passed both TypeScript projects, Oxlint, 2,052 tests across 72 files and the production build. This preserves all 2,042 accepted cases and adds 10 in `tests/integration/domain/phase-three.test.ts`. The existing Vite chunk-size warning remains. There were no dependency, tag, build policy or file format version changes.

## Defects reproduced and fixed

| Failure before correction | Correction and regression evidence |
|---|---|
| A legal move onto a destroyed section could fail recovery validation and prevent the next autosave. | Deployment and saved-position checks share the spatial index’s live section blocking logic. A regression destroys cover, runs onto that square and recovers through pause and conclusion. |
| The saved path could be shortened, the remaining movement changed or a Run grant inflated with the current snapshot. | Recovery recomputes each route on the historical battlefield, checks spent and remaining squares and verifies Run against effective MOVE at purchase. Each of the three altered records is rejected. |
| An altered exception reason could disagree with the Skill Check report in Assisted or Sandbox. | The declaration and recovery paths share the retry policy. Recovery verifies prior attempts, mode, revision, actor, authorization and recorded violation details. Three mode tests exercise normal and exception behavior. |
| Cross-mode ammunition and malfunction behavior lacked a single integrated regression. | Three further cases verify a Poor natural 1, retained ammunition, partial reload, stale rejection and clearing. No change to the accepted mechanic was needed. |

Earlier verification also exposed a nullable-field error in the new test fixture and errors in a temporary browser script. The fixture now supplies a definite invalid balance. The replacement script checks that a concluded session has no current turn. Neither harness issue required changing combat behavior.

## Integrated browser evidence

An isolated Brave profile at 1920 × 1080 ran a continuous Strict encounter with Mixed dice and manually entered faces. A temporary script supplied a synthetic warehouse roster, equipment and deployment through the encounter store. It sent two movement destinations through the command dispatcher. The rendered controls handled setup lock, initiative, Hold, mixed attacks, damage, injury, resumption, cover, Death Save, stabilization, Run, reload, pause and conclusion.

All **17 actual page reloads** reported restored storage and matched the full pre-reload encounter. The checkpoints were initiative, reservation, triggered hold, pending melee damage, committed injury roll, injury application, second attack, resumption, pending section damage, destruction, pending Death Save, successful save, stabilization, arrival on destroyed cover, partial reload, pause and conclusion. The run checked mortal HP −2 after arm loss, preserved interrupted Action, 1 HP and unconsciousness after stabilization, base penalty 1 with accumulated penalty 0, a magazine change from one to four and a null final turn.

Automated suites cover the alternate enforcement modes, simultaneous interruptions, stale inputs, manual and injected dice, independent LUCK expenditure, armor layers, duplicate and overlapping injuries, storage failures, serialization and template compatibility. The smoke run did not exercise every mode, editor gesture or automatic die path through the browser. Owner acceptance includes independent checks of those user-facing transitions most relevant to a complete firefight.

## Rules and architecture

The [rules reference](../RULES_REFERENCE.md#phase-3--owner-decisions-and-core-references) records the approved interpretations by batch. The local Core references for this milestone include printed pp. 127–130 and 168–169 for timing, checks and ROF, 170–176 for weapons, range and melee, 182–188 for cover through mortality, 220–223 for wounds and stabilization, and 341–344 for gear and quality. Batch H revisited pp. 130 and 182 for retry enforcement and destroyed cover. No new mechanical ruling was necessary.

Manual control, pure TypeScript domain transitions, revision checks, injected dice, separate held budgets, explicit damage and medical gates, and ordered Dexie writes remain in place. Validation projects history on private copies. It never dispatches a recovered attack or rolls fresh dice. Strict retries require improved chances. Assisted accepts a recorded exception and Sandbox records its policy exception. None grants ammunition, bypasses ownership or permits a stale command.

## Readiness and boundaries

**Approved for local solo play.** No unresolved release-blocking defect was identified during integrated verification or reported at final owner acceptance. The release check passed 2,052 tests across 72 files.

The [approved interpretations](../RULES_REFERENCE.md#phase-3--owner-decisions-and-core-references) remain in force. Attack distance uses two m/yd per Chebyshev square. Reactive Evasion excludes all-Action wound penalties. Compatible reloads retain unused rounds. Held Attacks reserve a target and ready weapons, permit legal split ROF without movement and preserve the interrupted turn. Injury triggers use pre-hit mortality, with no recursive bonus damage. A newly mortal actor saves at the next turn start. Stabilization requires self or clear adjacent access. Incapacitated slots remain under owner control.

- **Operational limitations.** One rolling local recovery slot. Wait for Saved before closing. Failure to persist leaves the last successful revision. Unrolled declarations, incomplete edits and transient UI state are excluded. Recovery consistency checks do not guarantee protection from deliberate coordinated alterations. Validation rebuilds historical routes and checks, so long journals and large maps may become slower. No large-campaign performance certification or cross-browser matrix was performed.
- **Owner adjudication and rules boundaries.** Mark events at committed boundaries and choose simultaneous hold order. Resolve one interruption at a time. Melee against stationary cover or defenders unable to dodge remains gated. No fallback exists for an exhausted body injury table. Pre-existing injury deployment and ground pickup remain unavailable. The development preview is read-only.
- **Intentionally deferred.** Aimed shots, alternate fire modes, explosives, archery, unarmed and advanced melee systems, head injuries, advanced treatment, cyberware and netrunning. Named saves, character libraries, checkpoint management and combat undo remain outside v0.1. These exclusions are separate from the corrected defects above.
