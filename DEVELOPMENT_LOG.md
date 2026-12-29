# Development log and session handoff

## 2026-12-28 — Phase 1 accepted
Owner confirmed 1765 automated tests and all 24 final integrated manual checks. Earlier Phase 1.8.5 manual acceptance 20/20. No new code in Phase 1.9; acceptance and milestone documentation only. Git commit/tag/branch suggested but not independently confirmed. Next Phase 2.1 after orientation and plan approval.

### Milestone history (reported, not independently rerun)
- Phase 1.7.5 measurement interface: distance, path, visibility/attack overlay and panel; preview only. 1574 tests after measurement engine batch; later UI acceptance confirmed.
- Phase 1.8.1 history engine: 32 tests, cumulative 1606. Immutable before/after snapshots, grouped transactions, bounded history.
- Phase 1.8.2 store integration: 43 tests, cumulative 1649. Atomic editor change publication, history resets on mode/load, undo/redo.
- Phase 1.8.3 history UI: 26 tests, cumulative 1675; 28 manual checks. Keyboard shortcuts, stroke interruption handling, selection synchronization.
- Phase 1.8.4 templates: 42 tests, cumulative 1717. Owner corrected ContentSource `type` to `origin`; regression coverage added subsequently. Template layout only, fresh identities.
- Phase 1.8.5 files: 48 tests, cumulative 1765. Schema/domain validation, catalog checks, versioned JSON, file UI, confirmation and reset. 20 manual checks passed.
- Phase 1.9: 24 manual checks passed: preparation, tactical tools, history/reuse, workspace mode integration and desktop usability.

### Local verification commands
`git status --short --branch`, `git log -5 --oneline`, `git tag --list`, `npm run check`, `npm run dev`. Inspect package.json first. `npm run check` historically includes app/test typecheck, lint, Vitest and production build. Do not claim a new run until observed. Do not overwrite owner changes or recreate existing tags.

### Next-session preflight
Check actual branch, existing milestone docs, baseline test count and rulebook availability. Identify existing dice, initiative, turn, movement and action primitives before planning. Report differences from this handoff. Do not begin implementation without owner approval of Phase 2 plan.

### Ongoing log format
Append date, milestone, scope, files changed, rules/pages checked, decisions and rationale, automated commands/results, owner manual acceptance status, unresolved defects/limitations, next action. Keep historical entries; correct inaccurate claims explicitly. Record actual Git checkpoint only after verification.

## 2026-12-28 — Phase 2 Batch A implemented, owner acceptance pending

The owner approved the five-batch plan and authorized Batch A only. Work remains uncommitted on `phase-2-combat-execution` at HEAD `893ac77`. The preflight tree was clean. The Phase 1 branch tip `ace777c` contains template and file work after the existing tag at `0127da9`. No tag, dependency or housekeeping changes.

### Files and decisions

- Content in `src/content/core/index.ts` and `src/content/catalog.ts` adds 66 skills, ten Roles, eight armor types, three standard pistols and compatible basic ammunition alongside the warehouse fixture catalog.
- Domain changes cover `factories/combatant.ts`, `models/armor.ts`, `rules/character-sheet.ts`, `rules/index.ts` and the catalog, sheet, equipment and encounter validators. Reused the effective STAT and Skill Base resolvers. Duplicates receive independent equipment, injury and status identities and remapped references.
- Preparation changes cover `stores/encounter-store.ts`, the roster and deployment editors, EditorToolbar, TacticalWorkspace, AppHeader, CombatantRoster, RosterControls, FactionEditor, SheetIdentity, SheetSkills, SheetGear, SheetStatus, sheet-fields, presentation, inspector components and helpers, index.css and roster.css. A saved draft creates one editor change. Deployment and manual control remain separate from sheet entry.
- The two new suites are `tests/integration/domain/core-content.test.ts` and `tests/unit/stores/roster-editing.test.ts`. Updated PROJECT_CONTEXT, ROADMAP, RULES_REFERENCE, roster, inspector, effective STAT and skill base documentation. See [owner checklist](docs/phase-2-batch-a-acceptance.md).
- Verified printed Core pp. 72–73, 79–85, 94, 96–97, 128, 130–143, individual Role headings through 161, 170, 184–186, 341–342, 344–345, 350, 412 and 415. RULES_REFERENCE records the calculation decisions and application conventions. No character creation budgets, attack execution, house rules or automatic adjudication were added.

### Observed checks

- Preflight `npm run check` passed 1,765 tests across 55 files.
- Focused Vitest runs passed 33 catalog/equipment tests, 167 roster/editor/import tests, 56 inspector/presentation/UI tests and 26 new tests. These groups overlap. The first roster run had three failures from a case-sensitive expectation in a new test for the existing Luck error message. Corrected that assertion and reran successfully.
- An intermediate full Vitest run passed 1,786 tests. Final `npm run check` passed both TypeScript checks, Oxlint, **1,791/1,791 tests in 57 files**, and the production build. The existing Vite warning remains (854.86 kB minified JS). No warning configuration changes.
- Temporary local headless Brave smoke check at 1920×1080 exercised faction creation and assignment, both sheet modes, paired SP, equipment, status adjustments, NPC Base recalculation and modifier exclusion, duplication/removal, deployment, reserve, undo/redo and mode changes. Corrected a temporary browser label selector during the run. No browser tooling was installed.

### Boundaries and next step

Owner manual acceptance is pending. In-memory preparation only. Battlefield templates still exclude actors. Other gear can be recorded in notes. No automatic Role, injury, wound penalty, negative Humanity, equipment repair or timed-effect handling. The development encounter, initiative timeline and combat log remain previews. Stop here until the owner completes the checklist and explicitly authorizes Batch B.

## 2026-12-28 — Phase 2 Batch A accepted

