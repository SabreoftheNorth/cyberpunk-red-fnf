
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
- [x] Encounter models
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


## Encounter Architecture

An encounter is the authoritative gameplay snapshot
containing the battlefield, combatants, factions
and combat progression state.

### Core Models

- CombatActionIntent
- ActionTarget
- OngoingCombatTask
- InitiativeRollRecord
- InitiativeEntry
- InitiativeState
- CombatClock
- CombatTurnState
- TurnMovementState
- TurnActionState
- AttackActionBudget
- HeldActionState
- HeldActionResolutionContext
- GrappleRelationship
- GrapplingState
- EncounterSettings
- EncounterCombatState
- Encounter

### Encounter Principles

- Initiative is normally REF + 1d10.
- Initiative ties require additional rolls.
- Resolved initiative order is authoritative.
- Initiative normally persists across rounds.
- Each completed round represents approximately
  three seconds of combat time.
- Standard movement and Run movement are separate.
- Movement may be split around other Actions.
- ROF 2 attacks may share one Attack Action.
- ROF 1 attacks consume the full Attack Action.
- Attack capacity units are an internal abstraction.
- Held Actions expire within their declared round.
- Held Actions may interrupt normal turn progression.
- Grappling relationships are authoritative.
- Grapple penalties are derived, not permanent.
- Combat tasks may require multiple turns.
- Encounter conclusions are manually controlled.
- Rule enforcement and dice modes are configurable.
- Homebrew content must be explicitly enabled.
- Encounter snapshots are independent of UI state.

### Application Defaults

- Rule enforcement: assisted
- Dice mode: mixed
- Homebrew: disabled
- Round duration: 3 seconds
- Ordinary Attack Action capacity: 2 units

### Additional Rule References

Cyberpunk RED Core Rulebook:

- Pages 126-127: Combat time and initiative
- Page 127: Held Actions
- Page 128: Multi-turn tasks
- Page 168: Initiative and action economy
- Page 169: Movement, Run and split ROF
- Page 177: Grappling, choking and throwing
- Page 184: Human shields
- Page 197: NET Actions


## Combat Events and Encounter History

Phase 2 Batch D adds [local recovery](encounter-recovery.md). The pure command layer emits ordered events. The persistence service stores the latest encounter with its transaction journal and resolved checks. After reload, read the archived prefix and the current history together via `committedTransactions(session)`. The current history retains an independent anchor snapshot for command validation.

Combat operations produce structured events and
updated encounter snapshots.

### Core Models

- RecordedDie
- DiceRollRecord
- RollModifierRecord
- CheckResolutionRecord
- AttackResolutionRecord
- ArmorInteractionRecord
- CriticalInjuryResolutionRecord
- CombatantDamageRecord
- CoverDamageRecord
- MovementResolutionRecord
- ActionResolutionRecord
- CombatEvent
- CombatEventPayloadMap
- CombatRuleOverrideRecord
- CombatLogEntry
- CombatLogFilter
- EncounterSnapshot
- EncounterTransaction
- EncounterCheckpoint
- EncounterHistoryState

### Architectural Principles

- Individual dice results must be preserved.
- Manual and automatic dice rolls are recorded.
- Action intentions are separate from results.
- Attack checks are separate from damage rolls.
- Raw damage and effective armor SP are separate.
- Critical injury bonus damage is recorded separately.
- Combatant damage and cover damage are distinct.
- Combat events are strongly typed.
- Related events share one transaction identifier.
- Encounter snapshots are authoritative.
- Events describe changes rather than applying them.
- Combat logs are derived presentation records.
- Undo and redo operate on complete transactions.
- Restoring snapshots must not reroll dice.
- History remains separate from encounter state.
- Manual rule overrides require explicit reasons.
- Named checkpoints survive redo branch removal.

### Application Defaults

- Maximum undo transactions: 100
- Automatic checkpoints: enabled
- Round-start checkpoints: enabled
- Pre-combat checkpoints: enabled

### Additional Rule References

Cyberpunk RED Core Rulebook:

- Pages 128-130: Skill checks
- Page 130: Critical successes and failures
- Page 168: Initiative
- Page 172: Ranged attack resolution
- Page 173: Autofire
- Page 176: Melee combat and armor
- Page 182: Destructible cover
- Page 186: Damage, armor and Death Saves
- Pages 187-188: Critical injuries


## Domain Integration

Domain integration verifies that independently
defined models can operate as one coherent
encounter state.

### Integration Stages

