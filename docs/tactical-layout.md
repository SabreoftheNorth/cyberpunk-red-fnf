
# Tactical Application Layout

## Purpose

The tactical application shell provides a
desktop-first workspace for Friday Night Firefight.

It separates interface composition from gameplay
logic and individual feature implementations.

## Application Regions

1. Application header.
2. Initiative timeline.
3. Combatant roster.
4. Battlefield viewport.
5. Combatant inspector.
6. Action toolbar.
7. Combat log.

## Layout Architecture

AppShell is a generic composition component.

Each region receives React content through props.

TacticalWorkspace composes the application regions.

AppHeader displays application identity and
development navigation.

WorkspacePlaceholder provides consistent empty
states for uninitialized interface regions.

CSS Grid defines the desktop workspace layout.

## Desktop Behavior

The workspace occupies the available viewport.

The battlefield receives remaining available space.

Side panels use defined widths and internal scrolling.

The combat log can collapse to increase the
available tactical workspace height.

## Responsive Behavior

Compact desktop windows use narrower side panels.

Windows below 1000 pixels use a stacked layout.

Windows below 600 pixels use a single-column layout.

The desktop experience remains the primary target.

## Development Preview

The Phase 0.5.1 design-system preview is retained in:

src/app/dev/DesignSystemPreview.tsx

It is accessible through the UI Preview button.

Application view navigation currently uses local
React state.

## Current Limitations

The battlefield grid is a CSS placeholder.

It does not represent actual battlefield geometry.

The initiative timeline contains initial display
values rather than live encounter data.

Combat controls are disabled.

The combat log contains static development messages.

No encounter or combat state is modified.

## Gameplay Boundaries

The layout does not calculate gameplay rules.

Feature components will consume domain state through
application adapters and stores in later milestones.

## Verification

- TypeScript verification.
- Production build.
- Existing domain regression suite.
- Manual desktop layout verification.
- Combat log collapse and expansion.
- Development preview navigation.
- Narrow-window layout verification.