Owner confirmed all 16 manual checks passed, specifically including armor penalties and SP stacking. No outstanding defects were reported. Updated the Batch A checklist, roster notes, project context and roadmap. Baseline rerun passed 1,791 tests across 57 files. Owner authorized a local Batch A commit and implementation of Batch B only. No Batch B commit or Batch C work authorized.

## 2026-12-28 — Phase 2 Batch B implemented, owner acceptance pending

Verified local Batch A checkpoint `9ba83a5` on `phase-2-combat-execution`. Git was clean immediately after the commit. The baseline rerun passed 1,791 tests in 57 files. Batch B remains uncommitted. No push, tag, dependency, PostScript or build-warning configuration changes.

### Changed files and decisions

- `src/domain/combat/contracts.ts` and `commands.ts` define strict typed inputs, injected services, a private draft, event sequencing, transaction and snapshot creation, and validation. `src/stores/encounter-store.ts` owns the session, command receipts and revision. Stale, invalid and out-of-phase requests leave the store unchanged. Changing editor history or replacing an encounter cannot silently replace a live session.
- `src/domain/combat/initiative.ts` and `lifecycle.ts` validate deployment, eligibility and Solo Initiative Reaction, retain each original score and reroll tied subgroups. Start, End turn, Pause, Resume, Complete and Abandon require owner input. The queue and selected actor remain independent. Extracted the existing deployment validator into `src/domain/validation/deployment.ts` and preserved the editor exports in `src/features/editor/deployment-editor.ts` so terrain and occupancy are rechecked before setup locks.
- `src/domain/combat/declarations.ts` and `checks.ts` stage fixed-DV and opposed checks through the existing sheet, modifier, LUCK, dice, enforcement and resolution helpers. The locked declaration binds both sides to one revision. Manual faces are validated before automatic draws. Success and failure both commit LUCK and consume approved one-use bonuses. Reports retain declarations and full overrides. `src/domain/models/combat-events.ts` adds optional override audit fields.
- UI changes in `src/app/TacticalWorkspace.tsx`, `src/components/layout/AppHeader.tsx`, `src/features/editor/WorkspaceModeSelector.tsx` and `src/features/initiative/InitiativeCard.tsx` distinguish preparation, fixture preview and live sessions. Added `CombatControls.tsx`, `CommandDialog.tsx`, `InitiativeDialog.tsx` and `CheckDialog.tsx` under `src/features/combat/`. Added `src/features/combat-log/session-log.ts` to project committed events through the existing filterable panel.
- New tests in `tests/integration/domain/combat-lifecycle.test.ts`, `combat-checks.test.ts` and `tests/integration/ui/session-log.test.ts` share `tests/integration/domain/combat-driver.ts`. Updated PROJECT_CONTEXT, ROADMAP, RULES_REFERENCE, the roster and toolbar notes, and the pipeline and enforcement docs. Added the [20-item owner checklist](docs/phase-2-batch-b-acceptance.md).

### Core and owner rulings

Rechecked printed Core pp. 126–130, 146, 168–169 and 186 locally. Reused Batch A calculations from pp. 79–80, 96, 184–185 and 412. The owner selected a single initiative d10 without LUCK or Skill Check criticals, repeated within tied groups with original scores preserved. The display counts three seconds per completed round. Checks are standalone adjudication. The owner identifies Action context, related successes, time spent and improved odds. Retry matching uses initiating actor and normalized task name. Strict blocks a retry without improvement, Assisted requires an explicit reason and Sandbox logs the policy exception. See RULES_REFERENCE for app guards and unsupported cases.

### Observed verification

- Focused Vitest runs passed 7 encounter-store tests, 8 initial lifecycle tests, 55 combined lifecycle and check tests, and 23 store and command tests after extracting deployment validation. The expanded focused run passed **102 tests across 6 files** for combat, log, deployment, pipeline and store behavior. These counts overlap.
- `npm run check` passed application and test TypeScript checks, Oxlint, **1,813/1,813 tests in 60 files** (22 new tests) and the production build. Vite still reports the existing chunk-size warning. The main minified JS chunk measured 909.46 kB. `git diff --check` passed.
- Local headless Brave smoke at 1920×1080 passed. The UI created and deployed Advanced and Quick NPC sheets, resolved a Solo tie and manual critical, awarded an opposed tie to the defender, logged an Assisted retry reason, reopened and cancelled pending checks, paused and resumed, completed three rounds at 00:09 and concluded with a negotiated outcome. A fresh battlefield cleared session state. A second setup used a synthetic preparation fixture to exercise automatic initiative and abandonment. During an intermediate rerun the temporary script read a separate Vite module instance and failed to find the LUCK field. Binding the script to the module URL already loaded by the page fixed the harness. The complete smoke sequence then passed. No browser tooling was installed.

### Remaining boundaries

Session history, locks and reports are in memory. Reloading loses them. Combat undo, durable restore and expanded log work remain deferred. No automatic turn selection, timed-effect expiration, general Role resolution, Death Saves, movement execution, turn Actions, weapon attacks or damage resolution. Unsupported deployed actors block preparation and require owner review. Manual acceptance remains pending. Stop here until the owner reviews Batch B and explicitly authorizes any commit or Batch C work.

## 2026-12-28 — Phase 2 Batch B accepted

The owner confirmed all 20 manual checks passed and authorized the local Batch B commit and Batch C implementation only. Updated the acceptance checklist, project context and roadmap. The pre-commit baseline rerun passed 1,813 tests across 60 files. No Batch C commit or Batch D work is authorized.

## 2026-12-29 — Phase 2 Batch C implemented, owner acceptance pending

