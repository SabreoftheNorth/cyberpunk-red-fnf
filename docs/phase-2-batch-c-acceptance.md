# Phase 2 Batch C — owner acceptance

**Accepted by the owner on 2026-12-29. All 20 checks passed with no outstanding defects.** These 20 checks form one continuous encounter. Use disposable data and run `npm run dev`. The development Warehouse remains a preview. Refreshing or replacing an encounter discards the session.

## Setup

- [x] 01. In Edit Mode create a 20 × 15 battlefield. Place a Concrete Wall Section at (4, 2). Verify undo and redo. Create the three actors below without armor or modifiers. Set Guard to Prone on the Status tab. Deploy them on the listed squares.
- [x] 02. Switch to Combat Mode. Choose Assisted and Manual in Prepare initiative. Lock setup and enter the d10 results below. Start round 1. Verify Courier is active at 00:00. Select Scout for inspection and confirm the turn still belongs to Courier.

| Combatant | Sheet | REF | MOVE | Other values | Square | d10 |
|---|---|---:|---:|---|---|---:|
| Courier | Advanced | 8 | 5 | INT 6, LUCK 5, full pool | (2, 2) | 8 |
| Guard | Quick NPC | 6 | 4 | Recorded Perception Base 12 | (7, 2) | 6 |
| Scout | Quick NPC | 5 | 5 | Recorded Perception Base 10 | (9, 6) | 4 |

Use **Actions** for a turn Action. **Skill Check** on the toolbar is standalone adjudication. Confirm **End turn** after each actor's listed steps. A queue interruption is resolved before the interrupted actor continues.

## Round 1 · movement and Action costs

- [x] 03. Open Courier's Actions. Run and Get Up should be disabled. Close and choose Move. Try the origin, wall, Guard's square and a distant open square. None should allow commitment. Preview (3, 3), verify cost 1 and cancel. Confirm position, allowance and history are unchanged.
- [x] 04. Commit (3, 3). Verify Courier moves while Scout remains selected. Choose Actions → Run. Confirm standard 4 and Run 5 remain, and Actions is disabled.
- [x] 05. Move using the Run pool to (3, 5), then use standard movement to (3, 6). Expect standard 3 and Run 3 left. Check both segments in the movement log. End Courier's turn.
- [x] 06. Guard cannot move while prone. Choose Actions → Get Up. Verify standing posture, the spent Action and four movement squares. Commit (7, 3) and end the turn.
- [x] 07. With Scout active, make a standalone Skill Check called **Survey**. Verify the Action remains available. Then choose Actions → Use a Skill for **Search**, Perception vs DV 13. Cancel the locked declaration before rolling. Verify no Action was spent. Repeat and enter d10 3. Total 13 fails and spends Scout's Action. Verify Move remains available. End the turn.

## Rounds 2–3 · held and split Actions

- [x] 08. Verify round 2 at 00:03 and fresh movement with no Run allowance. As Courier choose Actions → Action plan → Hold an Action. Choose Use an Object, task **Open hatch**, target Grid square (3, 7), later queue position #2. Confirm the hold. A second Action is unavailable. End turn.
- [x] 09. Verify the prompt appears at Guard's position. Close it. Confirm ordinary movement and End turn remain blocked. Pause and resume. Execute the held Action with ruling **Hatch opened**. Check the log and confirm Guard still has a full turn. The map should remain unchanged.
- [x] 10. As Guard begin a new multi-turn object task **Lift kit** targeting Self / carried item for 5 seconds. Verify 3/5 seconds recorded and no final ruling yet. End turn. As Scout use Quick object use for **Flip switch**, choosing a target and recording a ruling. Confirm Action spent and log text. End turn.
- [x] 11. In round 3 Courier holds Use a Skill, task **Watch lane**, Perception, target Guard, specified event **Guard reaches stripe**. End turn. Move Guard to (7, 4) and commit. Choose Held Actions → Mark event. Verify Courier's task and target.
- [x] 12. Execute the held Skill Check. Choose Opposed. Verify the acting combatant, skill and defender are locked. Choose Guard's Perception for defense. Spend 1 Courier LUCK, then enter Courier 8 and Guard 2. Expect 15 vs 14, Courier 4 LUCK remaining. Close Results. Verify Guard has 3 movement squares and an available Action.
- [x] 13. Move Guard to (7, 5). Choose Actions → Action plan → Continue Lift kit. Record **Kit lifted** and pay the final installment. Verify completion at 5/5, one Action spent and 2 movement squares left. End turn.
- [x] 14. As Scout begin a new 7-second Use a Skill task **Scan corridor**, Perception, target Self. Expect 3/7 seconds, no dice and no new check result. End turn.

## Rounds 4–7 · interruptions, expiry and regression

- [x] 15. Courier and Guard each hold a different object use for queue position #3. End both turns. At Scout's position choose which hold goes first. Forgo both in sequence. Confirm Scout's Action and movement remain intact.
- [x] 16. Skip Scout's installment. Try confirming End turn without a ruling. Verify a choice is required. Select Retain progress. Confirm the log records retention at 3/7.
- [x] 17. Round 5, have Courier begin a 6-second object task **Move case**. End Courier's and Guard's turns. As Scout continue Scan corridor. Confirm 6/7 seconds and no roll. End turn.
- [x] 18. Round 6, skip Courier's installment and choose Cancel task when ending the turn. Verify cancellation in the log. End Guard's turn. Continue Scan corridor as Scout. Verify the locked skill and task, then resolve against DV 13 with d10 4. Total 14 succeeds. Verify one result, 7/7 seconds and a spent Action. End turn.
- [x] 19. Round 7, verify Move case is no longer offered. End Courier's and Guard's turns. Have Scout hold an object use for an event that never occurs. End turn and verify the expiry warning before confirmation. Expect an expired hold, round 8 at 00:21 and no carryover.
- [x] 20. Inspect the Movement and Action log entries, path details, task decisions, manual rulings and Held Action statuses. Verify measuring and inspecting do not move anyone, pause prevents execution, and no attack or damage controls are enabled. Resume and finish the encounter. Verify the partial round adds no time.

Report any failed item number with the actor, round, inputs and observed result. Owner approval is required before committing Batch C or starting Batch D.
