# Rules reference and fidelity contract

Primary authority: Cyberpunk RED Core Rulebook, printed page numbers (not PDF viewer index). Historical reference filename `Cyberpunk RED Core Compressed(3).pdf`. Owner must provide a lawful local copy or relevant excerpts. Suggested private path `references/` outside version control. This document is a navigation aid based on prior project discussions, NOT a newly verified transcription or replacement for the book. Reopen exact relevant pages before implementing. Resolve discrepancies with the owner and book, not with another game's mechanics.

## Rule lookup index
| Printed pages | Topic | Historical working understanding (verify before coding) |
|---|---|---|
| 126–127 | Grid and held actions | 2 m/yd squares; held actions cannot carry across rounds; movement/NET actions have restrictions. Verify exact timing. |
| 130 | Skill checks | STAT + skill + d10; initial 10 adds one extra d10, initial 1 subtracts one extra d10; no recursive explosion. Strictly beat DV; Luck declared before roll; complementary check and extra-time bonuses subject to conditions; retry only with improved chance. Verify each exception. |
| 168–169 | Initiative and turns | REF+d10, descending order, reroll ties; rounds 3 seconds; one Move Action and one Action; diagonal and split movement; Run adds a Move Action after using Move Action; split ROF2 attacks and special movement. Verify initiative critical-roll treatment separately. |
| 172 | Ranged attacks | REF + relevant skill + d10 vs range DV or eligible defender's Evasion; REF 8 eligibility for ordinary ranged dodge; ties favor defender. Verify exact range boundaries and modifiers. |
| 173 | Autofire | Separate skill/DV, 10 rounds, 2d6 damage multiplied by success margin up to weapon cap; critical injury on double six; no aimed Autofire. Verify all restrictions. |
| 176–177 | Melee and grappling | DEX + skill vs DEX + Evasion; melee reach and ROF restrictions; melee weapons halve armor rounding up, Brawling does not. Grapple opposed Brawling, hand/weapon and movement restrictions; choke/throw direct BODY damage, special unconsciousness rules. Read full text before implementation. |
| 182 | Cover | Full obstruction, not partial cover accuracy bonuses; destructible sections and HP; excess damage generally lost with exceptions for explosives. Verify target/section and explosive rules. |
| 186–187 | Armor and critical injuries | Verify penetration, ablation, head/body handling, wound states and death saves. Critical injury triggered by multiple sixes on damage dice, additional direct HP damage and injury table; duplicate injury handling. Do not infer exact sequence without reading. |

## Rules vs app conventions
- Official: 2 m/yd grid, diagonal movement, MOVE stat, split movement, one Move Action and Action, ROF, range DVs, cover as obstruction, official damage/armor/injury rules.
- App conventions: Chebyshev grid distance for eight-directional movement, Manhattan for optional four-directional grid, Euclidean straight-line measurement, Dijkstra path previews, conservative corner checks, separate vision/attack/movement channels, technical map size/history/file limits. These do not establish official ranged distance or cover adjudication. Four-directional movement is not the default official movement rule.
- Do not add action points, percentage hit chances, half-cover bonuses, overwatch systems from XCOM, automatic enemy turns, or Fallout mechanics.
- Rule enforcement modes planned: Strict, Assisted (intended default), Sandbox. Verify existing enum/defaults. Overrides must be explicit and logged; never silently bypass official rules. Homebrew opt-in and distinct from app convenience.
- Manual dice and automatic dice must use same rule calculation. Luck and evasion choices belong to player. No hidden rerolls.
- Unknown rules: inspect rulebook and existing code, state uncertainty, ask owner if behavior depends on interpretation. Do not present unverified page references as fresh verification.

## Implementation record template
For each new rule record: mechanic; printed page(s) checked; official behavior in original words of implementation summary; exceptions; inputs and outputs; tests; app convention or house-rule decision if any; unresolved questions. Avoid copying large copyrighted tables or text into public repository. Use lawful content and owner-approved distribution scope.

## Phase 2 Batch A — verified 2026-12-28

Checked the local Core Rulebook. Printed p. 79 is PDF page 80 in this copy. All references below use printed pagination.

