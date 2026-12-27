
# Initiative and Combatant Roster

## Purpose

Phase 0.5.3 introduces read-only presentation
of existing encounter combatants and initiative.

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
same local React state.

Selecting a combatant does not advance combat,
change initiative or consume resources.

## Faction Presentation

Faction colors are supplied explicitly by
the workspace.

The development fixture uses the actor and
target factions as its visual perspective.

Unknown and unaffiliated factions use neutral
presentation.

This is not a faction relationship engine.

## Health Presentation

Current and maximum HP come from domain state.

Negative HP remains visible.

Meter colors indicate resource depletion,
not official wound-state classifications.

## Combat Clock

The preview displays completed rounds
multiplied by three seconds.

Reference:
Cyberpunk RED Core Rulebook, page 168.

The clock does not advance in real time.

## Current Limitations

- Initiative rolling is not implemented here.
- Turn advancement is not implemented here.
- All combat action buttons remain disabled.
- Selection uses temporary local React state.
- The inspector displays selection only.
- The battlefield remains a placeholder.
- Full encounter integration remains pending.
- Browser-oriented automated tests remain pending.

## Verification

Pure presentation helpers have unit tests.

Manual verification covers roster rendering,
initiative rendering, synchronized selection,
active-turn independence and layout behavior.