- [x] 0.3.7.1 Domain audit and testing infrastructure
- [x] 0.3.7.2 Default factories and initial state
- [x] 0.3.7.3 Sample encounter and serialization
- [ ] 0.3.7.4 Domain invariants and integration tests

### Domain Directories

- models: Domain types and constants
- factories: Valid domain object construction
- fixtures: Development and test data
- serialization: JSON conversion and compatibility
- validation: Domain invariants
- rules: Pure Cyberpunk RED rule functions
- dice: Dice generation and resolution
- geometry: Grid and spatial calculations

### Testing Principles

- Domain tests run independently of React.
- Unit tests verify isolated functions.
- Integration tests verify connected systems.
- Test fixtures use deterministic data.
- Tests must not depend on external services.
- TypeScript compilation and runtime tests
  are separate verification requirements.
- Application defaults are distinguished
  from official Cyberpunk RED rules.

### Verification Commands

- npm run typecheck
- npm run test
- npm run test:watch
- npm run check


### Default Factories

The domain factory layer constructs independent
domain objects without React or persistence
dependencies.

Factory modules:

- identity.ts: IDs, timestamps and metadata
- character-state.ts: Initial character state
- equipment.ts: Equipment instance construction
- combatant.ts: Templates and deployed instances
- battlefield.ts: Initial battlefield state
- encounter.ts: Encounter and combat initialization
- history.ts: Snapshots, history and combat logs

Factory conventions:

- IDs and timestamps can be injected for testing.
- Mutable state is independently allocated.
- Combatant deployment regenerates equipment IDs.
- Internal equipment references are remapped.
- Equipment definition IDs remain unchanged.
- New encounters begin in preparation mode.
- Round zero represents the pre-combat state.
- New weapons are unloaded.
- New armor and shields are unequipped.
- Maximum HP is supplied explicitly.
- Snapshots contain independent encounter copies.
- Factories do not implement full combat rules.

Deferred integration issues:

- Unify initiative and generic dice recording.
- Represent aimed-shot targets in action intents.
- Add explicit attack-profile selection.
- Implement comprehensive domain validation.
- Validate all content catalog references.
- Define encounter-local modifier ID ownership.
- Normalize imported injury timing references.
- Define history cursor and undo semantics.


### Warehouse Development Fixture

The Warehouse Test is a synthetic encounter
used for domain integration and future
combat engine development.

Initial fixture:

- 15 by 12 battlefield
- Four manually controlled combatants
- Independent health and equipment
- Unique equipment instance identifiers
- Initial encounter snapshot
- Empty encounter history and combat log

Fixture statistics and equipment are synthetic.
They do not represent official content or
canonical campaign character sheets.

### Encounter Serialization

Encounter exports use a versioned JSON envelope.

- File format: cyberpunk-red-fnf-encounter
- File format version: 1
- Domain schema version: 1

Preliminary import inspection validates the
document envelope, selected structural fields,
and encounter ownership references.

Full runtime validation is required before
imported data can become authoritative state.

Pending fixture additions:

- Faction definitions and relationships
- Terrain catalog
- Destructible cover
- Ammunition definitions and loaded weapons
- Complete runtime deserialization


### Completed Warehouse Fixture

The Warehouse fixture now includes:

- Four independently deployed combatants.
- Two mutually hostile factions.
- A 15 by 12 battlefield.
- Two terrain definitions.
- Six sparse terrain overrides.
- Ten destructible concrete wall sections.
- Six destructible wooden crates.
- Eight loaded rounds per combatant.
- Sixteen reserve rounds per combatant.
- Independent cover and ammunition state.
- An initial snapshot of the populated encounter.

Battlefield object factories construct independent
object sections and cover HP state.

Cover material HP values reference the existing
Core Rulebook material table (printed page 182).

Fixture-specific decisions:

- Walls occupy full grid cells.
- Crates are tall enough to block vision and attacks.
- The loading area is a visual terrain distinction.
- Equipment definitions remain synthetic.
- All combatants remain manually controlled.

The fixture catalog is separate from official
Cyberpunk RED content.

Serialization preserves populated encounter state.
Import inspection remains preliminary and does not
replace comprehensive runtime validation.


### Domain Validation Architecture

Validation is divided into three layers:

1. Runtime schema validation.
2. Domain invariant validation.
3. Gameplay rule enforcement.

Domain integrity is independent of encounter
rule mode. Strict, Assisted, and Sandbox modes
must all preserve internally consistent state.

Validation reports contain:

- Stable issue codes.
- Error or warning severity.
- Affected property paths.
- Human-readable descriptions.
- Error and warning counts.

Validators are non-mutating and may collect
multiple issues in a single validation pass.

Implemented encounter-level checks:

- Encounter identity and schema version.
- Battlefield ownership.
- Combatant identity and ownership.
- Faction identity and references.
- Faction relationship uniqueness.
- Combat clock counters.
- Initiative references.
- Active combatant consistency.
- Current turn references.
- Completed encounter conclusions.

Empty preparation encounters are permitted
and generate a non-blocking warning.

Gameplay legality is not enforced by these
structural and referential integrity checks.


### Component and Catalog Integrity

The domain validation layer now supports:

- Combatant identity and numerical STAT integrity.
- Maximum and current HP consistency.
- Luck and Humanity resource consistency.
- Combatant deployment and coordinate bounds.
- Equipment instance uniqueness.
- Cross-combatant equipment ownership.
- Loadout and hand assignment references.
- Ammunition quantities and compatibility.
- Magazine capacity and capacity overrides.
- Armor stopping power and shield HP.
- Weapon attachment ownership.
- Basic cyberware parent references.
- Battlefield dimensions and cell size.
- Terrain definition references and unique tiles.
- Battlefield object and section identifiers.
- Cell and edge placement integrity.
- Cover HP and definition references.
- Deployment faction and spawn zone references.
- Catalog indexing and duplicate definition detection.

Catalog validation is optional when validating an
encounter. Without a catalog, internal integrity
checks still run, but external content references
cannot be fully verified.

Validators do not mutate encounter state.

Custom STAT values, negative character HP, zero-SP
armor, and destroyed cover at zero HP remain valid
representable states.

Gameplay rule enforcement remains separate.

Edge-based objects connect orthogonally adjacent
grid cells as a battlefield representation convention.


## Domain Integration and Runtime Validation

### Validation Architecture

The domain uses two complementary validation layers:

1. Runtime schemas using Zod.
2. Domain invariant and relationship validation.

Runtime schemas validate external data structures before they
enter the domain layer. Domain validators enforce relationships,
resource constraints, ownership, and internal consistency.

Runtime validation does not replace gameplay rule enforcement.

### Runtime Schema Coverage

Implemented runtime schemas include:

- Shared identifiers, timestamps, coordinates, and metadata.
- Dice expressions and combat action intents.
- Initiative, combat clocks, and turn progression.
- Movement and attack budgets.
- Held actions, grappling, and ongoing tasks.
- Equipment instances, ammunition, and inventory.
- Character attributes, skills, and modifiers.
- Role ranks, resources, and allocations.
- Luck, Humanity, health, and Death Save state.
- Critical injuries and status effects.
- Combatant templates and encounter instances.
- Battlefield grids and terrain.
- Destructible cover and battlefield objects.
- Deployment zones and spawn points.
- Battlefield backgrounds and environmental state.
- Battlefield templates and encounter instances.
- Factions and faction relationships.
- Complete encounter state.

Schemas reject unsupported properties and malformed data
without silently coercing or repairing values.

### Encounter Serialization

The encounter JSON format uses:

- Format identifier: cyberpunk-red-fnf-encounter
- File format version: 1
- Domain schema version: 1

Public serialization functions:

- serializeEncounter()
- inspectEncounterExport()
- safeImportEncounter()
- importEncounter()

The import pipeline performs JSON parsing, version validation,
complete runtime schema validation, and domain validation.

Catalog validation is optional. Imports without a catalog
cannot guarantee that referenced content definitions exist.

Validation warnings are non-blocking. Validation errors
prevent successful import.

Unsupported versions are rejected. Automatic version
migration is not currently implemented.

### History and Snapshot Integrity

History validation covers:

- Snapshot ownership and identifiers.
- Snapshot revision ordering.
- Transaction chains.
- Event ownership and transaction references.
- History cursor consistency.
- Checkpoint references.

Snapshots contain independent copies of encounter state.

The current encounter export format does not include history,
combat logs, checkpoints, content packs, or image assets.

### Integration Fixture

The Warehouse fixture provides a synthetic encounter for
testing domain components together.

It includes:

- A 15 by 12 battlefield.
- Four combatants.
- Two hostile factions.
- Terrain overrides.
- Destructible walls and crates.
- Weapons, armor, and ammunition.
- Initial encounter history and combat log state.

Additional fixtures represent active combat, held actions,
and ongoing tasks.