Verified the accepted Batch B checkpoint `11a37a4` on `phase-2-combat-execution`. The previous session stopped after the domain work and partial UI integration. On resumption, 11 tracked files differed from Batch B and eight new files were present. These included the movement preview, viewport integration, Action dialogs, check bindings and 15 execution tests. CombatControls still lacked its movement prop, dialog wiring and interruption prompts. The log still used fallback labels. Preserved the in-progress work and finished those connections.

### Files and decisions

- `src/domain/combat/` adds `movement.ts`, `turn-actions.ts`, `execution.ts`, `tasks.ts` and `holds.ts`. Updated `contracts.ts`, `commands.ts`, `checks.ts` and `lifecycle.ts`. Extended `src/domain/models/actions.ts`, `combat-events.ts` and `src/domain/validation/schemas/actions.ts` for specialization, installment identity, supported targets and task events.
- `src/app/TacticalWorkspace.tsx`, `src/features/battlefield/BattlefieldScene.tsx` and `BattlefieldViewport.tsx` connect the existing canvas and path overlay. Combat UI changes include `CombatControls.tsx`, `CheckDialog.tsx`, `ActionDialogs.tsx`, `MovementControls.tsx`, `useMovementPlan.ts` and `turn-presentation.ts`. The existing `src/features/combat-log/session-log.ts` displays the new event types.
- `tests/integration/domain/combat-execution.test.ts` covers 20 movement, Action, interruption and boundary scenarios. Added one integration case to `tests/integration/ui/session-log.test.ts`. Updated project context, roadmap, rules reference, toolbar, roster and skill pipeline notes. Added the [20-item manual checklist](docs/phase-2-batch-c-acceptance.md).
- Rechecked printed Core pp. 127–128 and 168–169. Continued the Batch B check pipeline (pp. 128–130, 186). Run is available after at least one committed standard square and leaves the rest of that allowance available. Movement recomputes the route at commit. Holds lock trigger, action and target, support explicitly marked events at segment stops, and prompt at queue positions. The owner orders simultaneous holds. Missed installments require a logged retain or cancel ruling. See RULES_REFERENCE.md for the distinctions between Core mechanics, owner decisions and app restrictions.

### Verification

- On resume all 36 combat integration tests passed. TypeScript found the missing movement prop. After wiring the toolbar, Oxlint identified a test helper named like a React hook and a mixed component/hook module. Renamed the helper and split out the movement hook. The original 15 test cases and assertions were retained.
- Focused Vitest runs passed 37 combat/log tests, then 117 and finally **122 across six files** including pathfinding and spatial index. Counts overlap. Review corrected an inaccurate Run detail label and excluded zero-cost terrain from supported routes.
- Two temporary headless Brave runs on loopback Vite at 1920×1080 passed without uncaught browser exceptions. Used synthetic Warehouse preparation data with two and three actors. Exercised real canvas clicks, invalid and cancelled previews, segmented movement, Run, prone Get Up, queue and event holds, held opposed checks, LUCK, pause and resume, quick and multi-turn object and skill use, mandatory interruption decisions, hold expiry, conclusion and standalone checks. The expanded run covered the expiry warning, simultaneous triggers, forgoing and task cancellation. No browser tooling was installed. The local server was stopped afterward.
- Complete `npm run check` passed both TypeScript checks, Oxlint, **1,834/1,834 tests across 61 files** (1,813 baseline plus 21 new) and the production build. The existing Vite chunk warning remains, with 937.07 kB minified JS. No warning configuration changes. `git diff --check` passed.

### Boundaries

Ordinary movement only. Special traversal, elevation changes, hazards, automatic object effects, weapon attacks and damage remain outside this batch. Holds support quick Skill or Object use and Get Up. Combat sessions remain in memory. No persistence or Batch D changes, dependencies, tags, PostScript edits or Batch C commit. Stop for owner acceptance and explicit approval.

## 2026-12-29 — Phase 2 Batch C accepted

The owner confirmed all 20 manual checks passed with no outstanding defects. Updated the checklist, project context and roadmap. Verified the expected 32-file working tree against Batch B at `11a37a4`. The pre-commit Vitest rerun passed 1,834/1,834 tests in 61 files and `git diff --check` passed. Owner authorized a local Batch C commit and Batch D implementation only.

## 2026-12-29 — Phase 2 Batch D implemented, owner acceptance pending

Committed the accepted Batch C changes locally as `a5f1788` after the 1,834-test rerun and staged-file review. Verified a clean working tree immediately afterward. Batch D is uncommitted. Owner testing remains open in the [23-check acceptance guide](docs/phase-2-batch-d-acceptance.md).

### Changes and decisions

- `src/domain/combat/{contracts,commands,checks,execution,turn-actions,tasks,holds}.ts` and `src/domain/models/{combat-events,combat-log}.ts` preserve the committed transaction prefix across restore, continue sequence numbering and record LUCK balances, payment source, Run grant and the original held intent and trigger. No combat rule change. Rechecked printed Core pp. 126–130, 146, 168–169, 186 and 412 against the approved interpretations. No discrepancy identified.
- `src/features/combat-log/{session-log,log-presentation}.ts`, `CombatLogPanel.tsx`, `src/app/TacticalWorkspace.tsx` and `src/styles/layout.css` extend the existing panel with participant and round filters, ID search, an optional larger view, detailed calculations, rule pages and event context. Development messages remain explicitly isolated in the fixture preview.
- `src/services/persistence/{database,autosave,recovery-schema,recovery}.ts` and `src/stores/recovery-store.ts` implement [one rolling recovery save](docs/encounter-recovery.md). Dexie was installed and the service directory reserved. No database or tables had been defined. Added the recovery table, ordered writes, atomic comparison with the last good row, strict validation and read/write error handling. The payload stores one encounter plus its committed journal and reports. No prior map copies, editor history, uncommitted check, UI store or command replay. Battlefield template v1 and encounter JSON codecs remain unchanged.
- `src/main.tsx`, `src/components/layout/{AppHeader,RecoveryStatus}.tsx`, the combat CheckDialog, CombatControls and InitiativeDialog, and editor BattlefieldFileControls and NewBattlefieldDialog expose save and recovery state, exclusions and replacement warnings. Updated project context, roadmap, rules, domain, toolbar and roster documentation.
- Added `tests/integration/persistence/{autosave,recovery}.test.ts` and extended `tests/integration/ui/session-log.test.ts`. Added 19 persistence and 3 log cases. Covered incomplete strokes, pending declarations and holds, failed and delayed storage, retries, ordering, competing writers, invalid records, lifecycle, equipment, HP, status, tasks, Action balances, opposed and critical rolls, LUCK, transaction filters and repeated recovery.

