
# Selected Combatant Inspector

## Purpose

Phase 0.5.5 introduces a read-only inspector
for encounter combatants.

## Architecture

The inspector consumes CombatantInstance
and optional content catalog definitions.

It does not own or modify encounter state.

Presentation helpers are separated from
React components.

## Displayed Information

- Character identity and faction
- Life state and consciousness
- Posture and position
- Control mode
- Hit points
- LUCK availability and remaining pool
- Humanity
- Stabilization
- Base and effective STATs
- Equipped head and body armor
- Equipped shields
- Weapon inventory and hand assignments
- Loaded and reserve ammunition
- Recorded skills
- Role ranks and resources
- Role ability allocations
- Critical injuries
- Status effects

## Rule Integration

The read-only inspector shares the sheet resolver with the preparation editor. It displays effective STATs, recorded Levels or Bases and current Skill Bases. It displays individual worn SP tracks and the highest current SP at each location. Resource information includes the wound threshold and base Death Save. See RULES_REFERENCE.md for Core pages and conventions.

## Content Resolution

Catalog definitions provide readable names.

Missing definitions fall back to their
recorded identifiers.

## Selection

The inspector follows selected combatant ID.

Selection does not affect the active turn,
initiative, camera or combat resources.

## Current Limitations

- Read-only presentation.
- Wound state is informational. Penalties, rolls and consequences require manual review.
- No resource expenditure.
- No injury treatment.
- No status-effect expiration processing.
- Incomplete development content catalog.
- Browser interactions require manual testing.

## Verification

Presentation helpers have deterministic
unit tests.

Inspector rendering, selection and disclosure
sections are manually verified.