Fixture values are synthetic and do not constitute an
official Cyberpunk RED equipment catalog.

### Current Limitations

The domain foundation represents combat state but does not
yet execute the complete Friday Night Firefight rules.

The following remain future implementation work:

- Dice resolution and critical dice behavior.
- Effective STAT and skill calculations.
- Modifier aggregation.
- Initiative resolution.
- Movement and pathfinding.
- Line of sight and attack resolution.
- Damage, armor ablation, and critical injuries.
- Death Saves and stabilization resolution.
- Role ability execution.
- Cyberware and status effect behavior.
- Undo and redo execution.
- Complete history and combat log serialization.
- Runtime validation of imported content packs.
- Persistent storage and asset management.
- Tactical user interface.

### Architectural Principles

- Domain logic remains independent of React and persistence.
- Character templates remain independent of deployed instances.
- Battlefield templates remain independent of encounter maps.
- Combat state is represented explicitly.
- Official rules and homebrew extensions remain distinguishable.
- Invalid imported data is rejected rather than silently repaired.
- Gameplay calculations are implemented as testable domain functions.
- Official gameplay rules reference printed Core Rulebook pages.

### Phase 0.3 Completion

The domain model, factory, fixture, validation, and encounter
serialization foundations are implemented.

Subsequent development will focus on deterministic rules
execution and the tactical application interface.

## Phase 3 Batch A · Weapon preparation

The Core catalog in `src/content/core` supplies definition IDs to the existing workspace index. Each supported design has one reference profile. The stable pistol IDs and profile IDs still resolve. The Training Pistol remains a separate development fixture. The shared melee type identifies weight class and the definition ID records design handedness. Instance ID, quality, condition, loaded rounds, hand references, active selection and reserves continue to live on the existing inventory and loadout models.

`ranges.ts` associates five typed rows with the eight printed single-shot bands. The lookup takes an already determined whole distance. It has no geometry, targeting, dice or Action side effects. The sheet and inspector share `WeaponSummary`. They read the quality-adjusted price and profile data from content. Prices never deduct money.

`canUseOneHand` is a pure rule shared by the sheet and equipment validation. A stowed weapon needs no hand slot. Both slots refer to the same instance for a two-handed grip. Effective BODY can permit a single slot only for two-handed melee. The owner may keep a stowed weapon selected. Selection conveys no permission to fire. Initial loads are sheet data and consume no Action. Combat changes remain outside this editor.

## Phase 3 Batch B · Live weapon commands

The strict `weapon` turn command names the actor, turn, weapon instance and one handling operation. It uses the same expected revision, private draft, validation, interruption checks and single publication boundary as movement. Free operations remain available after paying an Action. Paid operations call the normal availability guard and set the spent kind to `use-object`, `reload` or `clear-malfunction`. Clients cannot submit costs, balances, drop locations or replacement equipment.

`src/domain/combat/weapons.ts` shares grip options and reload previews with the dialog. The command checks the real inventory and recalculates on the draft. For an existing load L, compatible reserves R and capacity C, move min(C − L, R) rounds. Reject nonpositive transfers and unsafe totals. Preserve partially consumed stack IDs and the relative order of unrelated stacks. Clearing changes only the malfunction flag on the instance.

The original owner's inventory is the identity registry for a dropped weapon. The optional `droppedAt` location identifies a ground item. Carried weapons exclude those records. Clear hand references and the matching active selection on drop. No separate copy, deployment token, blocking tile, template content or automatic pickup is created. Future weapon consumers must check this location and actual hand assignments.

## Phase 3 Batch C · Targeting and pending declarations

`src/domain/combat/targeting.ts` uses the existing catalog index, effective sheet, grip rules, grid distance and spatial tracing. The shared inclusive lookup in `src/domain/rules/attack-range.ts` accepts a catalog row. The typed Core tables remain in content. The dialog can request an assessment against the current encounter. It cannot supply a calculated distance, DV, obstruction verdict, roll, cost or damage amount to the command.

`declare-attack` binds the active actor, turn, weapon instance, profile, explicit combatant or exact object section, declared LUCK and defense choice. Normal command validation checks revision, lifecycle, available Action, pending checks and Held Action interruptions. The command recomputes readiness and targeting from the private draft. Its transaction ID identifies the lock. `cancel-attack` requires the same actor, turn, lock identity and revision. No other combat command can intervene. Selection and hand assignments remain unchanged.

