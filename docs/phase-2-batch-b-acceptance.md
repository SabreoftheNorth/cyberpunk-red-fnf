# Phase 2 Batch B — owner acceptance

**Accepted by owner on 2026-12-28. All 20 manual checks passed.** Use disposable data. The following 20 checks cover commands, dice, initiative and lifecycle. Run `npm run dev` and use the local address, preferably at 1920×1080. Reloading or replacing the encounter discards the session. Battlefield files contain layout only.

## Setup and eligibility

- [x] 01. Confirm the development Warehouse still shows its preview toolbar. Inspect a token, measure distance, switch to Edit Mode and create a new battlefield. Test paint, undo and redo. In Combat Mode, open Prepare initiative with nobody deployed. Lock setup should be unavailable.
- [x] 02. Return to Edit Mode. Create an Advanced character **Courier** with REF 7, MOVE 5, INT 6, LUCK 5, WILL 5, BODY 8 and Solo rank 1. Keep full HP and LUCK. Leave Perception untrained. Create **Guard** as a Quick NPC with REF 6, MOVE 4 and recorded Perception Base 12. Leave Guard's LUCK unavailable. Deploy both on different squares and leave a third actor in reserve.
- [x] 03. In Edit Mode, temporarily set Guard to 0 HP. In Combat Mode, verify preparation flags the unsupported wound state and blocks setup. Restore full HP in Edit Mode. Confirm the reserve actor stays outside the queue.

## Initiative

- [x] 04. Choose Assisted and Mixed. Set Courier's Initiative Reaction to 2 and verify the rank limit. Set it to 1 and lock setup. Confirm the editor is locked, no dice have rolled, and closing then reopening the queue preserves progress.
- [x] 05. Enter Courier 4 and Guard 6. Both should total 12. Confirm Start round 1 stays unavailable. Repeat the same pair for another tie. Try 0 and 11 and verify neither can be recorded.
- [x] 06. Enter Courier 10 and Guard 1. Expect tiebreak totals 18 and 7, no extra dice and no LUCK spend. Verify original scores stay 12, both reroll passes remain visible, and Courier leads. Combat starts only on Start round 1.
- [x] 07. Start round 1. Verify 00:00, Courier active, Move 5 sq and Action available. Select Guard on the timeline, roster and map. Inspect Guard while Courier remains active. Verify editing, attacks and movement execution remain unavailable.

## Standalone Skill Checks

- [x] 08. Select Courier and choose Skill Check. Use task **Scout**, Perception, DV 13, Manual and 2 LUCK. Lock declarations. Check Base 6, close and reopen Pending check. Verify edits and turn advancement are unavailable. Cancel before rolling. LUCK should remain 5.
- [x] 09. Repeat Scout with the same declaration. Enter 10 then 1. Confirm exactly one additional die, total 19, success by 6 and 3 LUCK remaining. Inspect Results again. Confirm no second charge and unchanged turn budgets.
- [x] 10. Use Courier for **Escape** against Guard, both Perception, both Manual, no LUCK. Enter Courier 8 and Guard 2. Verify totals 14 and 14, defender success, and that Guard's Base stays 12. Check the two roll records in the log.
- [x] 11. Retry Escape with Courier against Guard. Confirm an explanation of improved odds is required. Choose the Assisted exception, enter a reason and resolve. Verify the log warning includes the reason. No exception should be recorded for a cancelled declaration.
- [x] 12. Use Guard for **Trace**, Manual, DV 13. Approve Scout as a related success. Approve extra time of 12 seconds on a 3-second task. Try 11 first and confirm rejection. Choose low lighting (−1). With 12 seconds approved and d10 2, expect 12 + 1 + 1 − 1 + 2 = 15. Confirm Scout can no longer supply a bonus and the clock stays unchanged.
- [x] 13. Use Courier for **Unlock**, Manual, DV 13 and 1 LUCK. Enter 6. Expect a failed tie and 2 LUCK left. Retry with an improved-odds explanation and a named +2 adjustment. Enter 1 then 10 with no LUCK. Expect 6 + 2 + 1 − 10 = −1 and no further die.
- [x] 14. Resolve a mixed opposed check with one automatic side and one manual side, with no LUCK on either side. Confirm the manual side must supply all required dice before either total appears. Check the recorded dice sources, totals and winner in Results.

## Clock and lifecycle

- [x] 15. Pause, inspect Queue and Results, and try editor shortcuts. Confirm current turn, budgets, LUCK and time remain fixed. Resume. Open End turn and close without confirming. Confirm the same actor remains active.
- [x] 16. Confirm End turn for Courier. Guard gets Move 4 sq and an available Action at 00:00. End Guard's turn. Confirm round 2 at 00:03. Finish two more complete rounds. Expect round 4 at 00:09 with Courier active and 2 LUCK remaining.
- [x] 17. Review the log for ordered turn and round boundaries. Try category, warning severity, search, reset and collapse. Check that preview entries are absent. Finish with a negotiated outcome and summary. Verify the partial round adds no time, no active turn remains and Queue and Results remain accessible.
- [x] 18. Start a fresh battlefield from the closed session. Verify an empty roster, fresh editor history and no prior combat entries. Deploy one participant, choose Automatic, lock setup, roll once, close the queue and confirm abandonment. Verify there is no victory or other conclusion.

## Enforcement modes

- [x] 19. On a new battlefield deploy one actor with MOVE 0. Choose Strict and Manual. Verify there is no automatic roll option. Start combat and confirm Move 0 with an available Action. Fail a DV 29 check with d10 2 and a low Base. Verify the same task requires improved odds with no override option. End turn and verify a single actor wraps the round.
- [x] 20. Repeat a failed task in a new Sandbox encounter. Explicitly choose retry without improvement, resolve and verify the policy warning. Check that an invalid die or unavailable LUCK still cannot be used. Pause, then finish or abandon and verify the session stays closed.

Report failed item numbers with actor, phase, inputs, observed result and expected result. Batch C and the Batch B commit each require explicit owner approval.
