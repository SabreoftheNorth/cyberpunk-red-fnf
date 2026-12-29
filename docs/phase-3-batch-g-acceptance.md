# Phase 3 Batch G · Owner acceptance

Owner accepted all 12 checks. Use a disposable browser profile at 1920 × 1080. Wait for **Saved** before each reload. A fresh encounter replaces the rolling save.

## Setup

Create an empty 12 × 12 map. Use manual dice and Strict rules. Deploy Guard at (2,2) and Runner at (3,3). Give both REF 8, DEX 8, BODY 8, MOVE 5, 35/35 HP, LUCK enabled at 5/5, untrained attack and Evasion skills, no armor, a Standard Heavy Pistol with four rounds in the right hand and a Standard 1H Medium Melee Weapon in the left. Use initiative faces 9 and 7 respectively. Use zero LUCK unless specified. For a fresh scenario finish the previous encounter and recreate this setup with the stated changes.

## Queue interruption

1. [x] **Reserve.** Guard chooses Actions → Hold an Action → Attack. Select Runner, both weapons and later queue position 2. Confirm Hold Action. Verify the reservation in the log, no attack roll, all four rounds and 5 LUCK. Reload. A second Action must be unavailable.
2. [x] **Trigger.** End Guard’s turn. Close the automatic prompt and reload. Verify Runner remains active and Resolve Held Action is available. Neither participant can move, reload or end the turn during resolution.
3. [x] **Cancel.** Declare a held melee attack. Confirm Runner is locked. Declare 1 LUCK each, lock, then cancel. Verify unchanged balances and the reservation remains available.
4. [x] **Strike.** Repeat with 1 LUCK each. Roll 8 against 3 for totals 17 vs 12. Close the damage prompt and reload. Both have 4 LUCK. Runner still has 35 HP. Apply 3, 3. Verify 29 HP and one held ROF 2 attack remaining.
5. [x] **Second weapon.** Use Guard’s pistol against range DV 13. Spend 1 attacker LUCK and roll 8. Apply 2, 2, 2. Reload. Expect Runner at 23 HP, Guard at 3 LUCK and three rounds, Runner at 4 LUCK with four rounds. No third held attack.
6. [x] **Resume.** Choose Resume turn. Confirm Runner retains five squares and the full Action. Inspect the log for correct actors, sequence and payments. Reload and verify the interruption stays closed.

## Event and other boundaries

7. [x] **Mid-turn event.** Start fresh. Guard reserves both weapons against Runner for “Runner stops after two squares”. End Guard’s turn. Runner moves two squares east. Mark the event under Held Actions. Verify melee is out of reach. Shoot against range DV with 8 and apply 2, 2, 2. Forgo the remaining attack. Runner has 29 HP, three standard squares and the Action.
8. [x] **Interrupted split fire.** Start fresh. Guard holds the pistol against Runner for “Runner fires once”. Runner shoots Guard with 2 against range DV, missing. Mark the event. Guard fires with 2, misses and forfeits the rest. Reload. Runner retains the second ROF 2 attack. Both pistols have three rounds. Complete Runner’s second shot and verify only Runner pays.
9. [x] **Injury and mortality.** Start fresh with Runner at 5 HP. Guard holds the pistol against Runner for “Runner uses Run”. Runner moves two squares east, uses Run, selects the run allowance under Move and moves one additional square east. Mark the event. Guard rolls 9 to hit, then 6, 6, 1. Roll injury 1, 1. Reload before side selection. Apply to the right arm. Verify −13 HP, base penalty 1 and forced pistol release. Forgo remaining attacks. Neither pool permits further movement. Runner stays at the destination with the Action spent. End Runner’s turn and pass Guard’s turn. Only now is Runner’s Death Save due. Roll 3 and confirm survival.
10. [x] **Readiness.** Start fresh with one round in Guard’s pistol. Reserve only the pistol at position 2. Fire with 2 and miss. Reload. The empty pistol cannot fire again and the unreserved blade is unavailable. Forgo and confirm Runner retains the Action.
11. [x] **Ordering.** Start fresh with a third participant at (4,3), same stats and initiative die 5. Guard and Runner each hold against the third participant at position 3. Verify the owner chooses the first interruption. Forgo it. The other must be addressed before normal play resumes. Reload between decisions and confirm the order persists.
12. [x] **Expiration.** Start fresh. Reserve against Runner for an event that never occurs. End both turns without marking it. Confirm expiration in the log. The next round starts with a new Guard Action and unchanged ammunition and LUCK. Reload and verify the old hold cannot trigger.

Record the first failing step, trigger, actor, weapon, rolls, resource balances and saved state. Automated tests also cover exact cover sections, destruction, ROF 1, Poor quality, forced drops before a later hold, pause, abandonment, stale commands and altered recovery.