The displayed Skill Base uses the existing sheet resolver, including recorded Quick NPC bases. It is an input for a future check. No roll total, situational modifiers, quality bonus, wound penalty, critical die, hit result or resource payment is calculated here. The encounter retains its existing available Action throughout the lock.

## Phase 3 Batch D · Ranged commands

`src/domain/combat/ranged.ts` extends the authoritative command boundary. The lock still captures no rolled outcome. `fire` requires the current revision, actor, turn and exact declaration. It rechecks readiness, lines, distance, DV, LUCK, defense and remaining capacity. It accepts only dice instructions. Manual critical dice on both sides are validated before any automatic provider runs. The sheet, modifier, LUCK and critical-roll rules remain independent of UI and storage.

The private draft commits one `ranged.shot` with the two check records when opposed, weapon instance, loaded count, quality consequence and shot ordinal. The existing turn budget spends one capacity for ROF 2 and both for ROF 1. The first ROF 2 attack leaves `attacking`. Movement and free handling remain possible once required damage is settled. A second legal ROF 2 shot or `forgo-attack` closes that budget. Ending a turn discards unused capacity. Existing interruptions continue to guard commands.

A hit puts a required damage step in optional `combat.rangedPending`. Only matching `damage` can proceed. The separate `ranged.damage` record links the declaration, d6 faces, all affected layers, ordinary HP change and both consequence flags. These per-step events allow partial resolution without manufacturing a completed injury or a single combined armor record. If either flag is set the step becomes a persistent suspension. Only abandonment clears it in this batch. An abandoned journal retains the evidence. See [recovery](encounter-recovery.md) and [rules](../RULES_REFERENCE.md#phase-3-batch-d--single-shots-against-combatants).

## Phase 3 Batch E · Shared Attack Action

The existing attack pipeline in `combat/ranged.ts` now dispatches three explicit operations. Only `fire` resolves a firearm against a combatant. `strike` requires opposed dice and a melee profile. `fire-cover` requires a firearm and an exact object and section. Validation binds operation to the current lock before dice consumption. All use the existing turn budget, first equipment snapshot, command revision and damage gate. The legacy `rangedPending` field name preserves compatibility.

Body damage records retain the effective stopping value and individual actual SP changes. Section damage records carry object and section identities, d6 faces, HP transition and discarded excess. A destroyed section remains on the map at zero HP. The existing geometry and battlefield presentation derive obstruction and appearance from that state.

## Phase 3 Batch F · Medical transitions

`rules/trauma.ts` maps untreated body injuries to movement, hand, dodge, attack and next-turn restrictions. Wounds derive from current and maximum HP. The initiative order determines the turn affected by Spinal Injury. Deployment retains the prior living, conscious, positive-HP and no-pre-existing-injuries requirements. Once play begins, eligibility is checked per operation and the roster order remains fixed.

`combat/medical.ts` applies the same deterministic transition to a private command draft or isolated recovery roster. Manual and injected dice enter through the validated command boundary. A consequence command identifies the current turn and paid attack. Injury roll and application are separate commits so a side choice can survive interruption without a reroll. Injury identity uses the application transaction ID. Medical events identify the patient and carry health before and after, the step, and any pre-release equipment. Stabilization uses the existing Skill Check declaration, retry, pre-roll LUCK and resolution machinery. The check, Action expenditure and patient result commit together.

Mortal turns open at the start stage. A single Death Save resolves before queue-position interruptions. Incapacitated or spinal-restricted turns use the spent Action state. The owner ends every turn. Movement damage uses committed path lengths before turn closure. Wake events occur between round end and the next opening. See [rules](../RULES_REFERENCE.md#phase-3-batch-f--body-injuries-mortality-and-stabilization).

## Phase 3 Batch G · Held Attack budget

The hold command accepts a typed attack intent with reserved weapon IDs and a combatant or exact cover section. Triggering creates a separate Action budget on the existing pending hold. The original turn remains current. The attack command names the holder and interrupted turn ID. Hold management commands continue to name the active turn actor and hold ID. The command guard blocks ordinary movement, handling, turn progression and nested interruptions.

`combat/held-attack.ts` supplies reservation checks, actor and budget selection and the MOVE cap. The same declaration, preparation, payment, damage and medical functions handle both kinds of attacks. An interrupted injury can record both its source and the active slot for next-turn timing. Movement grants are capped at the greater of spent squares and the reduced allowance. Once the budget is spent, execute-held releases the interruption. Forgo releases unused capacity. The next due hold follows existing ordering before normal controls return.