| Printed pages | Applied in sheet preparation |
|---|---|
| 72–73, 79–80 | Ten permanent STATs. Derived maximum HP = 10 + 5 × ceil((BODY + WILL) / 2). Base Death Save = BODY. Starting Humanity = EMP × 10. Current nonnegative Humanity sets EMP by its tens value. Preserve original EMP, manual HP and current pools. |
| 79, 186 | Seriously Wounded threshold = ceil(maximum HP / 2). The penalty threshold is crossed strictly below this value. Less than 1 HP means Mortally Wounded for a living actor. Death is a separate recorded state. Display only. |
| 82–85, 128, 130–142 | 66 skill families with linked STAT, category and seven double-cost skills. Keep Language, Local Expert, Science, Martial Arts and Play Instrument entries separate by specialization. A Level adds the effective STAT once. |
| 72, 130, 412, 415 | LUCK pool size follows LUCK. The p. 412 NPC blocks already include relevant bonuses in Skill Bases and usually lack LUCK and Roles. Explicit NPC entries are supported. No pool is spent in preparation. |
| 143–161 | Ten Role and ability names. Record multiple ranks. No automatic advancement, generation or ability execution. |
| 96–97, 184–185, 350 | Highest current worn SP at each location. Apply the worst worn penalty once to REF, DEX and MOVE, minimum zero for armor. Eight standard armor definitions. Bodyweight Suit is one purchase, worn on both locations together with separate SP tracks. Only one may be worn. |
| 94, 170, 341–342, 344–345 | Standard Medium, Heavy and Very Heavy Pistols, compatible basic bullets, magazine, hand, concealability, cost, quality and profile metadata. No attack or reload execution. |

### Application conventions

- Sheet entry copies existing characters. Zero STATs and 10 HP are blank-form defaults. Starting budgets, Lifepath, required creation skills and starting loadouts are outside this editor. Manual HP accepts a copied maximum without requiring a formula match.
- Enter permanent STATs before armor. For paired NPC values, copy the adjusted Base and leave the included STAT automatic, or copy the unadjusted Base and specify the unadjusted STAT. New Base entries capture the effective STAT at save. Existing references remain fixed. Legacy entries lacking a reference start with the raw STAT. Adjusted Base = recorded Base + current effective STAT − included STAT + applicable skill modifiers outside the recorded Base. Mark embedded modifiers individually. Changing or removing an embedded bonus requires reviewing the recorded number.
- Skill names use stable catalog IDs. Specialization text is trimmed and checked for duplicates without regard to case. A recorded effect is an owner-supplied adjustment or note, with no inferred duration or rules handler. Negative Humanity, wound consequences, injury effects, cyberware and Role Ability effects need owner review.
- The first faction is the selected perspective. Its outgoing relationships color other factions. Missing relationships appear neutral. Colors have no effect on control.
- Preparation, manual control, fresh reserve identities, stale-form protection, reference integrity and valid fields are editor boundaries. The enforcement adapters classify integrity and configuration errors as hard blockers in all modes. Custom sheet entry is distinct from homebrew. No new house rules or gameplay overrides.
- Bodyweight Suit tracks pair by inventory order within each location. The editor adds, toggles and removes both tracks together. Repairs and cyberdeck interactions are outside Batch A.

Automated coverage is in `core-content.test.ts` and `roster-editing.test.ts` alongside the existing domain and editor suites.

## Phase 2 Batch B — verified 2026-12-28

Printed Core pages in the local rulebook. The initiative and lifecycle commands use the existing Batch A sheet calculations, including worn armor (pp. 96, 184–185) and recorded NPC Bases (p. 412).

| Pages | Core mechanics used in Batch B |
|---|---|
| 126–127, 168–169 | Roll REF + 1d10 and order descending. Roll again to break ties. Repeat the queue each round. A turn provides a Move Action up to MOVE squares and one other Action. A full round is approximately three seconds. |
| 146 | A Solo can allocate Combat Awareness before initiative. Existing assignments persist unless changed. Each Initiative Reaction point adds one to initiative rolls. |
| 128–130 | A Skill Check combines the relevant STAT, Skill Level, modifiers and d10. Use the linked STAT when untrained. Beat the DV or opponent strictly. A tie favors the defender. The seven named DVs run from 9 to 29. |
| 130 | A natural 10 adds one d10. A natural 1 subtracts one d10 from the total including the 1. The additional die never chains. The resulting total still determines success. Declare LUCK before rolling, one point per +1. A new round does not refill LUCK. |
| 130 | Apply relevant situational modifiers. An approved related success can supply +1 once, including another character's check. Complementary bonuses cannot stack. Spending four times the ordinary duration grants a single +1. Failed attempts require improved chances before retrying. |
| 79, 186 | Seriously Wounded begins strictly below half maximum HP rounded up. Apply −2 to Actions. At less than 1 HP a living character needs separate Mortally Wounded handling. |

### Owner decisions and application conventions

