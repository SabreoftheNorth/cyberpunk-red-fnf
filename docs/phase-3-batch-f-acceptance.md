# Phase 3 Batch F · Owner acceptance

Owner accepted all 13 checks. Use a disposable profile at 1920 × 1080. Wait for **Saved** before every reload. A new battlefield replaces the rolling save. For later scenarios finish the current encounter and recreate the setup.

## Setup

Use an empty 12 × 12 grid with two adjacent Quick NPCs. Both have REF 8, BODY 8, MOVE 5 and manual maximum HP 35. Use Standard weapons, no LUCK expenditure, Strict mode, manual dice and no situational bonuses. Leave unspecified skills untrained. Roll initiative 10 for Guard and 7 for Runner.

| Actor | Position | DEX | HP | Equipment and skills |
|---|---|---:|---:|---|
| Guard | (2,2) | 8 | 35 | Selected 1H Medium Melee Weapon in left hand, Heavy Pistol with four loaded rounds in right |
| Runner | (3,3) | 6 | 9 | Light Armorjack equipped on body at SP 11, loaded Heavy Pistol in right hand, First Aid recorded Base 14 |

## Injury, mortality and recovery

1. [x] **Reaction.** Strike Runner with attack 8 against Evasion 3. Check 16 beats 9. Runner is Seriously Wounded and the −2 Action penalty does not affect reactive Evasion. Apply damage 6, 6. Effective SP 6 leaves HP 3 and actual SP 10. Guard has one ROF 2 attack left.
2. [x] **Pending injury.** Close and reload. Confirm the paid attack is locked at Resolve consequences. Roll injury 1, 1. Close and reload before choosing a side. Verify Dismembered Arm remains ready to apply, HP 3 and no new roll.
3. [x] **Forced release.** Choose right and apply. Expect HP −2, SP 10, base penalty 1, accumulated 0 and Runner’s pistol dropped on the same square. Reload and verify one injury, one drop and no additional costs. End Guard’s turn.
4. [x] **Death Save.** Close and reload before rolling. Other play is blocked. Roll 3. Verify 3 + 1 is below BODY 8. Runner survives, accumulated becomes 1, MOVE is 1 and the Action penalty is −4. Reload to verify no second save is due. Verify the disabled right hand is unavailable.
5. [x] **Self-care.** Choose Stabilize, Runner, First Aid and no injured hand. Check DV 15. Cancel the locked check once and verify no charge. Repeat and roll 8 for 14 − 4 + 8 = 18. Expect 1 HP, unconscious until 60 s, base 1, accumulated 0 and Action spent. Reload, inspect and explicitly end Runner’s turn.
6. [x] **Renewed damage.** Guard cannot strike the unconscious target. Use the pistol against range DV 13 without Evasion. Roll 8, then 5, 5, 1. Confirm mortality. Expect HP 0, SP 9, stabilization cleared, three rounds left and no extra injury or accumulated penalty for crossing zero.
7. [x] **Overlapping triggers.** Fire again with 8, then 6, 6, 1. Expect HP −4, SP 8, two rounds left, spent Action, base 1 and accumulated 1. Roll injury 1, 1. Verify duplicate rejection and unchanged HP. Roll 2, 2 and apply Collapsed Lung. Reload at HP −9 with base 2, accumulated 1 and a second injury due.
8. [x] **No recursion.** Roll 4, 5 and apply Torn Muscle. Verify HP −14, SP 8, three total injuries and no further rolls. Review Attack, Damage, Injury and Health records. Confirm one +1 for already-mortal damage and no additional ablation from either bonus.
9. [x] **Failure and eligibility.** End Guard’s turn. Despite unconsciousness Runner must save. Roll 5. The total 5 + 2 + 1 equals BODY 8 and fails. Reload and check death persists. End Runner’s slot explicitly. Guard cannot attack or stabilize Runner. Finish the encounter and reload to check the log.

## Additional boundaries

10. [x] **Movement.** Start fresh with Runner at 35 HP. Repeat step 1, roll injury 2, 3 and apply Broken Ribs. Expect HP 24. End Guard’s turn. Move Runner two squares and end turn without loss. Pass Guard’s turn. Move Runner one square then two more, reload and end turn. Verify HP 19 after exactly one 5 HP loss. Reload again.
11. [x] **Hand penalty.** Start fresh with Runner at 35 HP. Repeat step 1, roll 5, 6 and apply Crushed Fingers to the right hand. End Guard’s turn. Check the pistol stays held. Compare a standalone Action check marked left versus right. Only right takes −4. Fire at Guard against DV 13 with 9. Verify 8 + 9 − 4 ties and misses.
12. [x] **Access and retries.** Use the original setup with Runner LUCK enabled at 5/5. Move Guard two squares west. Attempt to stabilize Runner from there and verify rejection without cost. Move back. On Runner’s turn try self-care with First Aid and roll 1 then 5. The −2 wound penalty and critical failure spend the Action without stabilizing. On Runner’s next turn verify an unchanged strict retry is blocked. Declare genuine improved odds by spending one pre-roll LUCK point, explain the improvement and succeed with 8. Verify HP remains 9.
13. [x] **Wake clock.** Repeat steps 1–5. Pass turns without new damage, checking Runner cannot act while unconscious. At 57 s reload and confirm unconsciousness persists. At 60 s confirm one wake event. Runner’s next turn allows normal conscious play with the injury and serious wound still in force. Reload to check the timer is cleared.

For a failure record the step, dice, active actor, HP, SP, both penalties and last saved state. Automated coverage also checks all eleven results, automatic dice, lost leg restrictions, two-handed release, blocked access, Paramedic, natural 10, Spinal Injury expiry, tampered records and stale commands.
