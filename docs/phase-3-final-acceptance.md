# Phase 3 final owner acceptance

**Accepted 30 December 2026 · 14/14 passed.** The owner approved Phase 3 and the v0.1 Basic Playable Release. The steps below are retained for regression testing.

Use a disposable profile at 1920 × 1080. Start a new battlefield instead of the read-only preview. Each new encounter replaces the rolling save. Wait for **Saved** before each browser reload and confirm **Restored** afterward. For an unrolled declaration, wait for Saved before opening it.

## One continuous firefight

Use a blank 12 × 12 map. Place a Wooden Crate with 5 HP at (4,2). Coordinates are relative to the same origin. Use Quick NPCs, no roles, manual maximum HP 35, MOVE 5, BODY 8, REF 8, LUCK 5/5 enabled and untrained skills except where specified. Choose Standard weapons, Strict enforcement, manual dice and no LUCK unless directed.

| Actor | Position | DEX | Current HP | Loadout |
|---|---|---:|---:|---|
| Guard | (2,2) | 8 | 35 | Left 1H Medium Melee Weapon, right Heavy Pistol with 3 loaded and 3 compatible Basic rounds in reserve |
| Runner | (3,3) | 6 | 9 | Equipped Light Armorjack body SP 11, right Heavy Pistol with 4 loaded, First Aid recorded Base 14 |
| Lookout | (6,2) | 6 | 35 | No armor, held Heavy Pistol with 3 loaded |

1. [x] **Preparation and initiative.** Deploy all three. Reload and check positions, armor, recorded Base and reserves. Lock setup. Roll 9, 7 and 4 respectively. Start round 1 in that order. Verify the crate blocks Guard’s direct shot at Lookout. Close without locking.
2. [x] **Reservation.** Guard uses Actions → Hold an Action → Attack. Choose Runner, both weapons and later queue position 2. End Guard’s turn. Close the prompt and reload. Runner is active. No movement, ordinary Action or equipment handling is available until resolution.
3. [x] **Mixed attack and LUCK.** Choose Resolve Held Action → Declare held attack. Select the melee weapon. Declare 1 LUCK each. Cancel once and check unchanged balances. Repeat and strike with 8 vs 3. Verify 17 vs 10, including no serious wound penalty on reactive Evasion. Close and reload before damage. Both now have 4 LUCK.
4. [x] **Armor and injury.** Apply 6, 6. Verify SP 11 stops 6, HP becomes 3 and actual SP becomes 10. Roll injury 1, 1. Close and reload. Apply Dismembered Arm on the right. Verify one weapon release, HP −2, SP 10 and base penalty 1.
5. [x] **Resume.** Use Guard’s remaining held pistol attack against range DV with roll 2. Verify a miss and 2 loaded rounds. Reload. Resume turn. Runner has the original Action and one standard square after the MOVE penalty. No Death Save yet. End Runner and Lookout explicitly.
6. [x] **Breach and split fire.** Guard shoots the crate with 8. Apply 6, 6, 1. Verify destruction, discarded excess and no injury. Move one square east. Shoot Lookout using range DV with 8 and apply 2, 2, 2. Expect Lookout at 29 HP, Guard’s pistol empty and the Action spent. Reload. End Guard.
7. [x] **Mortality and care.** Reload before Runner’s first Death Save. Roll 3. Confirm 3 + 1 beats the under-BODY requirement, accumulated penalty 1. Stabilize self with First Aid using the intact hand and roll 8. Verify 14 − 4 + 8 = 18 against DV 15. Reload. Expect 1 HP, unconscious, base 1, accumulated 0. End Runner and Lookout.
8. [x] **Run and recovery.** Guard moves from (3,2) to (3,1), uses Run, then selects the Run allowance and moves to (4,1) and south to (4,2). Reload while standing on the destroyed crate. Verify four standard and three Run squares left, no restored cover and no additional cost. End all three slots, including unconscious Runner.
9. [x] **Partial reload and pause.** Reload Guard’s empty pistol. Expect 3 loaded, zero reserve and spent Action. Pause, reload the browser and resume. Confirm balances and the same turn.
10. [x] **Conclusion.** Review Action, Attack, Damage, Injury, Health and Equipment records. Check actors, interruption order, LUCK, ammo and HP. Finish with an outcome, reload, and verify a closed encounter with its log and no active turn.

## Short independent checks

11. [x] **Poor quality.** On a fresh open map use Guard with a Poor Heavy Pistol, two loaded and three in reserve. Fire at a nearby target against range DV with 1 then 5. Expect one round left and a malfunction. No further shot with this weapon. Next turn reload to four while malfunctioned. On the following turn clear it. Reload the browser and verify four loaded, zero reserve, Poor quality and one Action spent clearing.
12. [x] **Shared trigger.** On a fresh map without the crate use the original three participants. Have Guard and Runner reserve pistol attacks against Lookout at position 3. Choose Runner first and forgo. Reload. Guard’s reservation must still require a decision. Forgo and check Lookout has a full turn with no lost ammunition or LUCK.
13. [x] **Strict and Assisted.** Use a fresh Strict encounter. Fail a standalone Perception task named Locate target at DV 24 with roll 2 and an untrained actor. Repeat with the same actor and task. Strict requires improved chances. Repeat in a fresh Assisted encounter, explicitly choose the retry exception, enter an explanation and resolve. Reload and verify the reason in the log.
14. [x] **Sandbox.** Repeat the failed task in Sandbox, choose retry without improvement and resolve. Reload and verify the policy exception. Check unavailable LUCK and invalid dice still cannot be committed.

Record the first failure with step number, mode, actor, expected and observed balances, save indicator and latest event. No additional batch or release action follows automatically.
