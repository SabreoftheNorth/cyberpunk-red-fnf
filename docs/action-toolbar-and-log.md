
# Action Toolbar and Combat Log

## Purpose

Phase 0.5.6 introduces the structured action
toolbar and combat log interface.

## Phase 2 Batch B

A fresh preparation encounter uses CombatControls in Combat Mode. The active toolbar shows the actor, remaining squares, Action state, dice and enforcement mode. Queue and Results expose roll details. The owner confirms End turn or Finish. Pause blocks rolls and advancement. A locked check must resolve or be cancelled first. Closing the dialog keeps the declaration pending.

`dispatchCombat` validates the expected workspace revision and routes a strict command through `src/domain/combat/commands.ts`. Successful commands publish an encounter, a new revision, a transaction with ordered events and an independent snapshot together. A rejection leaves the prior store and history in place. Combat history is separate from editor undo. Declarations and resolved reports live alongside that history in the in-memory session. A serialized encounter alone cannot restore them.

The existing log panel displays `sessionLog` entries projected from committed events. Each event carries its own actor, round, turn, elapsed time and transaction context. Preparation starts empty. Only the development fixture uses the preview messages.

## Phase 2 Batch C

The live toolbar follows the current actor. **Move** opens a preview using the selected allowance. Click a stopping square on the map and choose **Commit move** or **Cancel move**. The path overlays the battlefield. A change to another viewport tool cancels plotting. The normal measurement tools remain independent. The store recalculates each route from the current revision.

**Actions** offers Get Up, Run and Use a Skill. The **Action plan** selector offers quick object use, multi-turn tasks, holds and continuing a task. **Skill Check** on the main toolbar remains a standalone adjudication tool. Object rulings are recorded without inventory or map changes. On a missed installment, End turn requires a separate owner decision for each task.

**Held Actions** lists waiting holds and allows the owner to mark a specified event. A later queue position prompts at the start of that turn. Resolve or forgo each triggered hold before continuing. Closing a prompt keeps it pending. Use **Resolve Held Action** to reopen it. At the last position, End turn warns about expiring holds.

The existing log displays movement paths, costs, Action outcomes, task progress, interruption rulings and hold status changes. See the [Batch C checklist](phase-2-batch-c-acceptance.md).

## Phase 2 Batch D

**Enlarge log** gives calculations more room. **Compact log** returns to the tactical layout. Filter by participant, round (including setup), severity and category, then search text, rule pages, event IDs or transaction IDs. **Reset** clears the filters. Expand **Details** for the original actor, transaction, time, turn owner, printed references and recorded decision or calculation. A Held Action records its original trigger, target and payment. Check results include signed critical dice, modifiers and LUCK before and after. Locked rosters supply display names.

The header opens [local recovery details](encounter-recovery.md). Pending checks remain available after closing the dialog within the tab. Reload discards the unrolled check and retains the preceding successful save. Completed reports, owner rulings, task progress and triggered interruptions survive a successful save.

## Development fixture toolbar

The toolbar follows the active initiative
combatant, independently of UI selection.

The current acting turn must match the
active combatant and encounter round.

Standard and Run movement budgets are
displayed separately.

Action availability and remaining Attack
Action capacity use existing domain state.

Attack capacity is not equivalent to the
number of attacks remaining.

Weapon attack profiles are resolved from
the active weapon's catalog definition.

Profile selection is a UI-only operation.

## Combat Log

The log consumes CombatLogState and
CombatLogEntry domain objects.

Supported presentation features include:

- Category filtering.
- Severity filtering.
- Case-insensitive text search.
- Expandable entry details.
- Sequence ordering.
- Automatic scrolling.
- Collapsible panel.
- Visible entry counts.

The live panel also supports round and involved-combatant filters.

Filtering does not modify original entries.

## Development Preview

The preview log contains six structured
development messages.

These are not resolved combat events.

No initiative rolls, attacks, movement,
damage or resource expenditure are executed.

## Preview limitations

- All execution controls remain disabled.
- Full action eligibility is not evaluated.
- Attack profile selection is local UI state.
- No encounter transaction integration.
- No actual combat event generation.
- No persistent log storage.
- Participant and round filters are available in live encounters.

## Verification

Presentation helpers and preview log
generation have deterministic unit tests.

Browser interactions are verified manually.

