# Project context — Cyberpunk RED: Friday Night Firefight Companion

Handoff date: 2026-12-28. Owner works on Linux, repository `~/Documents/Projects/cyberpunk-red-fnf`. This is an unofficial personal companion for solo Cyberpunk RED tabletop campaigns. It is not a video-game adaptation or a replacement for the rulebook. The owner wants book-accurate tactical combat with less bookkeeping, not automated storytelling or an XCOM clone.

## Product vision
Prepare reusable maps, create combatants, deploy them, roll initiative, execute legal turns and attacks, track HP/SP/ammunition/injuries/statuses, and preserve encounters locally. Support manual dice and automatic dice, manual control of every actor, transparent calculations, reversible/checkpointed state where appropriate, and modular content. Intended desktop workspace: initiative/round/time at top, roster left, battlefield center, inspector right, actions below, collapsible combat log. Dark cyberpunk visual language with cyan friendly, red hostile and amber primary accents. Owner uses 1920x1080 desktop display. UI inspiration from classic Fallout and XCOM is purely visual/interaction-oriented.

Campaign motivation: Cyberpunk: Edgerunners — The Kiji Connection, set in 2045, starring Vilde Østenstad, a former Arasaka Kiji netrunner, and Luna Zamora. Corporate espionage is the narrative focus. Campaign characters in development fixtures are synthetic test data, not authoritative sheets. Vilde's custom cyberdeck/quickhack/Sandevistan combination is a campaign house rule, not a general RED rule; defer implementation until approved expansion work. Do not hardcode campaign characters or story into the engine.

## Technical architecture
React + TypeScript + Vite; Tailwind CSS; React Konva/Konva canvas; Zustand stores; Zod schemas; Vitest; Dexie/IndexedDB for local encounter recovery; PWA later. Fonts Inter, Rajdhani, JetBrains Mono. Modular monolith: domain models, factories, validation, serialization, rules and geometry; application commands/history; UI features and stores; content and persistence boundaries. Verify exact paths and versions locally. No backend/account requirement for core functionality.

- `src/domain/models`: typed encounter, battlefield, combatant, equipment, factions, combat state, history and content identities.
- `src/domain/factories`: creation of encounters, battlefields, objects, cover, templates and instances; shared identity/context/metadata helpers. Use fresh instance IDs and avoid sharing mutable inventory between actors.
- `src/domain/validation`: structural Zod schemas and semantic validators; catalog index for reference checking. ContentSource uses `origin`, NOT `type`. Custom battlefield source is `{ origin: "custom", packId: "user-battlefields" }`.
- `src/domain/serialization`: versioned encounter and battlefield JSON. Separate reusable template from live encounter save. Never treat a template as a complete combat checkpoint.
- `src/domain/geometry`: grid distance, spatial index, line tracing, pathfinding. Geometry is advisory until explicitly connected to rules.
- `src/domain/fixtures`: WAREHOUSE_CONTENT and warehouse/combat state fixtures. Limited development catalog, not a comprehensive official equipment library.
- `src/features/editor`: battlefield creation, terrain/object/deployment editors and palettes, grouped brush transactions, history, template extraction and instantiation, file controls.
- `src/features/battlefield`: viewport, camera, scene, toolbar, measurement session/overlay/panel.
- `src/stores`: encounter, editor and UI state. Keep UI selection/camera separate from domain state. Editor history separate from combat history.
- `tests/unit`: domain, feature/editor and store tests. Existing tests are regression contracts, not proof of complete rule coverage.

## Current implementation

**2026-12-28 update** — Phase 2 Batch A was accepted by the owner (16/16 manual checks, 1,791 tests). Start a new battlefield in Edit Mode to access the roster sheet controls. Batch A is committed locally at `9ba83a5`. Batch B implements commands, standalone Skill Checks, initiative and lifecycle in memory. Automated checks passed (1,813 tests). [Manual acceptance](docs/phase-2-batch-b-acceptance.md) passed 20/20. The owner approved a local Batch B commit and Batch C implementation only.

