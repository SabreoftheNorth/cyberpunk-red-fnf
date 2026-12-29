# Phase 2 · Final integrated owner acceptance

**Phase 2 officially accepted on 2026-12-29. The owner confirmed all 13 integrated checks passed.**

## Reproduction instructions

Use a disposable browser profile at 1920 × 1080 and the same `npm run dev` URL throughout. Creating or importing a map replaces this origin's rolling save. Wait for **Saved** before refreshing, then verify **Restored** at the same revision. For draft checks wait before opening the draft. No campaign data is needed.

Use a single encounter. Leave modifiers, Solo allocations and unrelated skills empty. Use full HP and standing posture.

| Actor | Sheet | Preparation | Deployment |
|---|---|---|---|
| Courier | Advanced | BODY 6, WILL 5, REF 8, DEX 6, MOVE 7, INT 6, Perception level 2, LUCK 5/5, worn Medium Armorjack on body, standard Medium Pistol | Crew at (2, 2) |
| Guard | Quick NPC | REF 6, MOVE 4, INT 5, recorded Perception Base 12, no armor or LUCK | Guards at (8, 2) |

## Editor to initiative

- [x] 01. Create a 20 × 15 map. Paint terrain away from the actors. Place a Concrete Wall Section at (5, 6), undo and redo. Add Crew and Guards with Crew hostile toward Guards. Create and deploy both actors. Undo and redo Guard's deployment. Check roster, faction presentation and positions.
- [x] 02. Export a battlefield template. Refresh and inspect the restored sheets. Expect Courier HP 40, body SP 12, effective REF 6, DEX 4 and MOVE 5. Verify pistol, Guard's Base 12 and the wall. Confirm editor undo history starts empty after recovery.
- [x] 03. Switch to Combat Mode. Check distance and path from (2, 2) to (3, 3) on ordinary open ground. Expect one grid square and 2 m/yd grid equivalent. Check sight across the wall from (4, 6) to (6, 6). Verify obstruction, no Action cost and no combat events. Return to Inspect.
- [x] 04. Prepare Assisted, Manual combat. Roll 7 each, then Courier 10 for the tie. Refresh and reopen Resolve initiative. Enter Guard 1. Check the preserved 13 scores, tie results 16 and 7, Courier first, no critical dice or LUCK expenditure. Start combat at round 1, 00:00.

## Turn economy, holds and tasks

- [x] 05. Select Guard for inspection. Move Courier to (3, 3), take Run and spend two Run squares to (3, 5). Pause and refresh. Expect Courier active, standard 4, Run 3, Action spent. Resume and spend one standard square to (3, 4). Confirm the recorded route and end turn.
- [x] 06. Guard begins **Lift case**, a five-second Use an Object task targeting Self / carried item. Confirm 3/5 seconds and spent Action. End turn. Check round 2 at 00:03, Courier's fresh movement and no Run grant.
- [x] 07. Courier holds Use a Skill, Perception, **Watch lane**, target Guard, event **Crosses stripe**. End turn. Move Guard to (8, 3) and mark the event. Close the prompt and refresh. Expect a blocked Guard turn, three standard squares left and a pending hold.
- [x] 08. Execute the held Action with opposed Perception and 1 Courier LUCK. Lock, enter dice and refresh before resolving. Verify no report or charge. Reopen Resolve Held Action and repeat with Courier 8 and Guard 4. Resolve, refresh and check 17 versus 16, Courier LUCK 4, one report and Guard's Action still available.
- [x] 09. End Guard's turn without contributing to Lift case. Confirm a ruling is required and choose retain. In round 3, use Courier's quick object Action **Flip switch** with ruling **On**. End turn. Guard pays the final installment with ruling **Lifted**. Confirm 5/5, one outcome, Action spent and no automatic map change. End turn.

## Audit, conclusion and reuse

- [x] 10. In round 4 at 00:09, Courier makes a standalone Perception check **Survey** vs DV 13, d10 4 and 1 LUCK. Confirm a failed 13, LUCK 3 and Action still available. Refresh. Retry the same task with the Assisted exception **Owner ruling**, no LUCK and dice 10 then 2. Expect 20 and one override warning.
- [x] 11. Enlarge the log. Filter by round 2, Guard and dice. Inspect the opposed results, actor and interrupted turn, modifiers, LUCK and rule pages. Reset and search for the transaction ID. Check the ordered events, retained task ruling and override reason. Confirm rejected attempts never produced extra outcomes.
- [x] 12. Finish with negotiated outcome and summary **Access granted**. Refresh. Confirm completed status, 00:09, preserved positions and balances, queue, Results and log. No active turn, rerolls or extra resource costs.
- [x] 13. Create a fresh battlefield and import the earlier v1 template. Confirm the replacement warning, preserved terrain and wall, empty roster and clean combat history. Refresh and check the fresh preparation state.

Record failures with the step, visible revision, actor, round and relevant transaction ID. Prior individual checks remain in the Batch A–D acceptance guides. Storage failure injection and stale command tests are covered by the automated suite.