- The owner chose a single initiative d10, including natural 1 and 10, without Skill Check criticals or LUCK. Each tied subgroup repeats effective REF + d10 with applicable initiative modifiers. Original totals remain visible. Higher unresolved groups go first. Queue positions settle only after each relevant pass is complete.
- Preflight checks all deployed actors using the editor's deployment rules. Reserve and removed actors stay out. Unsupported automated control, dead, unconscious, Mortally Wounded or injury-bearing deployed actors block setup. These are application limits in every enforcement mode. Nobody is silently skipped. Reaction is the only editable Solo allocation here. Other allocations reserve points. Other Role effects require owner adjudication.
- The clock displays exactly three seconds per completed round. Pause preserves the turn. Completing or abandoning clears the current turn without adding partial time. Ending a turn explicitly forfeits unused budgets. The owner chooses every participant's rolls and all turn transitions.
- A standalone check can use any deployed participant. The owner marks Action context independently on each side for modifier scope. Serious wounds do not affect initiative. Checks spend declared LUCK on resolution, including failures. They never advance time or spend the turn Action. Extra time is attested by the owner. The workflow accepts at least 4× for one bonus and records both durations.
- Task identity uses initiating actor plus task label with case and whitespace normalized. The owner identifies equivalent attempts, approves related successes and describes improved odds. Prior successful results in this session supply complementary bonuses. Named adjustments are owner input. Strict blocks retries without improvement. Assisted records a reason. Sandbox records the policy exception. Invalid data, stale commands and unavailable resources remain blocked.
- Verification lives in `combat-lifecycle.test.ts`, `combat-checks.test.ts` and `session-log.test.ts`. See the [manual cases](docs/phase-2-batch-b-acceptance.md). The Phase 1 preview and older rule notes above are historical where superseded.

## Phase 2 Batch C — verified 2026-12-29

Rechecked the local Core Rulebook using printed pages. Skill resolution continues to use the Batch B rules above.

| Pages | Official mechanics applied |
|---|---|
| 126–127, 168–169 | One Move Action and one other Action per turn. Ordinary movement permits up to MOVE squares at 2 m/yd per square, including diagonals. Stop on whole squares. An Action may separate movement segments. |
| 127, 168–169 | Prone prevents use of a Move Action until Get Up spends the Action. Run uses the Action to gain an additional Move Action and requires a prior Move Action that turn and the ability to move. |
| 127, 169 | A hold specifies the intended Action, target and a later initiative position or event. The trigger stays fixed. Execute or forgo when triggered. Holds expire within the round. Move and NET Actions cannot be held. |
| 128, 169 | A quick task takes up to three seconds. Pay one Action per turn toward longer Skill or Object tasks at three seconds per installment. Make a Skill Check only upon full payment. Object use covers manipulation requiring no skill or other specific Action. |
| 128–130, 186 | Use the existing check pipeline for Skill Actions, including Action modifiers, declared LUCK, critical rolls, opposition and retries. A failed check still uses its Action. |

### Owner-approved interpretations

- A committed standard movement segment of at least one square qualifies for Run. Retain any unspent standard allowance. Choose one pool per segment. Spending the full standard allowance also qualifies.
- A missed installment requires an explicit retain or cancel ruling at End turn. Each affected task receives its own logged decision. The cited pages give the payment rate and leave general interruption handling open.
- Event triggers are marked by the owner. To interrupt movement, commit a segment to the relevant square and mark the event there. A designated queue position prompts before the arriving participant acts.

### Application conventions and limits

- The active actor, current turn, revision, chosen pool and destination determine a move. The domain recomputes the least-cost route against current occupancy, movement-blocking cells and edges. Conservative diagonal corner checks, authored costs, optional four-directional maps and automatic route selection are application policies. A segment never borrows from another pool. Use successive destinations for waypoints.
- Supported routes use ordinary, level, hazard-free cells with positive whole-square costs. Other terrain, changes of elevation and special traversal such as climbing, jumping and swimming are deferred. No automatic terrain consequence or free movement is inferred.
- A long task accepts whole seconds above three. A final partial installment costs the full Action. Displayed progress stops at the required duration. Only resolving the final Skill Check commits its last installment, LUCK and result. Cancelling before rolling leaves the installment unpaid. Approved extra time must fit the declared duration.
- Holds support quick Skill use, manual Object use and Get Up where applicable. The owner orders simultaneous queue prompts. Triggering suspends ordinary turn commands. Closing a prompt or cancelling a check leaves the interruption pending. Resolving or forgoing preserves the interrupted participant's remaining resources. Unsupported holds include Run, long-task installments and all attack forms.
- Object use requires a declared task, target and final owner ruling. Reach, item handling, doors and map effects remain manual. Drawing, dropping, stowing and shield rules have their own distinctions on pp. 128, 169–170. No equipment execution is implied here.
- Batch B standalone checks still provide separate adjudication. They do not contribute to a task or replace a turn Action. Structural and unsupported-operation guards apply in every mode. No new override category was added.