Deploy participants and switch to Combat Mode. Prepare initiative locks the editor for the lifetime of the session. The Warehouse fixture remains a preview. Live commands use `dispatchCombat(expectedRevision, command)` and a separate combat history. Closing an encounter permits starting a new battlefield. Since Batch D, reload restores the last successfully saved revision on this origin. See DEVELOPMENT_LOG.md and RULES_REFERENCE.md for implementation details and scope.

**2026-12-29 update** — Batch B was committed locally at `11a37a4`. Batch C adds committed movement segments, Get Up, Run, Held Actions and quick or multi-turn Skill and Object Actions. Use the live toolbar in a fresh encounter. Actions → Use a Skill spends the active participant's Action upon resolution. Skill Check remains standalone adjudication. Object effects and event triggers require owner input. The full check passed 1,834 tests. [Batch C owner acceptance](docs/phase-2-batch-c-acceptance.md) passed 20/20. The owner approved a local Batch C commit and Batch D implementation only.

**2026-12-29 · Batch D** — Batch C is committed locally at `a5f1788`. The live log now includes recorded calculations, Action costs, LUCK, rule and transaction details, and participant and round filtering. [Local recovery](docs/encounter-recovery.md) uses one validated Dexie save. Wait for **Saved** before closing. Unrolled checks and unfinished edits stay in memory. Read and write failures allow in-memory play. The complete check passed 1,856 tests. [Batch D owner checks](docs/phase-2-batch-d-acceptance.md) passed 23/23. The owner authorized a local Batch D commit and Batch E verification only.

