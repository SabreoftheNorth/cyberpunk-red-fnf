
# Friday Night Firefight — Domain Models

## Architecture

The domain layer is independent of React, Zustand,
Konva, Dexie, and other presentation or storage systems.

## Design Principles

- Separate official rules from homebrew content.
- Separate reusable combatant templates from encounter instances.
- Preserve base STATs and calculate effective STATs.
- Support both Skill Levels and directly entered Skill Bases.
- Support characters with multiple Roles or no Role.
- Track expendable resources separately from base attributes.
- Keep domain data serializable.
- Record rule references using printed book page numbers.
- Never silently introduce unofficial combat mechanics.

## Rule References

Cyberpunk RED Core Rulebook:

- Pages 72–73: Primary STATs
- Page 81 onward: Skills and Skill Bases
- Pages 168–169: Initiative, turns, and movement
- Page 172 onward: Ranged combat
- Page 176 onward: Melee combat
- Page 182: Cover
- Page 187: Critical injuries

## Implementation Status

- [x] Shared domain types
- [x] Primary STAT models
- [x] Skill models
- [x] Role models
- [ ] Equipment models
- [ ] Combatant models
- [ ] Battlefield models
- [ ] Encounter models
- [ ] Combat event models
- [ ] Runtime validation
- [ ] Automated rule tests