### Verification

- Overlapping focused Vitest runs passed 50 combat/log/recovery tests, 15 persistence tests, 58 combined tests and finally 24 persistence/log tests. Corrected a readonly test input caught by TypeScript. Complete `npm run check` passed both TypeScript projects, Oxlint, **1,856/1,856 tests across 63 files** and production build. All 1,834 baseline cases retained. Vite still warns about the minified JS chunk at 1,055.58 kB (318.84 kB gzip). No dependency, tag or warning configuration changes.
- Two isolated headless Brave runs against loopback Vite at 1920 × 1080 used disposable Warehouse preparation data, real controls, canvas moves, IndexedDB and full page reloads. Compared encounter, revision, journal and reports after preparation, partial initiative, round start, spent Run, triggered hold, paused interruption, task progress, unrolled opposed interruption, committed opposed check and conclusion. The draft test matched the preceding stable revision. Verified log filters, Results, task decisions, expiry, active play after restore and damaged-row fallback. The final run also verified the enlarged panel, two actual tabs racing to replace the same save and a forced IndexedDB transaction abort followed by reload of the last good row. No uncaught browser exceptions. No owner checks marked complete.

### Limits and stop point

Local storage depends on browser profile, origin, quota and retention. Wait for Saved before leaving. The journal grows with the encounter. Invalid or newer data blocks replacement. In-memory play continues, with no automatic migration or merge. Earlier combat and editor limitations remain. No Phase 5 libraries, checkpoints or combat undo, no attack or damage execution, and no Batch E work. Await explicit owner approval before committing Batch D or beginning Batch E.

## 2026-12-29 — Phase 2 Batch D accepted

The owner confirmed 23/23 manual checks passed with no outstanding defects. Reviewed the 39 Batch D files against `a5f1788`. The pre-commit rerun passed all 1,856 tests across 63 files. Updated the checklist, context and roadmap. The owner authorized the local Batch D commit and Batch E verification only.

<a id="phase-2-batch-e"></a>
## 2026-12-29 — Batch E integrated verification

Reviewed the 39 accepted Batch D files and reran 1,856/1,856 tests across 63 files before committing locally at `fdb5231`. Verified a clean tree immediately afterward. The owner subsequently passed all 13 [final checks](docs/phase-2-final-acceptance.md).

### Findings and changes

- Reproduced an integrity defect using a restarted injected ID generator. After recovery, the active history validator only sees the new suffix. A command could publish a reused archived transaction ID, causing the next recovery validation to reject the journal. This was a synthetic collision test. No random UUID collision was observed during normal play.
- Updated `src/domain/combat/commands.ts` to reserve prior transaction, snapshot and event IDs from both history segments and reject blank or reused IDs during command construction. The failed command leaves the published state unchanged. Existing command ordering, dice rules and owner decisions are preserved.
- Added five cases in `tests/integration/phase-two.test.ts`. Two cover integrated preparation, sheet and deployment history, template v1 and encounter serialization, geometry, deterministic combat and restoration. Three inject archived transaction, event and snapshot ID collisions. An initial test assumed the template envelope used `schemaVersion`. Inspection confirmed the existing field is `formatVersion`. Corrected the assertion without changing either codec.
- Updated project context, roadmap, rules reference, development log and final acceptance guide. No dependency, tag, PostScript, warning configuration or later-phase changes.

### Integrated evidence

| Area | Observed result |
|---|---|
| Domain and commands | Reviewed pure domain imports and command validation. No React, Zustand, Konva, Dexie or browser storage dependency found in domain logic. Stale and duplicate resolutions left store identity intact. Earlier drafts, turns and LUCK balances remained unchanged. |
| Preparation and compatibility | Edited factions and advanced/quick sheets, deployed actors, undid and redid deployment. Verified HP 40, worn Medium Armorjack, effective REF 6 and MOVE 5, directed factions, preserved encounter JSON before combat and after conclusion. Template v1 produced a fresh map with empty roster and factions. |
| Dice and resources | Injected 10 and 1 for initiative and 10, 2 and 4 for opposed dice. Observed initiative 16 and 7, one square spent, opposed totals 19 and 16, LUCK 5 to 4 and exactly one spent Action. A stale resolve consumed no dice. Recovery and conclusion used no additional rolls and retained contiguous event sequences. |
| Rule review | Rechecked printed Core pp. 79–80, 96, 126–130, 146, 168–169, 184–186 and 412. No new mechanical discrepancy identified in the reviewed paths. Owner adjudication and application conventions remain documented separately in RULES_REFERENCE.md. |
| Automated checks | Focused run passed 70/70 across seven files. Complete `npm run check` passed both TypeScript projects, Oxlint, 1,861/1,861 tests across 64 files and Vite build. Baseline 1,856 plus five new tests. Existing chunk warning remains at 1,055.85 kB minified JS, 318.93 kB gzip. |

### Browser smoke testing

