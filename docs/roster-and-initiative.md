
# Initiative and Combatant Roster

## Purpose

Phase 2 Batch A adds preparation controls to the Phase 1 workspace. Start in Edit Mode, create a battlefield, then use the left roster. Quick NPC defaults to recorded Bases and manual HP. Advanced defaults to Levels and derived HP. Both accept copied sheet values. See RULES_REFERENCE.md for printed pages and calculation conventions.

Sheet, Skills, Equipment and Status are tabs on a local draft. Saving validates the complete sheet and records a single editor history entry. New and duplicated actors enter reserve. Editing preserves deployment. Deploy and Reposition use the existing battlefield tools. Stop placing exits deployment. Remove asks for confirmation. Mode changes and encounter replacement still clear editor history.

Battlefield exports contain layout only. Sheet drafts and live encounter changes have no automatic persistence in this batch.

## Live initiative and turns

Once deployed, switch to Combat Mode and choose Prepare initiative. Confirm participants, enforcement, dice and Solo Initiative Reaction before locking setup. An unsupported deployed participant must be reviewed or returned to reserve. The development Warehouse remains a preview.

Initial and tied rolls are separate owner commands. Queue shows effective REF, modifiers, d10, source and all tiebreak results. Only the highest unresolved tied group rolls at each pass. Original scores remain on the timeline. Choose Start round 1 once the order is ready. End turn asks for confirmation. The next combatant receives a fresh Move allowance and Action. Selection remains independent.

## Components

CombatantCard displays identity, faction,
hit points, participation and selection state.

CombatantRoster displays encounter combatants
inside an independently scrollable panel.

InitiativeCard displays an existing initiative
entry and its active or inactive status.

InitiativeTimeline displays the ordered
initiative queue and combat clock.

## Domain Integration

The components consume existing domain models.

Initiative entries retain their existing order.
The UI does not sort entries or resolve ties.

The development workspace uses the existing
createCombatStateFixture function.

## Selection

Selected combatant ID is independent of the
active combatant ID.

Roster and initiative selection share the
same Zustand UI selection.

Selecting a combatant does not advance combat,
change initiative or consume resources.

## Faction Presentation

Manage factions allows creation, naming and directed relationships. View from here moves that faction to the front. Its perspective drives roster, token, timeline and inspector tones. Missing relationships and unaffiliated actors use neutral presentation. Every actor stays manually controlled.

## Health Presentation

Current and maximum HP come from domain state.

Negative HP remains visible.

Meter colors indicate resource depletion,
not official wound-state classifications.

## Combat Clock

The timeline displays completed rounds
multiplied by three seconds.

See the Cyberpunk RED Core Rulebook, p. 168.

The clock does not advance in real time.

## Current Limitations

- Batch C binds movement and turn Actions to the active actor. Standalone checks leave the turn budget intact. A triggered hold uses the declaring actor’s reserved Action. Selection remains independent throughout.
- Batch D [local recovery](encounter-recovery.md) restores the last saved roster, queue, partial tie passes, clock and committed rolls. Open Resolve initiative for unfinished rolls. An unrolled declaration is discarded on reload.
- The inspector displays selection only.
- Owner accepted the preparation workflow on 2026-12-28 (16/16).

## Verification

Pure presentation helpers have unit tests.

Manual verification covers roster rendering,
initiative rendering, synchronized selection,
active-turn independence and layout behavior.