See [owner verification](docs/phase-2-batch-c-acceptance.md) and `tests/integration/domain/combat-execution.test.ts`.

## Phase 2 Batch D · verified 2026-12-29

The live log and recovery preserve the accepted mechanics. Reviewed against the locally supplied Core Rulebook and the Batch B and C interpretations above. No new tabletop rule, override policy or change to combat outcomes was introduced.

| Printed Core pages | Evidence carried forward |
|---|---|
| 126–127, 146, 168 | Effective REF, modifiers including Solo Initiative Reaction, initial d10, subsequent tied passes, queue, turns and completed rounds. The owner chose one d10 without Skill Check criticals or LUCK and preserved original scores across tied subgroup rerolls. |
| 127–128, 168–169 | Movement segments, Run, Get Up, reserved and spent Actions, triggers, target and outcome, task installments and timing. The original unspent movement remains after Run. Only completed rounds advance the displayed clock. |
| 128–130, 186, 412 | Recorded or level-based Skill Bases, modifiers, serious wounds, actual dice and critical adjustment, LUCK, opposition, retry rulings and complementary check use. |

**Application conventions** include event identities, transaction sequencing, recording owner decisions, filtering, save timing, validation, conflict handling and resuming at the last successful revision. Retain or cancel a missed installment explicitly. The owner marks a movement event at a committed stopping square. Reload preserves a triggered hold without resolving it. Unrolled declarations are excluded from recovery. Restoring a report spends nothing and rolls nothing.

See [recovery architecture](docs/encounter-recovery.md), [owner verification](docs/phase-2-batch-d-acceptance.md), `tests/integration/persistence/` and `tests/integration/ui/session-log.test.ts`.

## Phase 2 Batch E · Integration review, 2026-12-29

Reviewed the implemented interactions against the local Core Rulebook. No new rule or interpretation was required. The earlier batch sections retain the detailed distinctions and limitations.

| Printed pages | Integrated review |
|---|---|
| 79–80, 96, 184–186, 412 | Sheet-derived HP, Humanity, non-stacking SP, one worst armor penalty, wound threshold and already-combined NPC Bases. Effective REF and MOVE feed initiative and movement. |
| 126–130, 146, 168–169 | Initiative, Solo Reaction, rounds, movement and Action costs, held triggers, long tasks, opposed checks, critical dice, LUCK and retry rulings. |

The owner-selected initiative die policy, tied-subgroup order, qualifying Run segment, retained standard allowance, explicit missed-task rulings and manual movement triggers remain in force. The owner adjudicates eligibility and narrative effects of object use. Terrain routing, measurement previews, transaction identity, persistence and refusal of stale commands are application conventions. The duplicate-ID guard is an integrity check in every rule mode. It has no tabletop cost or override.

See `tests/integration/phase-two.test.ts` and [integrated owner checks](docs/phase-2-final-acceptance.md).

## Phase 3 · Owner decisions and Core references

Checked against printed pages of the local Core Rulebook. Only equipment preparation and reference data are implemented in Batch A. Later batches must check the cited pages again at implementation and add deterministic tests before enabling each path.

