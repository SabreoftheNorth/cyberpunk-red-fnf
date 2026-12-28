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
