import { movementRoute } from "../../domain/combat/movement";
import { checkPolicy } from "../../domain/combat/declarations";
import { cappedGrant, matchReservation, validateReservation } from "../../domain/combat/held-attack";
import { medicalPages, medicalTransition, openingAction, repeatedDamage, validateCare, wakeDue } from "../../domain/combat/medical";
import { mortal, conscious } from "../../domain/rules/trauma";
import {
  sectionHP, damageSection, meleeDamagePages, meleePages, coverPages, applyBodyDamage,
  bodyDamage, damagePages, forfeit, payShot, pendingDamage, prepareShot, shotPages,
} from "../../domain/combat/ranged";
import { attackPages, checkCapacity } from "../../domain/combat/attack-declaration";
import { validateAttack } from "../../domain/combat/targeting";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../content/catalog";
import type { CombatState } from "../../domain/combat/commands";
import { applyHandling, handlingPages, weaponState } from "../../domain/combat/weapons";
import { committedTransactions, core, requireValid, validateMode, type CheckReport } from "../../domain/combat/contracts";
import { eligibility, initiativeOrder } from "../../domain/combat/initiative";
import { createEncounterHistory, createEncounterSnapshot } from "../../domain/factories";
import {
  RED_ROUND_DURATION_SECONDS, type CombatEvent, type CombatantInstance, type Encounter, type EncounterTransaction,
  type GridPosition, type HeldActionState, type InitiativeEntry, type OngoingCombatTask, type TurnActionState, type RangedPending, type ShotCheck,
} from "../../domain/models";
import { resolveSheet, resolveCriticalRoll } from "../../domain/rules";
import { WeaponInstanceSchema, validateEncounter, validateEquipment } from "../../domain/validation";
import { validateDeploymentPosition } from "../../domain/validation/deployment";
import { recoverySchema, report as reportSchema } from "./recovery-schema";

export function captureRecovery({ encounter, session, revision }: CombatState) {
  if (session?.pending || session?.pendingAttack || (!session && encounter.status !== "preparation")) return null;
  return {
    version: 1, revision, encounter,
    transactions: session ? committedTransactions(session) : [], reports: session?.reports ?? [],
  };
}

function check(condition: unknown): asserts condition {
  requireValid(condition, "Inconsistent encounter or event history.");
}

// Both operands have already passed the same strict wire schemas.
function same(left: unknown, right: unknown) {
  check(JSON.stringify(left) === JSON.stringify(right));
}

function validateQueue(encounter: Encounter) {
  const { clock, initiative, currentTurn: turn, heldActions, pendingHeldAction: pending } = encounter.combat;
  const { entries, activeCombatantId } = initiative;
  const deployed = encounter.combatants.filter(c => c.participation === "deployed");
  check(entries.length && deployed.length === entries.length && new Set(entries.map(e => e.combatantId)).size === entries.length);
  for (const actor of deployed) {
    check(actor.position &&
      validateDeploymentPosition(encounter, actor.position, WORKSPACE_CONTENT, actor.id).valid);
    const entry = entries.find(e => e.combatantId === actor.id);
    check(entry?.enabled && entry.joinedAtRound === 1 && entry.initiativeValue === (entry.initialRoll?.total ?? 0));
    check(entry.initialRoll || !entry.tieBreakRolls.length);
    for (const roll of [entry.initialRoll, ...entry.tieBreakRolls]) {
      if (roll) check(roll.dieResult >= 1 && roll.dieResult <= 10 &&
        roll.total === roll.reflex + roll.dieResult + roll.modifiers.reduce((n, m) => n + m.value, 0));
    }
  }
  const order = initiativeOrder(entries);
  same(order.ordered, entries);
  check(initiative.status === (!order.pending.length ? "ready" : order.pending[0].initialRoll ? "resolving-ties" : "rolling"));
  check(!clock.roundNumber || initiative.status === "ready");
  check(!!turn === (encounter.status === "active" || encounter.status === "paused"));
  check(activeCombatantId === (turn?.combatantId ?? null));
  check(!!encounter.conclusion === (encounter.status === "completed"));
  if (turn) {
    check(turn.stage === (turn.startOfTurnResolved ? "acting" : "start") && !turn.endOfTurnResolved &&
      turn.roundNumber === clock.roundNumber);
    const actor = deployed.find(c => c.id === turn.combatantId);
    check(actor && entries[clock.totalTurnsCompleted % entries.length].combatantId === actor.id);
    const { standard, run } = turn.movement;
    for (const pool of [standard, run]) {
      if (pool) check(pool.started === (pool.spentSquares > 0) &&
        pool.closed === (pool.started && pool.spentSquares === pool.grantedSquares));
    }
    check(!!run === (turn.action.status === "spent" && turn.action.kind === "run") && (!run || standard.started));
  }
  const triggered = heldActions.filter(h => h.status === "triggered");
  check(triggered.length === Number(!!pending));
  if (pending) {
    check(turn && pending.interruptedTurnId === turn.id && pending.heldActionId === triggered[0].id);
    same(pending.action, triggered[0].intendedAction);
  }
}