1. **Injury and mortality · approved scope, F.** Core pp. 186–188, 220–223 cover body Critical Injuries, wound states, Death Saves and stabilization. Support the essential consequences of ordinary body attacks. At less than 1 HP, make the start-of-turn Death Save, rolling under BODY with applicable penalties. A natural 10 fails. Each roll adds a subsequent +1 penalty. Successful mortal stabilization restores 1 HP and resets accumulated penalties to the current base. Reserve head injuries and advanced treatment for Phase 4.
2. **Catalog · official data, A.** Core pp. 94, 170–173, 341, 343–345 give standard firearms, magazines and ammunition. Handgun covers the three pistols and both SMGs. The SMG uses Medium Pistol rounds and Heavy SMG uses Heavy Pistol rounds. Shoulder Arms covers the slug shotgun and both rifles. The rifles share Rifle ammunition. Only basic rounds, 10 eb per ten, are prepared. Core pp. 175–176, 340 give four Melee Weapon classes. Hand count follows the design. BODY 8+ permits one hand for a two-handed melee design. Separate 1H and 2H catalog entries are an application representation of the owner's chosen design. No BODY exception for long guns. Defer archery, unarmed attacks, specialized ammunition and alternate modes.
3. **Distance · approved application convention, C.** Use twice the greater absolute grid-axis difference in m/yd, including diagonal melee adjacency, independent of movement settings. Keep Euclidean measurement separate. Core pp. 126, 169, 173, 176 supply the grid, movement, bands and melee context. Batch A only looks up inclusive integer bands from p. 173. Unavailable bands and distances beyond 800 return no DV. Reject fractional or negative lookup inputs without rounding.
4. **Held Attacks · owner interpretation, G.** Apply Core pp. 126–127, 168–169 timing and ROF. Reserve one complete Attack Action with a declared target, weapon choices and trigger. Revalidate each strike, allow both legal ROF 2 attacks against that target during the interruption, grant no movement and allow forfeiture. Preserve round expiry.
5. **Reload · official Action plus owner accounting, B.** Core pp. 127, 169 specify an Action and one ammunition type. Retain unused rounds, pool compatible reserves and refill to capacity or available supply. Conserve every round. No separate magazine inventory. Batch A records initial loaded and reserve counts independently.
6. **Cover · owner scope, E.** Core pp. 182–183 describe obstruction and cover HP. Permit ranged attacks on destructible sections. Gate melee against stationary cover pending a ruling. Do not generalize vehicle rules.
7. **Evasion · official eligibility and owner interpretation, D/E.** Core pp. 130, 172, 176, 186 govern LUCK, ranged dodge choice at REF 8+, opposed melee defense and wounds. Treat reactive Evasion as outside the defender's Action, with its own pre-roll LUCK declaration. Exclude all-Action wound penalties from this reaction. Retain effective STATs, other applicable modifiers and specific injury restrictions.
8. **Overlapping triggers · owner sequencing, F.** Core pp. 186–188, 220–222 distinguish two or more sixes on attack damage dice, even through stopping armor, from damage to an already Mortally Wounded character. Each injury uses the applicable 2d6 table, rerolling existing injuries, and adds 5 direct HP damage without ablation. Snapshot mortality before the hit. Resolve ordinary damage and armor once. Resolve the already-mortal damage trigger and its +1 Death Save penalty separately from the sixes trigger. Apply any injury-specific base penalty independently. Bonus damage cannot retrigger either path. Test armor stopping damage, crossing below 1 HP, both triggers together, duplicate results, penalty accumulation and recovery deterministically in F.
9. **Quality · Core p. 342, A for data only.** Poor, Standard and Excellent prices follow the standard cost tier. Excellent gives +1 on Attack Checks. Poor malfunctions on the initial Attack Check die of 1. Further use requires one Action to clear, without a Check. Clearing is implemented in B. The owner confirmed normal expenditure on the triggering shot in D. See the Batch D rulings below.

See [Batch A checks](docs/phase-3-batch-a-acceptance.md) and `tests/integration/phase-three-catalog.test.ts`.

## Phase 3 Batch B · Runtime handling, 2026-12-29

The nine Phase 3 decisions above remain in force. Verified the following against the local Core Rulebook by printed page.

| Operation | Official rule | Owner decisions and application behavior |
|---|---|---|
| Draw | An easily accessible weapon can be drawn into a free hand without an Action, pp. 128, 169–170. | The owner must affirm accessibility for each draw, choose a legal grip and have all required hands free. Drawing selects the instance. Inaccessible retrieval is outside this batch. |
| Grip | Required hands follow the design, pp. 170–171, 175–176. BODY 8+ permits a two-handed melee design in one hand. | Check effective BODY. Both hands reference one instance. The exception excludes firearms. |
| Selection | Application control. | The owner can freely select another legally held weapon. Preparation may select a stowed weapon. No automatic switch to a different weapon when stowing or dropping the selection. |
| Stow | Stowing a held weapon on the person uses an Action, pp. 169–170. | Record Use an Object, release its hands and retain the weapon. |
| Drop | Dropping a held weapon is free, pp. 169–170. Shields have separate rules on pp. 168, 170, 183. | Preserve the exact weapon and load at the drop square. The owner deferred pickup. Dropped weapons cannot be selected or used. Shield handling is outside scope. |
| Reload | One Action, one ammunition type in the magazine, pp. 169–170. Compatibility and capacity follow pp. 171, 341, 344–345. | Retain unused rounds, pool compatible reserves and load to capacity or available supply. Partial loads are allowed. Reject no-change reloads. No extra hand is required. A malfunction does not block reloading or clear as a result. |
| Clear malfunction | One Action without a Check, p. 342. | The weapon must already be malfunctioned. Preserve quality, loaded rounds and reserves. No new malfunction is generated. |

Owner-approved handling prerequisites require a legally held weapon for reload and clearing. Both operations reject destroyed equipment as an application safeguard. Equipment preparation can record an existing malfunction without rolling. Consuming compatible reserve stacks in inventory order, removing exhausted stacks and previewing the transfer are bookkeeping conventions. No individual magazines, purchases, ammunition expenditure on attacks or quality roll modifiers are implemented here. Confirm the triggering shot's ammunition timing before implementing attack-induced malfunctions.

