# Phase 2 Batch A — owner acceptance

**Accepted by owner on 2026-12-28. All 16 checks passed, including armor penalties and non-stacking SP. No outstanding defects.** Use synthetic data in a disposable encounter. Battlefield JSON saves the layout only. Refreshing or replacing the encounter loses the roster. Complete the history checks before switching modes.

Start with `npm run dev`, open the local address at 1920×1080 and select Edit Mode. The default Warehouse is an active development fixture.

## Preparation and sheets

- [x] 01. Confirm the Warehouse has no sheet editing controls. Create a new battlefield and verify the left roster offers Quick NPC, Advanced and Manage factions.
- [x] 02. Create Crew and Security. Set Crew towards Security to hostile. Save and verify Undo and Redo restore both factions and the relationship.
- [x] 03. Create an Advanced actor in Crew. Enter all ten STATs, including BODY 8, WILL 5, EMP 6, REF 7, LUCK 5. Expect 45 HP, Serious below 23 HP and base Death Save 8. Record 39 current HUM out of 60 and expect effective EMP 3. Record 2 remaining LUCK.
- [x] 04. Record two Roles, a Level 9 skill and two different Language specializations. Confirm the editor permits the existing sheet without Lifepath, point budgets or starting purchases. Verify duplicate specializations cannot be added. Check the double-cost markers.
- [x] 05. Record a Heavy Pistol with 8 loaded rounds, a hand, an active selection and reserve ammunition. Check that 9 loaded rounds cannot save. Try a second pistol and verify the occupied hand is unavailable.
- [x] 06. Add a Bodyweight Suit. Change body SP to 6. Verify head SP remains 11, wearing toggles both tracks, and a second suit cannot be worn at the same time. Save and check the inspector.

## NPCs and calculations

- [x] 07. Create a Quick NPC in Security with REF 6, manual maximum HP 35, current HP 18 and no LUCK. Add worn Heavy Armorjack and Handgun Base 12. Leave Included REF automatic. Expect REF 4, Base 12, and Lightly Wounded.
- [x] 08. Reopen the NPC. Verify Included REF 4. Unequip armor and expect Base 14. Re-equip and expect 12. Under Status add a named +2 Handgun modifier. Confirm Base 14, then mark the modifier already included on Skills and expect 12 again.
- [x] 09. Add Flak to the other location. Expect REF 2 from the single −4 penalty. Check that overlapping armor uses the highest current SP at each location. Confirm armor cannot reduce MOVE below zero.
- [x] 10. Set the NPC to 17 HP and Prone. Verify Seriously Wounded and posture. Set HP to zero and check Mortally Wounded while still alive. Verify no automatic death roll or turn change. Restore the desired HP and posture.
- [x] 11. Check friendly, hostile and unaffiliated presentation. Change the faction perspective and confirm one-way relationships stay directional. Confirm every actor remains manually controlled.

## Editor and scope regression

- [x] 12. Deploy, reposition, edit a deployed sheet and verify the position remains intact. Return to reserve, then Undo and Redo.
- [x] 13. Duplicate the equipped actor. Verify a new reserve entry. Change the copy's ammunition, armor, name and HP. Confirm the original remains unchanged.
- [x] 14. Cancel an edited draft and a removal. Confirm no encounter changes. Confirm removal, undo it, then redo it. Check selection and deployment tools for stale references.
- [x] 15. Confirm keyboard navigation, Escape confirmation and form scrolling. Verify editor shortcuts do not undo battlefield changes inside a dialog. Check terrain painting, objects, measurement, pan and zoom.
- [x] 16. Switch to Combat Mode and back. Check that actor data survives, editor history clears and no attack, initiative or turn execution is enabled. Finally export and reimport a disposable battlefield. Verify layout reuse starts a fresh preparation encounter without the prior roster.

Record any failure with the check number, entered values and observed result. Batch B requires separate owner approval.