Used loopback Vite, headless Brave at 1920 × 1080 and isolated disposable profiles. Seeded synthetic Warehouse preparation through the store, edited a roster name, exercised undo/redo and round-tripped template data through the file helpers. Used actual toolbar controls, dialogs and canvas clicks for measurements and combat. This does not exercise every form or the OS file picker.

- Distance, movement path and sight left the revision unchanged. The open diagonal measured 2 m/yd on grid, 2.83 m/yd straight and cost one square. An intermediate automation repeat clicked an adjacent square during panel resizing. After allowing layout to settle the post-fix run passed the intended coordinates. No production layout change was made.
- Compared encounter, revision, transactions and reports at ten reload points from preparation through partial initiative, round start, Run, triggered and paused holds, task progress, an unrolled held check, opposed resolution and conclusion. The unrolled draft returned to the preceding committed interruption.
- Exercised Get Up, segmented movement, manual object rulings, quick and long Skill Actions, retention, expiry, results and log filters. Verified conflict handling in two tabs, transaction abort preserving the last save and rejection of a damaged row with in-memory play. The final run passed without uncaught browser exceptions.

### Limitations and readiness

Archive identity checking scans history per command. The active session retains per-command snapshots until reload. Recovery stores one current encounter plus its growing journal. Long-session latency, storage quota and additional browsers have not been benchmarked. The single-origin rolling save has no merge or migration UI. The existing bundle warning remains. Special movement and automated object effects remain outside the current scope.

The command, resource, geometry, event and recovery boundaries are suitable for Phase 3 planning after owner acceptance. Future event variants must extend the strict recovery schema and consistency checks together with the log. Verify weapon rules against the local Core before any future implementation. No attack execution, damage, advanced systems or Phase 5 features were introduced.

## 2026-12-29 — Phase 2 officially accepted

The owner confirmed all 13 final integrated checks passed. Updated the acceptance record, project context and roadmap. The closure rerun of `npm run check` passed both TypeScript projects, Oxlint, 1,861/1,861 tests across 64 files and the production build. The existing Vite chunk-size warning remains.

The annotated tag `phase-2-complete` marks the accepted commit on `phase-2-combat-execution`. The local branch `phase-3-weapon-resolution` starts at that checkpoint. No Phase 3 planning or implementation is authorized.

## 2026-12-29 — Phase 3 Batch A · Equipment preparation