function validateReports(events: CombatEvent[], reports: CheckReport[]) {
  const checks = events.filter(e => e.type === "check.resolved");
  let index = 0;
  for (const { actor, defender, check: locked } of reports) {
    const opposition = locked.declaration.opposition;
    check(!!defender === (opposition.kind === "opposed") && !!locked.defender === !!defender);
    same(locked.declaration.actor, locked.actor.input);
    if (opposition.kind === "opposed") same(opposition.defender, locked.defender?.input);
    for (const [result, side] of [[actor, locked.actor], [defender, locked.defender]] as const) {
      if (!result || !side) continue;
      const event = checks[index++];
      check(event?.actorId === result.actorId && result.actorId === side.input.actorId &&
        side.skillBase.skillId === result.base.skillId && result.finalTotal === result.roll.total);
      same(event.payload.result, result);
      const { before, spent, after } = event.payload.luck;
      check(spent === side.input.luck && spent === side.pointsToSpend && before === side.luck.remaining &&
        before - spent === after);
    }
  }
  check(index === checks.length);
}

// Check recorded identities, transitions and balances. Never invoke command
// handlers, regenerate dice, charge resources or infer the next turn on load.
// Cancellations are historical. The owner may have moved, dropped the
// weapon or spent LUCK later. Seed a private roster with the earliest known
// values, then advance it alongside the journal without modifying the save.
function targetingRoster(encounter: Encounter, transactions: EncounterTransaction[]) {
  const roster = new Map(encounter.combatants.map(c => [c.id, structuredClone(c)]));
  for (const tx of transactions.toReversed()) {
    for (const event of tx.events.toReversed()) {
      const actor = event.actorId && roster.get(event.actorId);
      if (!actor) continue;
      if (event.type === "medical.resolved") {
        actor.health = structuredClone(event.payload.before);
        if (event.payload.step.kind === "apply-injury") actor.injuries = actor.injuries.filter(i => i.id !== tx.id);
        if (event.payload.grip) {
          const { weapons, ammunition, loadout } = structuredClone(event.payload.grip);
          actor.inventory.weapons = weapons;
          actor.inventory.ammunition = ammunition;
          actor.loadout = loadout;
        }
      }
      if (event.type === "movement.resolved") actor.position = event.payload.result.origin;
      if (event.type === "check.resolved") actor.luck.remaining = event.payload.luck.before;
      if (event.type === "ranged.shot" || event.type === "melee.strike") {
        const { attack, evasion, targetId } = event.payload;
        actor.luck.remaining = attack.luckBefore;
        if (evasion) roster.get(targetId)!.luck.remaining = evasion.luckBefore;
      }
      if (event.type === "ranged.damage" || event.type === "melee.damage") {
        const { targetId, hpBefore, layers } = event.payload;
        const target = roster.get(targetId)!;
        target.health.hitPoints.current = hpBefore;
        if (event.payload.priorStabilization) target.health.stabilization = structuredClone(event.payload.priorStabilization);
        if (hpBefore < 1 && event.payload.hpAfter < hpBefore) target.health.deathSave.accumulatedPenalty--;
        for (const layer of layers) target.inventory.armor.find(a => a.id === layer.id)!.currentSP = layer.before;
      }
      if ((event.type === "weapon.handled" || event.type === "ranged.shot" || event.type === "melee.strike") && event.payload.initial) {
        const { loadout, weapons, ammunition } = structuredClone(event.payload.initial);
        actor.loadout = loadout;
        actor.inventory.weapons = weapons;
        actor.inventory.ammunition = ammunition;
      }
    }
  }
  // Eligibility applies at deployment. An otherwise valid save may end
  // with injured, unconscious, mortally wounded or dead participants.
  for (const actor of roster.values()) {
    if (actor.participation === "deployed") check(!eligibility(actor));
    check(actor.health.deathSave.accumulatedPenalty >= 0 && actor.health.hitPoints.current <= actor.health.hitPoints.maximum &&
      actor.luck.remaining <= actor.luck.maximum && validateEquipment(actor, WORKSPACE_INDEX).valid);
  }
  return roster;
}