See [owner checks](docs/phase-3-batch-b-acceptance.md) and `tests/integration/domain/weapon-handling.test.ts`.

## Phase 3 Batch C · Direct attack declarations

Verified against the local Core Rulebook by printed page. No attack roll or damage resolution occurs in this batch.

- **Official mechanics.** Core pp. 126, 168–169 describe grid scale, turns, Actions and split ROF. Pages 170–173 give the weapon profiles and range DVs. Effective REF 8+ permits a defender to choose ranged Evasion. Pages 175–176 give melee handedness, 2 m/yd reach and opposed Evasion. Page 130 requires pre-roll LUCK. Pages 182–183 cover obstruction, sections and destruction. Page 342 prevents further use of a malfunctioned weapon until cleared.
- **Approved distance convention.** Twice the maximum absolute grid-axis difference in m/yd applies to every attack, including diagonal melee. The optional four-direction movement setting and Euclidean ruler have no effect on it. Entries marked N/A give no legal single-shot band. Evasion cannot create a missing band.
- **Owner ruling on direct lines.** Both sight and attack channels must be clear. Trace the existing conservative grid line, including exact corner checks. Report both channels independently. Blind attacks remain deferred. No percentage or partial-cover bonus applies.
- **Owner ruling on edge cover.** For an intact destructible section between squares, choose the far adjoining cell along the axis perpendicular to the edge. Measure to that cell and stop both traces at the selected edge. Only that section may be ignored there. An earlier obstacle, including another section of the same object, still blocks. A clear sight channel through transparent cover must still stop at the endpoint. An oblique trace missing the chosen edge is gated because it has no confirmed intersection. Cell targets use their own square. Stationary melee cover attacks remain deferred.
- **Owner ruling on unrolled declarations.** Lock the chosen instance, profile, target, defense, and separate pre-roll LUCK amounts in memory. The lock blocks intervening commands. Close retains it, cancel releases it and page reload restores the preceding successful save. Neither declaration nor cancellation rolls dice, spends LUCK, ammunition, movement, ROF or an Action, or changes HP or SP.
- **Application scope.** Choose any legally held supported ordinary profile without changing the active selection. The owner chooses the target, including a same-faction combatant if intended. Exclude self, dead or undeployed targets, missing sections, training profiles, unusable weapons, incompatible loads, unsupported modes and invalid grips. These direct-declaration limits apply across enforcement modes. They do not implement aim penalties, cover damage, hit checks, wound modifiers, quality bonuses, or attack-triggered malfunctions. The original reactive Evasion interpretation applies when checks are implemented.

See [owner checks](docs/phase-3-batch-c-acceptance.md) and `tests/integration/domain/attack-declaration.test.ts`.

## Phase 3 Batch D · Single shots against combatants

Verified against the local Core Rulebook by **printed page**. The nine decisions and the earlier handling and targeting rulings remain in force.

- **Official · pp. 130, 170–173.** Use effective REF and Handgun or Shoulder Arms, applicable modifiers, declared LUCK and a d10. On an initial 1 subtract one more d10. On an initial 10 add one more d10. The extra die never chains. Spend one compatible round per single shot. Use the inclusive p. 173 DV band for the profile. An eligible defender with effective REF 8+ may substitute effective DEX + Evasion + applicable modifiers + declared LUCK + d10. The attack must beat the chosen value. Ties miss. Existing Basic bullet and slug profiles supply the damage dice on a hit.
- **Official · pp. 169–171.** A ROF 1 source takes the whole Attack Action. A ROF 2 attack permits one more ROF 2 attack during that turn, including with another eligible source. Movement may be split around the attacks. The owner declares each shot separately. There is no free second Action. Unused capacity expires with the turn.
- **Official · pp. 184–187.** Ordinary shots use body SP. The highest current worn SP there stops incoming damage. Subtract only the excess from HP. When damage penetrates, reduce each worn body layer by 1 SP, with a floor of zero. Exactly matching SP causes neither HP loss nor ablation. Seriously Wounded gives −2 to Actions. Two or more sixes on damage dice trigger a Critical Injury even if armor stops all ordinary damage. Below 1 HP is Mortally Wounded.
- **Official · p. 342.** Excellent adds 1 to the Attack Check, Standard has no adjustment. A Poor weapon malfunctions on a natural 1 on the initial Attack Check die. Clearing requires an Action without a roll.
- **Owner rulings.** Evasion is a reactive Skill Check outside an Action, with its own pre-roll LUCK. Apply effective STATs and applicable modifiers, excluding all-Action penalties. The Poor triggering shot consumes ammunition, declared LUCK and ROF normally. Compare the adjusted total even on a critical failure. Block further use until the malfunction is cleared. The book does not separately specify a round refund for this case.
- **Owner-approved implementation gates.** Commit the shot and both checks together. A hit requires an explicit damage step before any other play. This also applies to automatic dice so the owner controls timing. After ordinary damage, persist both the injury and mortality flags when applicable. Suspend play until Batch F, allowing confirmed abandonment. No bonus damage, injury roll, Death Save or stabilization is simulated. Crossing below 1 HP does not make the target already mortal before this hit. See decision 8 for the deferred sequencing.
- **Boundaries.** No melee or section resolution, Held Attacks, aimed shots, alternate modes or automatic target selection. These scope limits and recovery gates are application safeguards across enforcement modes.

