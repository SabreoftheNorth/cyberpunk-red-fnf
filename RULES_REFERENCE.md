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