**2026-12-29 · Batch E** — Batch D passed all 23 owner checks and is committed locally at `fdb5231`. Integrated verification passed 1,861 tests and a 1920 × 1080 browser run. Command IDs are checked against the restored journal as well as the live history. See the [verification report](DEVELOPMENT_LOG.md#phase-2-batch-e) and [13 final owner checks](docs/phase-2-final-acceptance.md). The owner confirmed 13/13 final checks and officially accepted Phase 2. The local checkpoint is `phase-2-complete`. The branch `phase-3-weapon-resolution` starts at the same commit. The accepted commit is `9029bbfd1b3f5f169f50a7d63706118cf401ba5c`.

### Phase 3 · Batch A accepted

The owner approved [eight batches](ROADMAP.md#phase-3--weapon-combat-basic-playable-v01-target) and [nine decisions](RULES_REFERENCE.md#phase-3--owner-decisions-and-core-references). All 12 Batch A checks passed. The equipment editor and inspector now cover standard non-explosive single-shot firearms, basic bullets and slugs, explicit melee designs, quality prices and printed DV bands. Active selection remains independent of hand assignments. Existing encounter and recovery formats and template v1 are preserved. No attack, reload, malfunction, injury or other runtime command was added. See [manual checks](docs/phase-3-batch-a-acceptance.md). The owner authorized the Batch A commit and Batch B implementation only.

### Phase 3 · Batch B accepted

Batch A is committed locally at `648ef0e`. Open **Weapons** during an uninterrupted active turn. Each free draw needs explicit accessibility confirmation and an available grip. Selection and dropping are free. Stowing, reloading or clearing an existing malfunction spends the Action. The owner approved legal holding without a spare hand, reloading during a malfunction, rejecting no-change reloads and leaving drops at their square without pickup. Record existing malfunctions during preparation. The Equipment log and recovery v1 retain the authoritative changes. See [rules](RULES_REFERENCE.md#phase-3-batch-b--runtime-handling-2026-12-29) and [owner checklist](docs/phase-3-batch-b-acceptance.md).

The full check passed 1,907 tests across 66 files. Attacks, targeting and attack-triggered malfunctions remain disabled. Confirm malfunction shot accounting before that later implementation. The owner confirmed all 12 Batch B checks and authorized the local Batch B commit and Batch C only.

### Phase 3 · Batch C accepted

Batch B was committed locally as `0c3b496`. The live Declare attack dialog and authoritative commands support ordinary unrolled declarations against another deployed combatant or an intact ranged cover section. The owner confirmed clear sight and attack lines, edge targeting to the far adjoining square with tracing stopped at the edge, and an in-memory declaration lock. Close keeps the lock. Cancel releases it. Reload discards an outstanding declaration. No attacks resolve and no resources are charged.

The full check passed 1,938 tests across 67 files. See [rules and decisions](RULES_REFERENCE.md#phase-3-batch-c--direct-attack-declarations) and [manual acceptance](docs/phase-3-batch-c-acceptance.md). The owner confirmed all 12 checks and authorized the Batch C commit and Batch D only.

### Phase 3 · Batch D accepted

Batch C is committed locally as `3136943`. Batch D enables basic firearm single shots against combatants, with range DV or eligible reactive Evasion, independent LUCK, weapon quality, critical dice, ammunition, movement between ROF 2 attacks, HP and body armor. A Poor natural 1 pays and compares normally, then prevents reuse until cleared. A hit persists a mandatory damage step. Double sixes or HP below 1 suspend play after ordinary damage until Batch F. The owner may abandon the suspended encounter.

The full check passed 1,979 tests across 68 files. Two isolated 1920 × 1080 browser scenarios verified seven IndexedDB reloads. See [owner checklist](docs/phase-3-batch-d-acceptance.md), [mechanics and decisions](RULES_REFERENCE.md#phase-3-batch-d--single-shots-against-combatants) and [recovery](docs/encounter-recovery.md). Batch D passed 12/12 owner checks and was committed manually at `a80ce6f`. The owner authorized Batch E only.

### Phase 3 · Batch E accepted

Melee weapon strikes and ranged attacks against destructible sections now resolve through the shared Attack Action. The current implementation supports mixed ROF 2, half body SP rounded up for strikes, actual layer ablation, section HP, discarded excess and changing obstruction during recovery. Stationary melee cover, injury processing and Held Attacks remain deferred. Full verification passed 1,996 tests in 69 files. See the [12 owner checks](docs/phase-3-batch-e-acceptance.md). The owner confirmed 12/12 checks and authorized the Batch E commit and Batch F only.

### Phase 3 · Batch F accepted

Batch E is committed locally at `aa5fc59`. Batch F allows existing consequence gates to continue with explicit injury rolls, side adjudication, forced releases, wound penalties, start-of-turn Death Saves and basic stabilization. Waking follows completed rounds. Keep control of every slot, including End turn for incapacitated actors. See [rules and owner decisions](RULES_REFERENCE.md#phase-3-batch-f--body-injuries-mortality-and-stabilization), [recovery](docs/encounter-recovery.md) and [13 manual checks](docs/phase-3-batch-f-acceptance.md).

The complete check passed 2,027 tests across 70 files. A 1920 × 1080 Brave smoke run compared encounter state across six actual reloads. Owner passed 13/13 checks and authorized the local commit and Batch G only. Deployment of pre-existing injuries, melee against a defender unable to dodge, advanced treatment and head injuries remain outside this implementation.

### Phase 3 · Batch G accepted

Batch F is committed locally at `f09568a`. Hold an Attack against one combatant or exact cover section with selected ready weapons and a specified event or later queue slot. The holder spends a separate attack budget while the interrupted turn remains active. The owner resolves or forfeits remaining attacks and resumes the turn. See [rules and decisions](RULES_REFERENCE.md#phase-3-batch-g--held-attacks), [recovery](docs/encounter-recovery.md) and [12 owner checks](docs/phase-3-batch-g-acceptance.md). The complete check passed 2,042 tests in 71 files. A 1920 × 1080 Brave run passed seven real reloads. Owner accepted 12/12 checks and committed Batch G as `b99bba5`.

### Phase 3 · Batch H accepted · v0.1 Basic Playable Release

The accepted Batch G checkpoint is `b99bba5`. Batch H changes in `d968b5e` align deployment with live cover, revalidate historical movement and verify enforcement exceptions. The complete check passed 2,052 tests in 72 files. The integrated Brave run restored the encounter across 17 page reloads. See the [milestone report](docs/phase-3-milestone.md) and [14 owner checks](docs/phase-3-final-acceptance.md). The owner confirmed 14/14 final checks on 30 December 2026. Phase 3 is complete. Local tags `phase-3-complete` and `v0.1.0` mark the accepted release. Phase 4 has not begun.

### Phase 1 handoff baseline
Phase 0 established domain foundation. Phase 1 delivered a usable battlefield editor. Owner confirmed 1765 passing automated tests and 24/24 final integrated manual checks; earlier 20/20 file import/export checks also passed. Phase 2 not started at handoff. Actual branch, tag and clean working tree must be verified locally. Proposed branch `phase-2-combat-execution`, previous branch `phase-1-battlefield-editor`, proposed tag `phase-1-complete`.

At Phase 1 handoff the encounter lifecycle was modeled only. Batch B wires preparation, initiative, active, paused, completed and abandoned states. Existing development fixture has active initiative/turn for display. Do not mistake fixture data or disabled action buttons for completed execution. Edit/Combat workspace mode is distinct from encounter lifecycle status. New blank encounters start in preparation. Deployment is preparation-only. Combat controls are read-only/disabled where unimplemented.

Battlefield editor supports dimensions 1–100 each, 2 m/yd squares, default terrain and sparse overrides, object placement/removal, cell/edge section data, cover HP, combatant reserve/deploy/reposition, camera zoom/pan/fit/reset, grid and coordinates. Current object placement UI is limited to 1x1 objects. Geometry uses separate movement/vision/attack obstruction channels; occupancy separate; zero-HP cover/open door considered nonblocking by spatial index. Dijkstra path preview and conservative supercover tracing; these are not automatic official rulings.

Editor history stores immutable before/after encounter references, default limit 50, groups continuous strokes, clears redo on new edits, resets on encounter replacement/mode transition. Undo/redo does not restore UI selection as historical state; invalid selection is cleared. Keyboard shortcuts Ctrl/Meta+Z, Shift+Z, Ctrl/Meta+Y, excluding editable fields/dialogs. Brush cancellation rolls back failed strokes; interrupted gestures normally commit.

Battlefield templates clone layout, regenerate object/section/cover/background identities, reset surviving cover HP, clear object runtime state and deployment layer, exclude combatants/factions/combat state. Removed objects cannot be reconstructed. Authored door state is currently lost. Background asset IDs retained but binaries not bundled. Import creates fresh preparation encounter, validates JSON and domain/catalog references, asks before replacing current encounter, resets editor/UI/history and enters Edit Mode. Format `cyberpunk-red-fnf-battlefield`, v1, `.battlefield.json`, 10 MiB cap. UI currently uses warehouse catalog. Full encounter serialization exists but persistent autosave/library not yet integrated.

## Important technical debt / review targets
- Batch A replaced the temporary faction heuristic with directed relationships viewed from the first faction. The owner can change perspective in Manage factions.
- Batch H shares cell blocking for deployment and movement. Historical route validation adds pathfinding work during save and restore. Monitor large maps and long journals.
- Measurement session may retain stale state on external tool changes; panel height changes may shift viewport. Verify before fixing.
- File import uses loadEncounter then setMode(edit), not one atomic store action; evaluate if lifecycle observers make this unsafe.
- Template normalization discards authored door configuration and deployment zones; document until explicit support is approved.
- No full combat execution, persistent library, checkpoints, comprehensive content, cyberware or netrunning yet.

## Acceptance philosophy
Owner values accuracy over speed, but wants less copy/paste overhead. Codex may inspect/edit files and run tests directly within approved scope. Keep prior behavior unless a rule or bug justifies change. Report uncertainty, don't silently make product decisions. Manual acceptance belongs to owner. See ROADMAP.md and RULES_REFERENCE.md.