See [owner checks](docs/phase-3-batch-d-acceptance.md) and `tests/integration/domain/ranged.test.ts`.

## Phase 3 Batch E · Melee weapons and destructible cover

Verified against the locally supplied Core Rulebook by printed page.

- **Official · pp. 175–176.** Resolve DEX + Melee Weapon + d10 against DEX + Evasion + d10. Defense wins ties and requires no REF threshold. Reach is 2 m/yd. Respect design handedness and the BODY 8+ one-hand exception. Light, Medium, Heavy and Very Heavy deal 1, 2, 3 and 4d6. Only Very Heavy has ROF 1. The p. 175 example resolves odd SP explicitly. Use half the highest worn body SP rounded up, so actual SP 11 stops 6. Apply penetration to HP and ablate the actual worn layers using pp. 184–186.
- **Official · pp. 130, 169, 172–173, 182–183.** ROF 2 can split between eligible sources. A firearm can attack a specific 2 m/yd cover section against range DV. Subtract damage directly from that section. At zero it stops protecting targets and all excess is lost. A later attack requires its own declaration. Cover has no defender Check, character armor or Critical Injury roll.
- **Previously approved decisions.** Preserve pre-roll LUCK on each eligible side, reactive Evasion outside the defender's Action, p. 342 quality effects, Chebyshev reach including diagonals, conservative direct lines and the far-square edge endpoint. Continue to gate stationary melee cover attacks. Weapon strikes expend capacity without ammunition. The p. 187 body injury and p. 186 mortality triggers suspend play after ordinary damage under the Batch D ruling.
- **Application conventions.** Require an explicit damage step for each hit. Preserve the section at zero HP for identity, history and map rendering. Its existing geometry stops blocking movement, sight and attacks. No shields, vehicle extrapolation, unarmed attacks, special modes, Held Attacks or injury processing.

See [owner checks](docs/phase-3-batch-e-acceptance.md).

## Phase 3 Batch F · Body injuries, mortality and stabilization

Verified against printed Core pp. 186–188 and 220–223. This batch completes the temporary Batch D and E consequence gates. Use the [owner checks](docs/phase-3-batch-f-acceptance.md) and `tests/integration/domain/medical.test.ts` for reproducible examples.

### Official rules

- **Wounds, pp. 186, 220.** Below maximum HP is Lightly Wounded. Below half maximum rounded up is Seriously Wounded (−2 to Actions). At less than 1 HP Mortally Wounded replaces the previous effect (−4 to Actions and −6 MOVE, minimum 1). Losing ordinary HP while already mortal from a melee or ranged attack gives another Critical Injury and +1 Death Save penalty.
- **Body, pp. 187, 221.** At least two sixes on the damage dice cause one injury even through stopping armor. Roll 2d6, repeating a result already suffered until distinct. Each new injury deals 5 direct HP damage regardless of armor and causes no further ablation. The effects below remain untreated in this batch.

| Sum | Injury | Combat effect | Added base Death Save penalty |
|---|---|---|---|
| 2 | Dismembered Arm | Lose arm and release its grip | 1 |
| 3 | Dismembered Hand | Lose hand and release its grip | 1 |
| 4 | Collapsed Lung | −2 MOVE | 1 |
| 5 | Broken Ribs | Repeat 5 direct damage at turn end after moving over 4 m/yd on foot | 0 |
| 6 | Broken Arm | Arm unusable, release its grip | 0 |
| 7 | Foreign Object | Same movement damage as Broken Ribs | 0 |
| 8 | Broken Leg | −4 MOVE | 0 |
| 9 | Torn Muscle | −2 melee attacks | 0 |
| 10 | Spinal Injury | No Action on the next turn, Move Action remains | 1 |
| 11 | Crushed Fingers | −4 to Actions involving the affected hand | 0 |
| 12 | Dismembered Leg | −6 MOVE, no dodging attacks | 1 |