function validateJournal(encounter: Encounter, transactions: EncounterTransaction[], reports: CheckReport[], revision: number) {
  const priorReports: CheckReport[] = [];
  const { clock, currentTurn, initiative, heldActions, ongoingTasks } = encounter.combat;
  const participants = new Set(initiative.entries.map(e => e.combatantId));
  const ids = new Set<string>();
  const events: CombatEvent[] = [];
  let snapshot = transactions[0].beforeSnapshotId;
  ids.add(snapshot);
  let round = 0, completed = 0, turns = 0;
  let turn: string | null = null, active: string | null = null;
  let phase: Encounter["status"] = "preparation";
  const tasks = new Map<string, OngoingCombatTask>();
  const holds = new Map<string, HeldActionState>();
  const rolls = new Map<string, InitiativeEntry>();
  const positions = new Map<string, GridPosition>();
  // Validate each actor's equipment history on an isolated copy. Never pay
  // for a recovered command by applying it to the authoritative snapshot.
  const equipment = new Map<string, CombatantInstance>();
  const roster = targetingRoster(encounter, transactions);
  const view = { encounter: { ...encounter, combatants: [...roster.values()] }, index: WORKSPACE_INDEX, catalog: WORKSPACE_CONTENT };
  // Rewind each damaged section to the first known HP on a private map.
  // Each hit must be legal against the geometry at its own revision.
  view.encounter.battlefield = structuredClone(encounter.battlefield);
  for (const tx of transactions.toReversed()) {
    for (const event of tx.events) {
      if (event.type !== "cover.damage") continue;
      const { targetId, sectionId, hpBefore } = event.payload;
      sectionHP(view.encounter, targetId, sectionId).current = hpBefore;
    }
  }
  let pending: RangedPending | undefined;
  function recorded(side: ShotCheck) {
    validateMode(encounter, side.mode);
    return resolveCriticalRoll(side.initialRoll, side.additionalRoll);
  }
  let action: TurnActionState = { status: "available" };
  let interrupt: { hold: HeldActionState; action: TurnActionState } | undefined;
  let needsSave = false, footSquares = 0, openingMove = 0;
  let standard = 0, run = 0, granted: number | undefined;
  for (const [txIndex, tx] of transactions.entries()) {
    check(tx.encounterId === encounter.id && tx.beforeSnapshotId === snapshot &&
      tx.actorId === tx.events.find(e => e.actorId)?.actorId);
    const overrides = tx.events.filter(e => e.type === "rule.overridden");
    if (tx.description === "resolve") {
      const report = reports[priorReports.length];
      check(report && transactions[txIndex-1]?.description === "declare");
      const { id, declaration } = report.check;
      const policy = checkPolicy({ actionId:id, mode:encounter.settings.ruleMode,
        stateRevision:revision - transactions.length + txIndex }, declaration, priorReports);
      const expected = reportSchema.parse({ ...report, override:policy.override,
        check:{ ...report.check, authorization:policy.authorization } });
      same(expected.check.authorization,report.check.authorization);
      same(expected.override,report.override);
      const audit = expected.override;
      check(overrides.length === (audit?.violations.length ?? 0));
      if (audit) audit.violations.forEach((v,i) => {
        const event = overrides[i];
        check(event.actorId === declaration.actor.actorId && event.origin === "manual-override");
        same(event.ruleReferences,core([130]));
        same(event.payload.override, { actionId:id, stateRevision:audit.stateRevision, mode:audit.mode,
          violationId:v.id, ruleCode:v.code, description:v.message, reason:audit.reason,
          authorization:audit.authorization, ruleReferences:core([130]) });
      });
      priorReports.push(report);
    } else check(!overrides.length);
    if (interrupt) check(["pause","resume","declare-attack","cancel-attack","fire","strike","fire-cover","damage",
      "consequence","execute-held","forgo","abandon"].includes(tx.description));
    if (pending?.type === "damage") check(tx.description === "damage");
    if (needsSave) check(tx.description === "death-save" || (tx.description === "abandon" &&
      tx.kind === "encounter-lifecycle" && txIndex === transactions.length - 1 && encounter.status === "abandoned"));
    if (tx.description === "death-save" || tx.description === "consequence") {
      check(tx.kind === "manual-adjustment" && tx.events[0].type === "medical.resolved" &&
        (tx.description === "consequence" ? tx.events.length === 1 :
          tx.events[0].payload.step.kind === "death-save" && tx.events.slice(1).every(e => e.type === "held-action.changed")));
    }
    if (pending?.type === "consequences" && tx.description !== "consequence") {
      check(tx.description === "abandon" && tx.kind === "encounter-lifecycle" &&
        txIndex === transactions.length - 1 && encounter.status === "abandoned" &&
        tx.events.every(e => e.type === "encounter.status-changed" || e.type === "held-action.changed" || e.type === "task.changed"));
      pending = undefined;
    }
    const damageType = pending?.type === "damage" && pending.sectionId ? "cover.damage" :
      pending?.type === "damage" && pending.melee ? "melee.damage" : "ranged.damage";
    const attackEvent = tx.description === "strike" ? "melee.strike" :
      tx.description === "fire" || tx.description === "fire-cover" ? "ranged.shot" :
      tx.description === "damage" ? damageType :
      tx.description === "forgo-attack" ? "attack.forgone" : null;
    if (attackEvent) check(tx.kind === "action" && tx.events.length === 1 && tx.events[0].type === attackEvent);
    if (tx.description === "declare-attack" || tx.description === "cancel-attack") {
      check(tx.kind === "action" && tx.events.length === 1 && tx.events[0].type === "attack.declaration" &&
        tx.events[0].payload.state === (tx.description === "declare-attack" ? "locked" : "cancelled"));
    }
    if (tx.kind === "equipment-change" || tx.description === "weapon") {
      check(tx.kind === "equipment-change" && tx.description === "weapon" &&
        tx.events.length === 1 && tx.events[0].type === "weapon.handled");
    }
    snapshot = tx.afterSnapshotId;
    for (const id of [tx.id, snapshot]) {
      check(!ids.has(id));
      ids.add(id);
    }
    for (const event of tx.events) {
      const { context, actorId } = event;
      check(!ids.has(event.id) && event.sequence === events.length + 1 && event.transactionId === tx.id &&
        context.encounterId === encounter.id && event.createdAt === tx.createdAt && (!actorId || participants.has(actorId)));
      ids.add(event.id);
      if (event.type === "round.started") check(event.payload.roundNumber === ++round);
      if (event.type === "round.ended") {
        check(event.payload.roundNumber === ++completed && ![...holds.values()].some(h =>
          h.intendedAction.kind === "attack" && (h.status === "waiting" || h.status === "triggered")));
      }
      if (event.type === "turn.started") {
        check(!turn && actorId === event.payload.combatantId && actorId === initiative.entries[turns % participants.size].combatantId);
        active = actorId;
        turn = event.payload.turnId;
        standard = run = footSquares = 0;
        const actor = roster.get(actorId)!;
        check(![...roster.values()].some(a => a.participation === "deployed" && wakeDue(a, completed * RED_ROUND_DURATION_SECONDS)));
        openingMove = resolveSheet(actor,WORKSPACE_INDEX.armor).stats.MOVE.effectiveValue;
        needsSave = mortal(actor);
        action = openingAction(encounter,actor,round);
        granted = undefined;
      }
      check(context.turnId === turn && context.roundNumber === round && context.activeCombatantId === active &&
        context.elapsedSeconds === completed * RED_ROUND_DURATION_SECONDS);
      const shooter: string | null = interrupt?.hold.ownerCombatantId ?? active;
      const attackAction: TurnActionState = interrupt?.action ?? action;
      if (event.type === "ranged.shot" || event.type === "melee.strike" ||
        event.type === "ranged.damage" || event.type === "melee.damage" ||
        event.type === "cover.damage" || event.type === "attack.forgone") {
        check(event.type === attackEvent && turn && phase === "active" && actorId === shooter &&
          event.origin === (event.type === "attack.forgone" ? "player" : "rule-engine"));
      }
      if (attackEvent || event.type === "attack.declaration" || event.type === "weapon.handled") {
        const slot = initiative.entries.findIndex(e => e.combatantId === active) + 1;
        if (interrupt) check(event.type !== "weapon.handled" && event.type !== "attack.forgone");
        check(shooter && conscious(roster.get(shooter)!) && transactions[txIndex - 1]?.description !== "declare" &&
          (!!interrupt || ![...holds.values()].some(h => h.status === "triggered" ||
            (h.status === "waiting" && h.declaredAtRound === round &&
              h.trigger.type === "initiative-position" && h.trigger.initiativePosition === slot))));
      }
      switch (event.type) {
        case "medical.resolved": {
          check(actorId && phase === "active" && event.origin === "rule-engine");
          same(event.ruleReferences, core(medicalPages));
          const { step } = event.payload;
          const actor = roster.get(actorId)!;
          if ("mode" in step) validateMode(encounter, step.mode);
          switch (step.kind) {
            case "death-save":
              check(needsSave && tx.description === "death-save" && actorId === active);
              needsSave = false;
              break;
            case "overexertion":
              check(tx.description === "end-turn" && actorId === active && step.squares === footSquares);
              footSquares = 0;
              break;
            case "wake":
              check(tx.description === "end-turn" && !active);
              break;
            case "stabilize": {
              const previous = events.at(-1);
              const report = reports.find(r => r.actor.id === step.checkId);
              check(tx.description === "resolve" && previous?.type === "check.resolved" && previous.transactionId === tx.id &&
                previous.payload.result.id === step.checkId && previous.actorId === active && report &&
                report.check.declaration.useSkill?.turnId === turn && action.status === "available" &&
                (report.actor.finalTotal > step.dv) === step.success && (report.actor.outcome === "success") === step.success);
              const care = validateCare(view.encounter, WORKSPACE_CONTENT, report.check.declaration);
              check(care.patient.id === actorId && care.dv === step.dv);
              action = { status: "spent", kind: "stabilize" };
              break;
            }
            default:
              check(!!active && tx.description === "consequence" && pending?.type === "consequences");
          }
          const result = medicalTransition({ actor, active: active ?? actorId, shooter: interrupt?.hold.ownerCombatantId, index: WORKSPACE_INDEX, round,
            elapsed: completed * RED_ROUND_DURATION_SECONDS, time: tx.createdAt, transactionId: tx.id, pending },step);
          if (result.record.grip) {
            result.record.grip.weapons = result.record.grip.weapons.map(w => WeaponInstanceSchema.parse(w));
          }
          same(result.record, event.payload);
          pending = result.pending;
          if (result.record.grip) equipment.set(actor.id,actor);
          if (step.kind === "death-save" && !conscious(actor)) action = { status: "spent", kind: "custom" };
          break;
        }
        case "encounter.status-changed":
          check(event.payload.previous === phase);
          phase = event.payload.current;
          if (phase === "completed" || phase === "abandoned") turn = active = null;
          break;
        case "turn.ended":
          check(turn === event.payload.turnId && active === actorId && actorId === event.payload.combatantId);
          check(!interrupt && !needsSave && !repeatedDamage(roster.get(actorId)!, footSquares));
          turn = active = null;
          turns++;
          break;
        case "initiative.rolled":
          check(event.payload.entry.combatantId === actorId);
          rolls.set(actorId, event.payload.entry);
          break;
        case "initiative.order-established":
          same(event.payload.combatantIds, initiative.entries.map(e => e.combatantId));
          break;
        case "attack.declaration": {
          check(phase === "active" && turn && actorId && actorId === shooter &&
            (attackAction.status === "available" || attackAction.status === "attacking") && event.origin === "player");
          const record = event.payload;
          if (record.state === "cancelled") {
            const previous = events.at(-1);
            check(tx.description === "cancel-attack" && previous?.type === "attack.declaration" &&
              previous.payload.state === "locked" && previous.actorId === actorId);
            same(event.ruleReferences, []);
            same(record, { ...previous.payload, state: "cancelled" });
          } else {
            check(tx.description === "declare-attack" && record.declarationId === tx.id &&
              ["cancel-attack", "fire", "strike", "fire-cover"].includes(transactions[txIndex + 1]?.description));
            if (interrupt) matchReservation(interrupt.hold.intendedAction,record.choice);
            const aim = validateAttack(view, actorId, record.choice);
            checkCapacity(attackAction, aim.rof);
            same(event.ruleReferences, core(attackPages(aim.melee)));
            check(aim.distance === record.distance && aim.dv === record.dv &&
              aim.targetName === record.targetName && aim.weapon === record.weapon);
          }
          break;
        }
        case "melee.strike":
        case "ranged.shot": {
          const previous = events.at(-1);
          check(actorId && previous?.type === "attack.declaration" && previous.payload.state === "locked" &&
            previous.actorId === actorId && !pending);

          const { initial, ...shot } = event.payload;
          const actor = roster.get(actorId)!;
          check(!!initial === !equipment.has(actorId));
          if (initial) {
            check(!initial.weapons.some(w => w.droppedAt));
            same(initial, weaponState(actor));
          }
          const plan = prepareShot(view, actorId, previous.payload, attackAction);
          check(plan.operation === tx.description);
          same(event.ruleReferences, core(plan.operation === "strike" ? meleePages :
            plan.operation === "fire-cover" ? coverPages : shotPages));
          const { attack, evasion } = shot;
          check(!!evasion === !!plan.evade);
          same(shot, plan.result(plan.attack(attack.mode, recorded(attack)),
            evasion && plan.evade ? plan.evade(evasion.mode, recorded(evasion)) : null));
          equipment.set(actorId, actor);
          const paid = payShot(actor, roster.get(shot.targetId)!, shot);
          if (interrupt) interrupt.action = paid;
          else action = paid;
          pending = pendingDamage(shot);
          break;
        }
        case "cover.damage": {
          check(pending?.type === "damage" && pending.sectionId);
          same(event.ruleReferences, core([182]));
          validateMode(encounter, event.payload.mode);
          same(event.payload, damageSection(view.encounter, pending, event.payload.mode, event.payload.dice));
          pending = undefined;
          break;
        }
        case "melee.damage":
        case "ranged.damage": {
          check(pending?.type === "damage");
          same(event.ruleReferences, core(pending.melee ? meleeDamagePages : damagePages));
          const target = roster.get(pending.targetId)!;
          const { mode, dice } = event.payload;
          validateMode(encounter, mode);
          same(event.payload, bodyDamage(target, pending, mode, dice));
          pending = applyBodyDamage(target, event.payload);
          break;
        }
        case "attack.forgone":
          check(event.payload.turnId === turn);
          same(event.ruleReferences, core([169]));
          action = forfeit(action);
          break;
        case "weapon.handled": {
          check(phase === "active" && turn && actorId && actorId === active &&
            tx.kind === "equipment-change" && event.origin === "player");
          const { initial, position, handling, weaponId, cost, transfer, name } = event.payload;
          same(event.ruleReferences, core(handlingPages(handling.operation)));
          if (positions.has(actorId)) same(positions.get(actorId), position);
          positions.set(actorId, position);
          let draft = equipment.get(actorId);
          if (!draft) {
            check(initial && !initial.weapons.some(w => w.droppedAt));
            draft = roster.get(actorId)!;
            same(initial, weaponState(draft));
            equipment.set(actorId, draft);
          } else check(!initial);
          const expected = applyHandling(draft, WORKSPACE_INDEX, position, weaponId, handling);
          check(cost === expected.cost && name === expected.name);
          same(transfer, expected.transfer);
          if (cost) {
            check(action.status === "available");
            action = { status: "spent", kind: cost };
          }
          break;
        }
        case "movement.resolved": {
          const r = event.payload.result;
          check(actorId === active && r.combatantId === actorId && r.movementSpent === r.path.movementCost);
          if (positions.has(actorId)) same(positions.get(actorId), r.origin);
          check(conscious(roster.get(actorId!)!));
          const route = movementRoute(view.encounter, WORKSPACE_CONTENT, actorId, r.destination);
          same(route.origin, r.origin);
          same(route.result.path.positions, r.path.positions);
          check(route.cost === r.movementSpent);
          footSquares += route.result.steps;
          if (r.movementBudget === "standard") standard += r.movementSpent;
          else run += r.movementSpent;
          check(!interrupt && (r.movementBudget === "standard" ? standard <= openingMove :
            granted !== undefined && run <= granted));
          check(r.movementRemaining === (r.movementBudget === "standard" ? openingMove - standard : granted! - run));
          positions.set(actorId, r.destination);
          roster.get(actorId)!.position = r.destination;
          break;
        }
        case "action.resolved": {
          const { result, payment, runGranted } = event.payload;
          check(actorId === result.intent.actorId && result.intent.kind !== "attack" && result.intent.kind !== "reload" && result.intent.kind !== "clear-malfunction");
          if (payment === "turn") {
            check(actorId === active && action.status === "available");
            action = { status: "spent", kind: result.intent.kind };
            if (result.intent.kind === "run") {
              check(standard > 0 && runGranted === resolveSheet(roster.get(actorId)!, WORKSPACE_INDEX.armor).stats.MOVE.effectiveValue);
            } else check(runGranted === undefined);
            granted = runGranted;
          }
          break;
        }
        case "held-action.changed": {
          const { hold, previous, current } = event.payload;
          const prior = holds.get(hold.id);
          check((prior?.status ?? null) === previous);
          if (prior) {
            same(prior.intendedAction,hold.intendedAction);
            same(prior.trigger,hold.trigger);
            check(prior.declaredAtRound === hold.declaredAtRound && prior.declaredDuringTurnId === hold.declaredDuringTurnId);
          }
          if (hold.intendedAction.kind === "attack") {
            check(hold.intendedAction.actorId === actorId && hold.declaredAtRound === round &&
              event.origin === (current === "waiting" ? "player" : "rule-engine"));
            same(event.ruleReferences,core([127,169]));
            const slot = initiative.entries.findIndex(e => e.combatantId === active) + 1;
            const trigger = hold.trigger;
            if (current === "waiting") {
              const declared = events.at(-1);
              check(!prior && tx.description === "hold" && hold.declaredDuringTurnId === turn &&
                declared?.type === "action.declared" && declared.transactionId === tx.id);
              same(declared.payload.intent,hold.intendedAction);
              check(trigger.type === "event" ? trigger.description.trim() && !trigger.eventType && !trigger.relatedCombatantId :
                trigger.initiativePosition > slot && trigger.initiativePosition <= participants.size);
              validateReservation(view,hold.intendedAction);
            } else if (current === "triggered") {
              check(previous === "waiting" && !interrupt && turn && !needsSave &&
                ![...holds.values()].some(h => h.status === "triggered"));
              check(trigger.type === "initiative-position" ? trigger.initiativePosition === slot :
                tx.description === "trigger" && ![...holds.values()].some(h => h.status === "waiting" &&
                  h.trigger.type === "initiative-position" && h.trigger.initiativePosition === slot));
              interrupt = { hold, action:{status:"available"} };
            } else if (current === "expired") {
              check(previous === "waiting" && (tx.description === "complete" || tx.description === "abandon" ||
                (tx.description === "end-turn" && slot === participants.size)));
            } else {
              check(previous === "triggered" && interrupt?.hold.id === hold.id && hold.resolvedDuringTurnId === turn && !pending);
              check(tx.description === "abandon" ? current === "forgone" : interrupt.action.status === "spent" ?
                current === "resolved" && tx.description === "execute-held" : current === "forgone" && tx.description === "forgo");
              interrupt = undefined;
            }
          }
          if (current === "waiting") {
            check(actorId === active && action.status === "available");
            action = { status: "held", heldActionId: hold.id };
          } else if ((current === "resolved" || current === "forgone") &&
            action.status === "held" && action.heldActionId === hold.id) {
            action = { status: "spent", kind: "hold-action" };
          }
          check(event.payload.hold.ownerCombatantId === actorId && event.payload.hold.id === event.payload.heldActionId &&
            event.payload.hold.status === event.payload.current);
          holds.set(event.payload.heldActionId, event.payload.hold);
          break;
        }
        case "task.changed":
          if (event.payload.decision === "progress" || event.payload.decision === "completed") {
            check(actorId === active && action.status === "available" && event.payload.task.lastInvestedTurnId === turn);
            action = { status: "spent", kind: event.payload.task.action.kind };
          }
          check(event.payload.task.actorId === actorId);
          tasks.set(event.payload.task.id, event.payload.task);
          break;
        case "dice.rolled": {
          const { roll } = event.payload;
          check(roll.actorId === actorId && roll.diceSubtotal === roll.dice.reduce((sum, d) => sum + d.contribution, 0) &&
            roll.total === roll.diceSubtotal + roll.modifiers.reduce((sum, m) => sum + m.value, 0));
          break;
        }
        case "check.resolved": {
          const dice = events.at(-1);
          check(dice?.type === "dice.rolled" && dice.transactionId === tx.id);
          same(dice.payload.roll, event.payload.result.roll);
          const care = reports.find(r => r.actor.id === event.payload.result.id)?.check.declaration.useSkill;
          if (care?.source === "stabilize") {
            const last = tx.events.at(-1);
            check(tx.kind === "action" && last?.type === "medical.resolved" && last.payload.step.kind === "stabilize" &&
              last.payload.step.checkId === event.payload.result.id);
          }
          const actor = roster.get(event.payload.result.actorId)!;
          check(conscious(actor) && actor.luck.remaining === event.payload.luck.before);
          actor.luck.remaining = event.payload.luck.after;
          break;
        }
      }
      if (interrupt && active && (event.type === "medical.resolved" || event.type === "ranged.damage" || event.type === "melee.damage")) {
        const move = resolveSheet(roster.get(active)!,WORKSPACE_INDEX.armor).stats.MOVE.effectiveValue;
        openingMove = cappedGrant(openingMove,standard,move);
        if (granted !== undefined) granted = cappedGrant(granted,run,move);
      }
      events.push(event);
    }
  }
  same(view.encounter.battlefield, encounter.battlefield);
  same(pending, encounter.combat.rangedPending);
  check(phase === encounter.status && (currentTurn?.id ?? null) === turn && clock.roundNumber === round &&
    clock.completedRounds === completed && clock.totalTurnsCompleted === turns);
  if (currentTurn) {
    same(action, currentTurn.action);
    check(needsSave === !currentTurn.startOfTurnResolved && openingMove === currentTurn.movement.standard.grantedSquares &&
      standard === currentTurn.movement.standard.spentSquares && run === (currentTurn.movement.run?.spentSquares ?? 0) &&
      granted === currentTurn.movement.run?.grantedSquares);
  }
  for (const entry of initiative.entries) same(rolls.get(entry.combatantId), entry.initialRoll ? entry : undefined);
  for (const [actor, position] of positions) same(position, encounter.combatants.find(c => c.id === actor)?.position);
  for (const actor of encounter.combatants) {
    const projected = roster.get(actor.id)!;
    same(projected.inventory.armor, actor.inventory.armor);
    same(projected.health,actor.health);
    same(projected.injuries,actor.injuries);
    check(projected.luck.remaining === actor.luck.remaining);
    const draft = equipment.get(actor.id);
    if (draft) {
      // Normalize optional droppedAt key order to match the strict wire schema.
      draft.inventory.weapons = draft.inventory.weapons.map(w => WeaponInstanceSchema.parse(w));
      same(weaponState(draft), weaponState(actor));
    } else check(!actor.inventory.weapons.some(w => w.droppedAt));
  }
  same(interrupt ? { action: interrupt.action } : undefined, encounter.combat.pendingHeldAction?.attack);
  same([...holds.values()], heldActions);
  same([...tasks.values()], ongoingTasks);
  check(priorReports.length === reports.length);
  validateReports(events, reports);
}

