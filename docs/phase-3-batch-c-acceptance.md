# Phase 3 Batch C · Owner acceptance

Accepted by the owner after 12/12 checks passed. Use a disposable browser profile at 1920 × 1080. A new battlefield replaces that profile's rolling save. The positions below are the coordinates shown in the declaration dialog. Use the relative offsets if the canvas labels differ.

## Setup

Create a blank 12 × 12 battlefield. Put a Concrete Wall Section at (5,2). Prepare three Quick NPCs with REF 8, MOVE 5, LUCK 5 and their LUCK pools enabled. Deploy Guard at (2,2), Runner one square diagonally away at (3,3) and Hidden six squares east at (8,2), behind the wall.

Give Guard a Heavy Pistol selected in the right hand with four loaded rounds, a 1H Medium Melee Weapon in the left hand and a stowed SMG with an empty magazine. Keep Runner unarmored. Enter Combat, prepare initiative with mixed or manual dice, lock setup and record 10, 7 and 3 respectively. Start round 1 and wait for Saved.

## Checks

1. [x] **Control and readiness.** Open Declare attack. Confirm no target is preselected. The stowed SMG must require drawing. Return to the Heavy Pistol and choose Runner. Confirm Handgun Base, ROF 2, 2 m/yd, both lines clear and range DV 13.
2. [x] **Defense choice.** Confirm effective REF 8 requires a deliberate choice between range DV and Evasion. Select Evasion and enter 2 attacker LUCK and 1 defender LUCK. Check that exceeding either pool prevents locking.
3. [x] **Unrolled lock.** Restore the valid amounts and lock. Verify both declarations, no result or roll button, unchanged HP, armor, four loaded rounds, Action and LUCK. Close. Verify Pending attack is available, other turn commands are blocked and storage shows Draft · memory only. Reopen the same declaration.
4. [x] **Reload while pending.** Reload the page without cancelling. Verify the pre-lock turn, unchanged resources, no pending declaration and no saved lock event. Open Declare attack again.
5. [x] **Cancel and log.** Choose Guard's pistol against Runner, select range DV and lock. Cancel the declaration. Verify the Action is available. Filter by Attack and inspect the paired entries, participant, DV, distance, transaction IDs, references and no expenditure.
6. [x] **Obstruction.** Choose Hidden with the pistol. Expect 12 m/yd, DV 15 and separate sight and attack obstruction messages. Lock must be unavailable.
7. [x] **Cover endpoint.** Choose the intervening Concrete Wall Section itself. Expect 6 m/yd, DV 13 and no Evasion choice. Lock and cancel. Verify intact cover HP, unchanged ammunition and no damage event.
8. [x] **Melee.** Explicitly choose the held 1H Medium melee weapon against Runner. Expect 2 m/yd and opposed Evasion. Lock and cancel. Confirm melee against Hidden is beyond reach and that melee against the wall is gated.
9. [x] **Movement and revalidation.** Move Guard one square west to (1,2). Reopen the dialog. Runner is now 4 m/yd away and outside melee reach. The wall is 8 m/yd away with pistol DV 15. Verify the move remains paid and the Action is available.
10. [x] **Equipment integration.** Close the dialog. Drop the melee weapon and confirm. Draw the empty SMG into the free left hand after affirming access. Confirm the dropped weapon is absent from attack choices and the SMG requires reloading. Choose the still-held pistol, declare against Runner and cancel. Verify the SMG remains selected in Weapons.
11. [x] **Action and lifecycle.** Stow the SMG for an Action. Confirm declarations are disabled for the spent turn. Pause and verify no declaration controls are offered. Resume and end the turn. Confirm the controls now belong to Runner.
12. [x] **Committed recovery.** Wait for Saved, reload and verify the correct actor, positions, original pistol ammunition, LUCK, ground item, stowed SMG and declaration history. Verify there is no pending attack and no hit, damage, armor or injury result. Finish the encounter and confirm declarations remain unavailable.

Edge-mounted sections, transparent blockers and the four-directional movement setting have automated coverage. The standard editor creates cell-mounted objects. No special map import is required for these owner checks.

Report the first failing step with the selected weapon, target, expected values and observed result. The owner authorized the local commit and Batch D only.
