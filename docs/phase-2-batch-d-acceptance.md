# Phase 2 Batch D · Owner acceptance

**Accepted on 2026-12-29. All 23 owner checks passed with no outstanding defects.** Use disposable data in a separate browser profile. Start `npm run dev` and keep the same URL, including port. A new or imported battlefield replaces this site's one recovery save. **Reload** means wait for **Saved** in the header, refresh the browser, check **Restored** at the same revision and compare the encounter and latest log sequence. For a draft, wait for Saved before opening it, then reload while it is still a draft. Reopen the relevant panel if needed.

## Preparation and queue

- [x] 01. Start with an empty profile. Confirm the Warehouse shows the development preview log. Open the save indicator and verify that preview changes are excluded. Create a 20 × 15 battlefield in Edit Mode. Paint a short strip away from the actors. Undo, redo and reload. Check that the strip survives and editor undo history is empty.
- [x] 02. Create and deploy the two participants below with full HP, no modifiers and no Solo allocations. Give Courier Light Armorjack on the body and a standard pistol. Record the HP and gear. Open a roster edit, type a different name without applying it and refresh. Confirm both original names, HP, armor, equipment, posture and positions in Edit Mode.
- [x] 03. Export a battlefield template for later. Switch to Combat Mode, choose Assisted enforcement and Manual dice, lock setup and record only Courier's 5. Reload. Open Resolve initiative. Verify Courier's 13 and that only Scout needs an initial roll.
- [x] 04. Enter Scout's 7. Both scores should be 13. Enter Courier's tie die of 10 and reload. Verify both original scores, Courier's tie result of 18 and only Scout pending. Enter Scout's tie die of 1. Check the order, tie results 18 and 7, no extra dice and no LUCK spent. Start round 1.

| Actor | Sheet values | Start |
|---|---|---|
| Courier | Advanced, REF 8, MOVE 5, INT 6, Perception level 2, LUCK 5 of 5 | Standing at (2, 2) |
| Scout | Quick NPC, REF 6, MOVE 4, Perception Base 12 | Prone at (8, 2) |

## Movement and turns

- [x] 05. Select Scout for inspection. With Courier active, preview movement to (3, 2) and refresh without committing. Verify Courier at (2, 2), 5 standard squares, available Action, round 1 at 00:00 and no movement event.
- [x] 06. Commit Courier to (3, 2), choose Actions → Run and spend two Run squares moving to (3, 4). Reload. Verify standard 4, Run 3, spent Action and the exact destination. Check the log for both routes, costs and Run grant.
- [x] 07. Pause, reload, verify the frozen turn and balances, then Resume. Spend one standard square to (3, 5). Verify both pools now have 3. End turn, confirm Scout needs Get Up, use it and reload. Verify standing posture, spent Action and 4 movement squares.
- [x] 08. End Scout's turn and reload. Verify Courier starts round 2 at 00:03 with 5 standard squares, no Run grant and an available Action. Check the log for turn end, round end, round start and turn start in order.

## Holds and installments

- [x] 09. As Courier choose Actions → Action plan → Hold an Action. Choose Use an Object, **Open hatch**, Self / carried item and queue position 2. Reload before ending the turn. Verify the waiting trigger, target and reserved Action.
- [x] 10. End Courier's turn. Close the interruption prompt, pause and reload. Resume and open Resolve Held Action if needed. Verify Scout has no ordinary controls until resolution. Enter **Hatch opened** and execute. Verify Scout still has a full turn and the log records Courier's ruling during Scout's turn.
- [x] 11. As Scout start a multi-turn object task **Lift crate**, Self / carried item, 5 seconds. Reload. Confirm 3/5 seconds, spent Action and no final ruling. End turn.
- [x] 12. As Courier hold Use a Skill, Perception, **Watch crossing**, target Scout, event **Crosses stripe**. End turn. Commit Scout to (8, 3), then choose Held Actions → Mark event. Reload. Verify the interruption remains, with Scout at (8, 3) and 3 movement squares left.
- [x] 13. Execute the held Skill, choose opposed Perception and declare 1 Courier LUCK. Lock declarations. Enter dice without resolving and refresh. Verify no pending check, new result or LUCK cost, and the interruption still requires an owner decision.
- [x] 14. Execute again with the same inputs, Courier 8 and Scout 4. Resolve and reload. Verify 17 versus 16, Courier LUCK 4, one report, no repeated prompt, Scout's Action available and 3 movement squares remaining. Check both sides in Results.
- [x] 15. End Scout's turn without paying the task. Choose retain progress and reload. Verify the ruling and round 4 at 00:09. End Courier's turn. As Scout select Lift crate, enter **Crate lifted** and pay the last installment. Reload and verify 5/5, one outcome and spent Action.

## Checks and event log

- [x] 16. End Scout's turn. As Courier make a standalone Skill Check called **Survey**, Perception vs DV 13, with 1 LUCK and d10 4. Reload. Confirm 13 fails on a tie, LUCK is 3, Action remains available and Results contains the failed attempt.
- [x] 17. Retry **Survey** as Courier, same DV. Verify the retry prompt survived. Choose the Assisted exception without improvement and enter **Owner ruling**. Use no LUCK and roll 10 then 2. Resolve and reload. Confirm total 20, one additional die, unchanged LUCK and the warning with reason, authorization and p. 130 reference.
- [x] 18. Enlarge the log. Combine round 3, Scout and dice filters. Verify the opposed check includes Scout as target and defender. Expand the results and check signed dice, Skill Base, LUCK, actor, turn, time, sequence, rule pages and transaction. Reset and search by the copied transaction ID. Verify only that transaction appears. Check warning filtering, auto-scroll, collapse and compact view.
- [x] 19. Finish with outcome negotiated and summary **Doors open**. Reload. Verify completed status, outcome, summary, unchanged 00:12, queue and log. No active turn, reroll, extra resource use or implicit restart should occur.

## Compatibility and storage

- [x] 20. Create a new battlefield after conclusion. Confirm the replacement warning. Import the template exported in step 03, then reload. Check the layout without combatants, LUCK, old events or tasks. Export again and confirm the battlefield format remains version 1.
- [x] 21. Add and deploy one disposable participant. Lock setup, abandon during initiative and reload. Confirm abandoned status, no active turn and the closing log event.
- [x] 22. Open the same URL in a second tab. From the concluded encounter create **Winner** in tab one and wait for Saved. Create **Later tab** from the stale view in tab two. Verify the conflict warning in tab two, continued in-memory editing and recovery of Winner when tab two reloads.
- [x] 23. In a separate throwaway profile with site storage blocked, open the app. Verify the memory-only warning, inspect the recovery details and try editing. Re-enable site storage and reload on the same origin. Check that ordinary saving is possible again. Where the browser cannot selectively block storage, record this check as unverified.

For repeatable failure injection without touching a campaign, run `npm run test -- tests/integration/persistence`. Tests cover malformed data, unsupported versions, invalid outgoing state, read timeout, quota failure, retry and competing writes. See [recovery behavior and limits](encounter-recovery.md).