Resumed on clean `phase-3-weapon-resolution` at `9029bbfd1b3f5f169f50a7d63706118cf401ba5c`, matching the peeled `phase-2-complete` tag. The owner approved the eight-batch roadmap and [nine decisions](RULES_REFERENCE.md#phase-3--owner-decisions-and-core-references) covering basic mortality, catalog scope, distance, Held Attacks, reload accounting, cover, reactive Evasion, overlapping injuries and quality. Authorization covers A only.

- Extended `src/content/catalog.ts` and `src/content/core/{index,ranges}.ts` for eight firearms, five basic ammunition types, four melee classes with explicit 1H/2H designs, quality prices and eight inclusive bands per single-shot table. Verified printed Core pp. 170–176, 340–345.
- Added `src/domain/rules/weapon-preparation.ts` and extended catalog and equipment validation. Existing factories, IDs, schema, training fixtures and encounter history remain in service.
- Updated `SheetGear` and inspector `CombatantEquipment` with shared `WeaponSummary`. Added `tests/integration/phase-three-catalog.test.ts`. Updated context, roadmap, rules, domain model and recovery documentation and the owner checklist.
- Focused checks passed for the existing catalog and Phase 2 integration suites (10 tests) and the initial 16 new tests. Added quality price coverage and effective BODY assertions before the full run. `npm run check` passed both TypeScript projects, Oxlint, 1,878 tests in 65 files (1,861 baseline plus 17), and the Vite build. The existing chunk-size warning remains.
- Isolated headless Brave at 1920 × 1080 used store calls for map setup, mode and deployment, then rendered controls for Quick NPC gear, hand conflicts, prices, range details, reserve ammunition and initiative. Verified the character after an actual preparation reload and the complete active encounter after a second reload. No attack or reload option appeared in Actions. An intermediate harness run failed to reach the editor after hot updates. A fresh Vite server passed the complete scenario.
- Attack execution and runtime quality remain disabled. Confirm malfunction ammunition timing before applying an interpretation. Overlapping-injury execution and deterministic tests belong to F. No schema migration, dependencies, tags or warning changes. [Owner acceptance](docs/phase-3-batch-a-acceptance.md) pending. Stop before commit and Batch B.

## Phase 3 Batch A accepted

Owner confirmed all 12 checks passed and authorized a local Batch A commit and Batch B implementation only. Inspected the 17 scoped files against the Phase 2 checkpoint, verified clean whitespace and reran `npm run test` before committing. All 1,878 tests across 65 files passed.

## 2026-12-29 — Phase 3 Batch B · Runtime weapon handling and ammunition

Batch A was accepted after 12/12 owner checks. Committed locally as `648ef0ef138a9e341f4048f1ebbff00a161ed064` on `phase-3-weapon-resolution`. The tree was clean immediately afterward. Batch B is uncommitted and [owner acceptance](docs/phase-3-batch-b-acceptance.md) remains pending.

- Extended combat contracts, execution and commands, added `src/domain/combat/weapons.ts`, and updated action, weapon and event models and validation. Reviewed Core pp. 128, 168–171, 176, 342, 344. The [rules record](RULES_REFERENCE.md#phase-3-batch-b--runtime-handling-2026-12-29) distinguishes official costs and owner rulings. Each draw confirms access and selects its legal grip. Drop preserves the instance at its square with pickup deferred. Reload and clearing require a held weapon and no spare hand. Reject unchanged reloads and allow loading a malfunctioned weapon without clearing it.
- Added `WeaponDialog` to live combat controls, a preparation-only existing malfunction flag in `SheetGear`, and inspector ground status. Extended `session-log.ts`, recovery schema and journal checks for equipment transactions, reserve deltas, positions and paid Actions. Updated project context, roadmap, domain model, recovery, toolbar and rules documentation.
- Added 29 cases in `tests/integration/domain/weapon-handling.test.ts`. The first ten command cases passed. Three subsequent recovery tests identified key ordering differences for dropped positions. Normalizing the validation copy through the strict weapon schema fixed all three. The focused weapon, recovery and catalog suites passed 56/56. Complete `npm run check` passed both TypeScript projects, Oxlint, 1,907/1,907 tests across 66 files and the production build. All 1,878 baseline tests remain. The existing Vite chunk-size warning remains.
- Isolated headless Brave at 1920 × 1080 used store calls for map, mode and deployment and the rendered controls for preparation, initiative, draw, partial reload, malfunction clearing, stow, free draw and confirmed drop. Compared entire encounters after four actual IndexedDB reloads during preparation and after each paid Action sequence. Repeated the complete scenario successfully after final journal checks. No attack control was enabled.
- Ground items are recorded in the original inventory and displayed by coordinate, without pickup or a map token. Quality triggers, ammunition expenditure on shots, damage and targeting are deferred. No dependency, tag or build configuration changes. Stop pending owner acceptance and authorization for a Batch B commit or Batch C.

## Phase 3 Batch B accepted

The owner confirmed 12/12 manual checks passed. Verified the 26 scoped changes on `phase-3-weapon-resolution` and reran `npm run test` before the local commit. All 1,907 tests in 66 files passed. Authorization extends through Batch C implementation only.

## 2026-12-29 — Phase 3 Batch C · Authoritative targeting and attack declarations

Batch B committed locally at `0c3b496bd3af9fa717ca2808622ed6e9de68a34f` after 12/12 manual checks and 1,907 passing tests. The working tree was clean immediately afterward. Batch C remains uncommitted with [owner verification](docs/phase-3-batch-c-acceptance.md) pending.

- Added combat targeting and declaration modules, shared range lookup and catalog access. Extended command contracts, dispatch, lifecycle typing and event definitions. Reviewed the local Core, especially printed pp. 126, 130, 168–173, 175–176, 182–183 and 342. Preserved the original nine decisions and Batch B handling rulings. The three additional owner decisions cover edge endpoints, both obstruction channels and the cancelable unrolled lock. See [rules](RULES_REFERENCE.md#phase-3-batch-c--direct-attack-declarations).
- Added AttackDialog and integrated CombatControls, RecoveryStatus and sessionLog. Extended strict recovery event schemas and cancellation history validation. Updated project context, roadmap, rules, domain model, toolbar, recovery and acceptance records.
- Added 31 tests in `tests/integration/domain/attack-declaration.test.ts`. Initial fixture assumptions about NPC LUCK and initiative ties caused three failures. Explicitly enabled the defender pool and removed the unintended initiative tie. No rule change was needed. All 87 focused declaration, weapon handling, recovery and catalog tests passed. Full `npm run check` passed both TypeScript projects, Oxlint, all 1,938 tests across 67 files and the production build. The 1,907 baseline tests and existing Vite chunk-size warning remain.
- Isolated 1920 × 1080 headless Brave used store calls for battlefield setup, wall placement, mode and deployment. Rendered controls prepared three NPCs, recorded manual initiative, blocked an obscured target, locked an eligible ranged Evasion with separate LUCK amounts and reopened the pending declaration. A real reload restored the exact preceding encounter. Locked and cancelled wall and diagonal melee declarations, then reloaded again and verified encounter equality and recovered log. Repeated successfully after final recovery checks.
- No confirmed production regression. Edge and corner cases have automated coverage. A trace missing an oblique target edge is explicitly blocked. The standard editor places cell sections. Historical validation currently assumes static cover. Attack execution, damage, ablation, injury, mortality and later batches remain disabled. No commit or Batch D work without explicit authorization.

## Phase 3 Batch C accepted

Owner confirmed 12/12 checks passed and authorized the local Batch C commit and Batch D only. Inspected the 24 scoped files and verified all 1,938 tests in 67 files with `npm run test` before committing.

## 2026-12-29 — Phase 3 Batch D · Ranged combat, damage, armor and ROF

The accepted Batch C commit is `3136943e7a8ed08f25d0b5fa150e40ac4ae9c38a` on `phase-3-weapon-resolution`. The tree was clean after the local commit. Batch D is implemented locally and [owner acceptance](docs/phase-3-batch-d-acceptance.md) is pending.

- Added ranged command logic and step records in `src/domain/combat/ranged.ts` and `src/domain/models/ranged.ts`. Extended attack declaration capacity checks, command contracts, dispatch, lifecycle, combat events, encounter state and validation. Rechecked the local Core printed pp. 130, 169–173, 184–187 and 342. See [rules and owner rulings](RULES_REFERENCE.md#phase-3-batch-d--single-shots-against-combatants). The initial Poor 1 pays and compares normally. A hit requires damage before any other play. Ordinary damage commits before deferred injury or mortality processing. Suspension allows confirmed abandonment.
- Updated live controls, attack and damage dialogs, shared dice inputs, end-turn and equipment text, and log calculations. Extended recovery v1 schema and historical validation for paid shots, damage, forfeiture, interleaved LUCK and weapon handling, initial eligibility, HP, SP and interrupted turns. Encounter JSON and battlefield template versions are unchanged. Updated context, roadmap, domain, toolbar, recovery, rules and acceptance documentation.
- Added 41 deterministic cases in `tests/integration/domain/ranged.test.ts` and exposed state restoration in the combat test driver. The first focused run exposed a mistyped Leathers catalog key, an unintended initiative tie from Metalgear and unfinished participant filtering. Corrected the fixtures and wired both new events into the log. Shared form parsing moved to a utility for Fast Refresh. Removed stale equipment messages about disabled attacks. No accepted gameplay ruling changed.
- Focused ranged, declaration, handling, catalog and recovery tests passed 128/128. Final `npm run check` passed application and test TypeScript checks, Oxlint, 1,979/1,979 tests across 68 files and production build. All 1,938 baseline tests remain. The existing Vite chunk-size warning remains unchanged.
- Two isolated headless Brave scenarios at 1920 × 1080 used store setup for map, mode, obstacle and deployment and rendered controls for sheets, initiative, defense, LUCK, fire, damage and abandonment. Verified full encounter equality after seven actual IndexedDB reloads across the two final runs. Opposed critical success restored pending damage and paid balances, then remaining ROF after damage. A second shot suspended at −9 HP with both flags and recovered after abandonment. An Excellent pistol hit 14 vs DV 13. Damage 15 reduced HP 10 → 6 and body SP 11/4 → 10/3. The next shot tied at 13 and missed with the Action spent. A browser helper initially failed to find dynamically numbered d6 fields and reruns after hot updates had stale store imports. Indexed inputs and a fresh Vite process fixed those harness issues.
- Only ordinary single-shot firearms against combatants resolve. Melee and cover remain declaration only. Injury effects, bonus damage, mortality and Held Attacks are deferred. Recovery depends on the last successful local write. No dependency, tag or build configuration changes. Stop before a Batch D commit or Batch E until explicitly authorized.

## Phase 3 Batch D accepted

Owner confirmed all 12 checks passed and committed Batch D manually as `a80ce6fb1ace007091b337b9d54e701a7e052e1d`. Verified a clean phase-3-weapon-resolution tree at that commit and reran all 1,979 tests across 68 files successfully. Batch E only is authorized.

## Phase 3 Batch E · Melee and destructible cover

Implemented locally after the accepted Batch D checkpoint. [Owner acceptance](docs/phase-3-batch-e-acceptance.md) passed 12/12.

- Verified local printed pp. 175–176 and 182–183 against the existing catalog and reviewed the shared rulings on pp. 130, 169, 172–173, 184–187 and 342. No new mechanical interpretation was required. The p. 175 worked example establishes effective SP 6 from SP 11. Section destruction loses excess damage. Stationary melee against cover remains gated.
- Extended combat contracts, command routing, lifecycle typing, attack and event models, combat validation and the existing ranged pipeline. Added dedicated strike and fire-cover operations, shared ROF and melee damage, section HP changes and historical validation on an isolated map. Updated attack and equipment dialogs, live log, recovery schemas, architecture, rules, roadmap and acceptance documentation.
- Added 17 deterministic cases in `tests/integration/domain/melee-cover.test.ts`. The first pass showed an unformatted cover event. Added the destruction and excess breakdown. Focused coverage passed 96/96 before three further breach, movement and tampering cases. All 17 new cases passed together. Complete `npm run check` passed both TypeScript projects, Oxlint, 1,996/1,996 tests across 69 files and production build. Retained all 1,979 baseline tests and the existing Vite chunk-size warning.
- Isolated 1920 × 1080 headless Brave used a synthetic warehouse setup and manual initiative commands through the store. Rendered controls resolved a diagonal Medium melee hit, SP 11 → 10 with HP 35 → 34, and a Heavy Pistol follow-up destroying a weakened section. Compared the entire encounter across four actual IndexedDB reloads before and after both damage steps. Two sixes on cover did not suspend play.
- Validation now copies battlefield geometry and checks the journal on save and restore. Large histories may cost more. No dependency, tag, template version or build configuration changes. No Batch F processing, Held Attacks, shields or unarmed attacks. Stop before commit or further implementation.

## Phase 3 Batch E accepted

Owner confirmed 12/12 manual checks. Verified the 24 scoped changes against a80ce6f and reran all 1,996 tests in 69 files successfully before the local commit `aa5fc599dd2e9e33d5236c1b282c5706ceb62353`. Authorization extends through Batch F only.

## 2026-12-29 — Phase 3 Batch F · Essential injury, wound and mortality consequences

Implemented locally on `aa5fc59`. [13 manual checks](docs/phase-3-batch-f-acceptance.md) passed owner acceptance.

- Verified local printed pp. 186–188 and 220–223. See [mechanics and rulings](RULES_REFERENCE.md#phase-3-batch-f--body-injuries-mortality-and-stabilization). The owner gated melee when dodging is impossible, retained ranged DV, chose manual limb sides, whole-weapon release and grip-specific penalties, required adjacent clear access or self-care and improved chances on retries, and retained initiative slots with explicit turn endings and round-boundary waking.
- Added `domain/rules/trauma.ts`, `domain/models/medical.ts` and `domain/combat/medical.ts`. Extended the existing combat, sheet, event, validator and recovery code. Connected the medical dialog, check and attack dialogs, toolbar, combatant inspector and live log. Updated architecture, recovery, rules, roadmap and project context.
- Both injury triggers use the pre-hit state. The already-mortal penalty is independent of injury-specific base penalties. A committed sum survives an interrupted limb choice. The recovery projection verifies forced drops, injury order, timed effects, medical checks and Action costs without touching live state. Focused testing exposed a positive-only pre-hit HP constraint in recovery. Signed HP now works for repeated character hits. Section HP validation remains unchanged.
- Added 31 deterministic cases in `tests/integration/domain/medical.test.ts`. Focused attack, cover, lifecycle and recovery regressions passed 79/79. The final focused medical run passed 31/31. Complete `npm run check` passed both TypeScript projects, Oxlint, 2,027/2,027 tests in 70 files and production build. All 1,996 baseline cases remain. Existing Vite chunk warning unchanged.
- Headless Brave at 1920 × 1080 used an isolated profile with a synthetic warehouse encounter and initiative dispatched through the store. Rendered controls resolved a Medium melee strike, double sixes, right arm loss, weapon release, Death Save and self-stabilization. Compared full encounter equality across six IndexedDB reloads, including the committed roll before side choice and pending save. A repeat harness run after development hot reload landed in the preview. Restarting Vite and repeating with a clean profile passed all six checks.
- Existing pre-combat eligibility remains. No fallback for a fully exhausted injury table. Recovery depends on a successful local write and journal validation grows with encounter length. No new dependency, tag, template version or warning configuration. Head injuries, advanced treatment and Held Attacks remain deferred. Stop for owner acceptance and explicit authorization before committing Batch F or starting Batch G.

## Phase 3 Batch F accepted

Owner accepted all 13 checks. Reverified 2,027 tests across 70 files on the scoped changes against aa5fc59. Local commit and Batch G only authorized.

## 2026-12-29 — Phase 3 Batch G · Held Attacks and interrupted combat

Batch F was committed locally as `f09568a48fbe0f5a79018fc79cb440b5b72c8477` after 2,027/2,027 tests. The owner passed [12 manual checks](docs/phase-3-batch-g-acceptance.md) and committed Batch G as `b99bba508b48ca18a79a778d51d62f205b2f05bd`.

- Checked printed Core pp. 127 and 168–170 on timing, triggers, expiration and ROF. Preserved the existing attack and medical rules. Recorded [three additional rulings](RULES_REFERENCE.md#phase-3-batch-g--held-attacks) on reservation legality, independent MOVE caps and next-turn mortality.
- Added `domain/combat/held-attack.ts`. Extended Hold, command routing, declaration, attack payment, medical attribution, lifecycle, models, validation and the recovery projection. Connected action dialogs, attacks, medical steps, controls, labels and the live log. The holder uses a separate Action budget. Explicit resume closes a spent reservation. Unused capacity may be forfeited. Existing attack resolution handles each strike.
- Integration exposed assumptions that the attacker always owns the current slot and both movement pools always have identical grants. Spinal Injury now uses the interrupted slot for timing while crediting the holder. Standard and Run each preserve spent movement under a reduced MOVE. Recovery verifies both independently.
- Existing focused combat, medical and ranged checks passed 92/92. Added 15 deterministic cases in `tests/integration/domain/held-attack.test.ts`, passing 15/15. Complete `npm run check` passed both TypeScript projects, Oxlint, 2,042/2,042 tests across 71 files and the production build. Existing Vite chunk warning retained.
- Isolated headless Brave at 1920 × 1080 used a synthetic warehouse encounter and initiative via the store. Rendered controls reserved both weapons, triggered at the next slot, struck with a Medium melee weapon, applied double sixes, arm loss and mortality, fired the held pistol and resumed. Seven IndexedDB reloads matched the full encounter, including paid damage, committed injury roll, split capacity and completed reservation. The interrupted Action remained available.
- Event triggers are owner-marked between committed steps. No nested play during a held interruption. Recovery still depends on the last successful local write. No dependency, template version, build configuration or tag changes. No Batch H work.

## 2026-12-30 — Phase 3 Batch H · Integrated verification and stabilization

Verified the clean manually committed Batch G checkpoint `b99bba508b48ca18a79a778d51d62f205b2f05bd` on phase-3-weapon-resolution. All 2,042 baseline tests passed in 71 files. Updated the Batch G acceptance record after the owner confirmed 12/12.

- Reproduced recovery rejection after moving onto destroyed cover, acceptance of altered Assisted and Sandbox audit reasons, and acceptance of inconsistent route, movement balance and Run grant data. Updated domain deployment, movement and declarations plus recovery and its schema. Reused live blocking, route selection and check authorization. Reviewed printed Core pp. 130 and 182. No new interpretation.
- Added ten deterministic cases in `tests/integration/domain/phase-three.test.ts`. Focused recovery, medical, interruption and new integration checks passed 66/66. Corrected a nullable balance assignment in the regression fixture. After resumption the complete npm run check passed TypeScript, Oxlint, 2,052/2,052 automated tests across 72 files and production build with the existing chunk-size warning.
- The temporary browser harness was rebuilt after interruption. Fixed its completed-turn diagnostic and confirmed a null final turn. An isolated Brave run at 1920 × 1080 matched complete encounter state across 17 IndexedDB reloads through conclusion, including the destroyed-cover position and partial reload.
- Updated roadmap, context, rules, recovery documentation, [milestone report](docs/phase-3-milestone.md) and [final owner checklist](docs/phase-3-final-acceptance.md). Remaining risks include history-dependent validation cost and reliance on a successful single-slot write. No dependency, format version or warning configuration change. Batch H implementation and tests were committed in `d968b5e`.

## 2026-12-30 — Phase 3 accepted · v0.1 Basic Playable Release

The owner passed all 14 final checks and approved local release. The working tree was clean at `d968b5eb2869d1775a5bd791d9afb2327e270dfc`. The release run of `npm run check` passed TypeScript, Oxlint, 2,052/2,052 tests in 72 files and the production build. The existing Vite chunk warning remains. Both local tag names were unused. The final documentation commit is the target of `phase-3-complete` and `v0.1.0`.

Updated the acceptance checklist, milestone report, project context and roadmap. The [release assessment](docs/phase-3-milestone.md) records the approved interpretations, one-slot local recovery, validation cost and deferred features. No gameplay or dependency changes. No push or Phase 4 work.