## Phase 3 Batch B · Weapons

Open **Weapons** during the active turn, including after spending the Action. Pending checks, movement planning, pauses and Held Action interruptions keep their existing controls. Each accepted weapon operation closes the dialog. Reopen for a fresh revision and a new accessibility declaration. The dialog lists carried gear, legal grips, reload amounts and ground coordinates. Dropping requires confirmation because pickup is deferred.

The Equipment filter displays committed `weapon.handled` events with free or paid status. Expand details for the exact instance, draw confirmation and grip, drop position, or transferred quantity and compatible reserve totals. The standard event audit contains the actor, round, turn, transaction, ordering and applicable Core references. Selection is labeled as an application control. No separate charge is generated from a log entry.

## Phase 3 Batch C · Declare attack

During an uninterrupted turn with an available Action, open **Declare attack**. The active selection can prefill the weapon. Choose a target explicitly. Weapons are identified by instance and grip. Cover choices identify the object and section coordinates. Invalid readiness, obstruction and reach are explained before locking. A defender eligible for ranged Evasion requires an explicit choice. Independent LUCK fields default to zero. The locked summary shows the range reference alongside the actual defense choice.

**Close** leaves the lock in memory. **Pending attack** reopens it. **Cancel declaration** releases the turn without rolling or paying any cost. Filter the log by Attack to see the actor, target, defense, declared LUCK and declaration ID. The pair remains after successful autosave and reload. No resolution control exists in this batch.

## Phase 3 Batch D · Live ranged attacks

**Fire single shot** appears on a locked ordinary firearm declaration against a combatant. Manual checks ask for the extra d10 on a 1 or 10. Mixed mode allows separate dice choices for each check and damage. A hit opens the damage dialog. Closing keeps **Resolve damage** on the toolbar, including after recovery. Apply the exact number of d6 or request automatic dice. Batch F now continues pending injury and mortality consequences below.

An open ROF 2 budget allows movement, free handling, another eligible declaration or **Forgo second attack**. Ending the turn forfeits any remaining capacity. Attack entries show check totals, dice, LUCK, ammunition, capacity and malfunction. Damage entries show body SP, affected pieces, HP and suspension reasons. The target participates in both filters. Melee and cover locks can still be inspected and cancelled.

## Phase 3 Batch E · Strike and Fire at cover

The locked declaration shows **Strike** for a melee weapon and **Fire at cover** for a firearm targeting a section. Strikes require attack and Evasion dice. Cover uses only the attack roll. The damage dialog identifies the defender or the specific section and explains the applicable armor or excess rule. Attack entries distinguish strikes from loaded-round changes. Damage entries show effective melee SP, actual armor layers or section HP and discarded excess. Zero-HP sections disappear from the target list.

## Phase 3 Batch F · Resolve consequences

After body damage use **Resolve consequences** to resume a closed prompt. **Confirm mortality** acknowledges a threshold crossing without an immediate save. **Roll injury** records two d6. A duplicate prompts a fresh roll. **Apply injury** confirms the effect and any required side. When two injuries are due, finish both before continuing. The next mortal turn starts with **Death Save**. Closing these prompts preserves the pending step. Wait for **Saved** before reloading.

Use **Stabilize** on an available Action. Choose the patient, skill, relevant hand and any pre-roll LUCK. Check the DV and roll through the standard Skill Check controls. A failed attempt also spends the Action. Inspect the patient for HP, penalties, consciousness, stabilization and injuries. Filter the live log by Health or Injury for the recorded outcomes. Incapacitated turns require **End turn**.

## Phase 3 Batch G · Hold an Attack

Choose **Actions → Hold an Action → Attack**. Select the intended target, check one or more ready held weapons and set the event or later queue position. Confirm **Hold Action**. For an event, commit the movement segment or other relevant step and use **Held Actions → Mark event**. Queue positions prompt automatically. Choose the next hold if several are due.

Use **Declare held attack**, select a reserved weapon and declare defense and LUCK. Resolve the normal strike or shot, damage and medical steps. Cancel an unrolled declaration to reconsider. **Forgo remaining attacks** releases unused capacity. **Resume turn** closes a fully spent attack. Inspect the Action log for the reservation, trigger, weapon IDs and disposition. Attack details identify the interrupted actor when different from the attacker.