- **Death Saves, pp. 188, 222.** At the beginning of every mortal turn roll one d10. The face plus base and accumulated penalties must be strictly below BODY. Natural 10 always fails. Every roll increases the penalty for future saves by one. One failure means death. No Skill Check critical die or LUCK.
- **Stabilization, pp. 222–223.** Spend one Action and beat DV 10, 13 or 15 for light, serious or mortal respectively with TECH and First Aid or Paramedic. Only successful mortal stabilization immediately sets HP to 1, resets accumulated penalty while preserving base, and causes one minute of unconsciousness. New mortal wounds during unconsciousness still require Death Saves.

### Owner rulings and application conventions

- Use the pre-hit HP for decision 8. Commit ordinary damage, armor and any already-mortal +1 once. Resolve the double-six injury first, then any separate injury for ordinary HP loss while already mortal. A threshold crossing alone never earns that second trigger. Direct bonus and repeated movement damage never trigger new injuries. Count traversed grid squares across movement segments, including Run, independently of terrain cost. More than two squares triggers each applicable injury at turn end.
- The owner chooses the affected side after rolling. Release the whole weapon at the current square, including both grips if required. Use the actual attack grip for Crushed Fingers and the owner’s hand selection for other checks. A disabled hand cannot draw or be marked for a check. Use the most severe wound and all applicable injury effects with a MOVE floor of one for those losses.
- Reactive Evasion remains outside the defender’s Action. Apply no all-Action wound penalty to that reaction. Unconscious and Dismembered Leg defenders cannot dodge. Ranged DV remains available. Core pp. 176, 187 and 223 provide no general replacement melee DV here, so melee stays gated. Dead actors cannot act, receive stabilization or be attacked.
- Stabilize self or an adjacent patient with clear movement access. Treat the same rescuer and patient as a retry across either skill using p. 130 improved chances and the existing enforcement modes. New HP loss clears stabilization. Retain any running unconsciousness timer. Keep all initiative slots. Require explicit End turn even when incapacitated. Wake living patients at the first round boundary reaching the deadline, using completed three-second rounds (p. 168).
- Only new injuries during play are supported. No head results, Quick Fixes, Surgery, treatment, natural healing or Held Attacks. No alternate result is invented when the entire body table is exhausted. That case remains blocked pending adjudication.

## Phase 3 Batch G · Held Attacks

**Printed Core rules.** Pages 127 and 168–169 allow holding one specific Action for a fixed event or later initiative position. Declare the intended target. Resolve or forgo at the trigger. Unused holds expire at round end. Move Actions and NET Actions cannot be held. Page 169 permits two attacks from ROF 2 sources, including different weapons, and one from ROF 1. Apply normal checks and LUCK (p. 130), firearms (pp. 170–173), melee (pp. 175–176), cover (pp. 182–183), damage through Death Saves (pp. 184–188) and quality (p. 342).

**Owner interpretations.** Reserve the entire Attack Action with specific ready weapon instances and one existing living target or intact destructible cover section. Choose among those instances when declaring each strike. Recheck current grip, readiness, range, both lines, defense, LUCK and remaining ROF each time. A target may move into reach after reservation. No movement or equipment handling during the interruption. Both legal ROF 2 attacks must use the same target. The owner may forgo all remaining capacity, including after the first attack. A paid hit still requires its damage and consequences.

- A mid-turn MOVE reduction caps standard and Run separately at new effective MOVE. Preserve every paid square and never reverse movement. A pool already at or above the cap closes. Core pp. 169 and 186–187 give the effects without this bookkeeping procedure.
- A turn has opened before a queue-position interruption. A newly mortal combatant first saves at their next turn start under p. 188. A save already due resolves before the queue prompt. Spinal Injury removes the next Action relative to the interrupted slot. Record the attacker separately.
- Continue all Batch F rulings, including reactive Evasion, limb selection, disability, forced weapon release, stabilization and explicit incapacitated slots. A lost weapon, destroyed section or illegal defense never authorizes substitution of another target.

**Application conventions.** Queue numbers are one-based positions. The owner marks events at committed boundaries and orders simultaneous holds. One interruption resolves at a time. Explicit Resume turn closes a fully spent reservation without advancing initiative. A pending unrolled declaration can be cancelled without forfeiting. See [owner checks](docs/phase-3-batch-g-acceptance.md).

## Phase 3 Batch H · Integrated verification

The printed p. 182 destruction rule is reflected in saved-position validation through the same live blocking calculation used for movement. The p. 130 retry rule uses the original check policy on recovery. Strict, Assisted and Sandbox are companion enforcement modes. Exceptions remain auditable and cannot override stale commands or resource constraints. The approved rulings from A–G are unchanged. See [verification evidence](docs/phase-3-milestone.md) and [final owner procedure](docs/phase-3-final-acceptance.md).