export function restoreRecovery(input: unknown): CombatState {
  if (input && typeof input === "object" && "version" in input && input.version !== 1) {
    throw new Error("Unsupported recovery version.");
  }
  const parsed = recoverySchema.safeParse(input);
  requireValid(parsed.success, "Invalid recovery data at " + parsed.error?.issues[0].path.join(".") + ".");
  const { encounter, revision, transactions, reports } = parsed.data;
  check(validateEncounter(encounter, {}, WORKSPACE_CONTENT).valid && !encounter.combat.grappling.activeGrapples.length);
  if (encounter.status === "preparation") {
    const { clock, initiative, currentTurn, pendingHeldAction, heldActions, ongoingTasks } = encounter.combat;
    check(!transactions.length && !reports.length && !encounter.conclusion && !currentTurn && !pendingHeldAction &&
      !heldActions.length && !ongoingTasks.length && !Object.values(clock).some(Boolean) &&
      initiative.status === "uninitialized" && !initiative.entries.length && !initiative.activeCombatantId);
    return { encounter, revision, session: null };
  }
  const last = transactions.at(-1);
  check(last && transactions[0].description === "prepare" && last.description !== "declare" &&
    revision >= transactions.length && last.createdAt === encounter.metadata.updatedAt);
  validateQueue(encounter);
  validateJournal(encounter, transactions, reports, revision);
  const anchor = createEncounterSnapshot(encounter, revision, {
    generateId: () => last.afterSnapshotId, now: () => last.createdAt,
  });
  return { encounter, revision, session: {
    history: createEncounterHistory(anchor), snapshots: [anchor],
    archivedTransactions: transactions, reports, pending: null,
  } };
}
