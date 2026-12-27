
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
- [x] Equipment models
- [x] Combatant models
- [x] Battlefield models
- [ ] Encounter models
- [ ] Combat event models
- [ ] Runtime validation
- [ ] Automated rule tests

## Equipment Architecture

Equipment is separated into catalog definitions
and individual equipment instances.

### Definitions

- WeaponDefinition
- ArmorDefinition
- ShieldDefinition
- AmmunitionDefinition
- AttachmentDefinition

### Instances

- WeaponInstance
- ArmorInstance
- ShieldInstance
- AmmunitionStack
- AttachmentInstance

### Equipment Principles

- Catalog definitions remain unchanged during combat.
- Ammunition and malfunctions belong to weapon instances.
- Alternate attack modes use separate attack profiles.
- Armor sources maintain independent SP values.
- Shields use HP rather than SP.
- Inventory ownership is separate from active loadout.
- Special mechanics reference dedicated rule handlers.
- Official and homebrew equipment remain distinguishable.

### Additional Rule References

Cyberpunk RED Core Rulebook:

- Page 94: Ranged weapons and ammunition
- Page 96: Armor and weapon attachments
- Pages 171-174: Ranged attacks and alternate fire modes
- Pages 175-177: Melee combat
- Pages 183-184: Shields
- Pages 184-186: Armor and damage
- Pages 340-341: Weapon catalogs
- Page 342: Weapon quality
- Pages 342-343: Weapon attachments
- Page 344 onward: Special ammunition


## Combatant Architecture

Combatants are divided into reusable templates
and encounter-specific instances.

### Core Models

- CombatantData
- CombatantTemplate
- CombatantInstance
- CombatantIdentity
- HealthState
- DeathSaveState
- CriticalInjuryDefinition
- CriticalInjuryInstance
- StatusEffectDefinition
- StatusEffectInstance
- FactionState
- CyberwareState

### Combatant Principles

- Templates must not be mutated by encounter actions.
- Encounter instances maintain independent equipment state.
- Wound states are derived from HP and life state.
- Reaching zero HP does not automatically cause death.
- Base and accumulated Death Save penalties are separate.
- Critical injuries are separate from wound states.
- Status effects support explicit expiration conditions.
- Factions do not restrict manual player control.
- Cyberware mechanics use dedicated rule handlers.
- Initiative and action economy belong to encounter state.
- Grappling relationships belong to encounter state.
- Campaign progression requires explicit template updates.

### Additional Rule References

Cyberpunk RED Core Rulebook:

- Pages 72-73: Primary STATs
- Pages 79-80: Derived STATs
- Page 186: Wound states
- Page 187: Body critical injuries
- Page 188: Head critical injuries and Death Saves
- Pages 222-223: Stabilization and healing
- Page 358 onward: Cyberware


## Battlefield Architecture

Battlefields are divided into reusable templates
and encounter-specific instances.

### Core Models

- GridConfiguration
- GridPosition
- GridPath
- GridEdge
- GridFootprint
- TerrainDefinition
- TerrainTile
- TerrainLayer
- CoverDefinition
- CoverSectionState
- BattlefieldObjectDefinition
- BattlefieldObject
- BattlefieldObjectSection
- DeploymentZone
- SpawnPoint
- BattlefieldBackground
- BattlefieldData
- BattlefieldTemplate
- BattlefieldInstance

### Battlefield Principles

- The official grid scale is 2 m/yd per square.
- Coordinates are zero-based.
- X increases rightward and Y increases downward.
- Standard movement supports eight directions.
- Movement expenditure and attack distance are separate.
- Terrain uses sparse storage with a default terrain.
- Movement, vision and attack blocking are independent.
- Cyberpunk RED does not use partial-cover bonuses.
- Cover sections have independent Hit Points.
- Cover destruction is derived from remaining HP.
- Objects can occupy cells or grid edges.
- Doors have independent open and lock states.
- Background images do not define gameplay geometry.
- Combatant positions remain in combatant instances.
- Deployment zones are optional application features.
- Battlefield instances must not mutate templates.
- Camera and editor state remain outside the domain.

### Application Defaults

- Default battlefield dimensions: 30 x 20 squares.
- Default cell size: 2 m/yd.
- Default movement mode: eight-directional.
- Empty allowedFactionIds means unrestricted deployment.
- Custom cover HP overrides must remain explicit.

### Additional Rule References

Cyberpunk RED Core Rulebook:

- Page 126: Distance and movement
- Pages 168-169: Move Actions and diagonal movement
- Page 169: Split movement and special movement
- Pages 170-174: Ranged combat
- Pages 180-181: Environmental hazards
- Page 182: Cover and cover material Hit Points
- Page 183: Cover examples and shields

### Rulebook Discrepancy

The general cover table on page 182 assigns
25 HP to thin steel. The metal door example
on page 183 lists 20 HP.

Individual cover definitions may explicitly
override the general material value.

