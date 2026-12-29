import { RED_ROUND_DURATION_SECONDS, type CombatantInstance, type Encounter, type RangedPending, type TurnActionState } from "../models";
import type { MedicalRecord, MedicalStep } from "../models/medical";
import { bodyTable, conscious, injuries, mortal, spinalTurn } from "../rules/trauma";
import { getWoundSummary, resolveSheet } from "../rules";
import { createSpatialIndex, getGridDistance, traceSpatialLine, type SpatialCatalog } from "../geometry";
import type { CatalogIndex } from "../validation";
import { participant, requireValid, validateMode, type CheckDeclaration, type CommandContext, type MedicalCommand } from "./contracts";
import { weaponState } from "./weapons";
import { promptSlot } from "./holds";

export const medicalPages = [186,187,188,220,221,222,223];
export function openingAction(encounter: Encounter, actor: CombatantInstance, round: number): TurnActionState {
  return !conscious(actor) || spinalTurn(encounter,actor,round) ? { status: "spent", kind: "custom" } : { status: "available" };
}

export function stabilizationDV(patient: CombatantInstance) {
  const wound = getWoundSummary(patient.health).state;
  return wound === "mortally-wounded" ? 15 : wound === "seriously-wounded" ? 13 : wound === "lightly-wounded" ? 10 : null;
}

export function stabilizationTask(patient: CombatantInstance) {
  return "Stabilize " + patient.identity.name + " · " + patient.id;
}

export function validateCare(encounter: Encounter, catalog: SpatialCatalog, check: CheckDeclaration) {
  const use = check.useSkill;
  requireValid(use?.source === "stabilize", "Expected stabilization.");
  const actor = participant(encounter, check.actor.actorId);
  const patient = participant(encounter, use.targetId);
  const dv = stabilizationDV(patient);
  requireValid(conscious(actor) && dv && !patient.health.stabilization.stabilized, "Choose an unstabilized living patient with wounds.");
  requireValid(check.task === stabilizationTask(patient) && check.actor.isAction &&
    ["first-aid","paramedic"].includes(check.actor.skillId) && !check.actor.specialization &&
    check.opposition.kind === "difficulty" && check.opposition.dv === dv, "Use the correct stabilization skill and wound DV.");
  if (actor !== patient) {
    const from = actor.position!, to = patient.position!;
    requireValid(getGridDistance(from,to) === 1 &&
      !traceSpatialLine(createSpatialIndex(encounter,catalog),from,to,"blocksMovement").blocked,
    "Stabilization requires adjacent, unobstructed access.");
  }
  return { patient, dv };
}

export function repeatedDamage(actor: CombatantInstance, squares: number) {
  return squares > 2 ? injuries(actor).filter(i => i.repeat).length * 5 : 0;
}

export function wakeDue(actor: CombatantInstance, elapsed: number) {
  return actor.health.lifeState === "alive" && actor.health.consciousness === "unconscious" &&
    (actor.health.stabilization.unconsciousUntilElapsedSeconds ?? Infinity) <= elapsed;
}

type Context = { actor: CombatantInstance; active: string; shooter?: string; index: CatalogIndex; round: number; elapsed: number;
  time: string; transactionId: string; pending?: RangedPending };

// Core pp. 186–188, 222–223. Shared by private drafts and the isolated
// recovery projection. No random source, time lookup or implicit turn advance.
export function medicalTransition(ctx: Context, step: MedicalStep) {
  const { actor, active, index, round, elapsed, time, transactionId } = ctx;
  let pending = ctx.pending;
  const health = actor.health;
  const save = health.deathSave;
  const before = structuredClone(health);
  let message: string;
  let grip: MedicalRecord["grip"];
  const declarationId = pending?.declarationId;
  requireValid(health.lifeState === "alive", "Dead combatants cannot receive medical changes.");
  switch (step.kind) {
    case "death-save": {
      requireValid(mortal(actor), "No Death Save due.");
      const body = resolveSheet(actor,index.armor).stats.BODY.effectiveValue;
      const penalty = save.basePenalty + save.accumulatedPenalty;
      const success = step.face !== 10 && step.face + penalty < body;
      save.lastRoll = step.face;
      save.lastResult = success ? "success" : "failure";
      save.accumulatedPenalty++;
      if (success) save.successfulSaves++;
      else {
        save.failedSaves++;
        health.lifeState = "dead";
        delete health.stabilization.unconsciousUntilElapsedSeconds;
        health.consciousness = "unconscious";
      }
      message = "Death Save · " + step.face + " + " + penalty + " vs BODY " + body + (success ? " · Survived" : " · Dead");
      break;
    }
    case "stabilize": {
      requireValid(stabilizationDV(actor) === step.dv && !health.stabilization.stabilized, "Invalid stabilization.");
      if (step.success) {
        health.stabilization = { stabilized: true, stabilizedAt: time };
        if (mortal(actor)) {
          health.hitPoints.current = 1;
          save.accumulatedPenalty = 0;
          health.consciousness = "unconscious";
          health.stabilization.unconsciousUntilElapsedSeconds = elapsed + 60;
        }
      }
      message = "Stabilization DV " + step.dv + (step.success ? " · Success" : " · Failed");
      break;
    }
    case "wake":
      requireValid(wakeDue(actor, elapsed), "Not due to wake.");
      health.consciousness = "conscious";
      delete health.stabilization.unconsciousUntilElapsedSeconds;
      message = "Conscious after one minute";
      break;
    case "overexertion": {
      const damage = repeatedDamage(actor, step.squares);
      requireValid(damage, "No movement damage due.");
      health.hitPoints.current -= damage;
      health.stabilization.stabilized = false;
      message = "Movement injury · " + step.squares + " squares · " + damage + " direct damage";
      break;
    }
    default: {
      requireValid(pending?.type === "consequences" && pending.targetId === actor.id, "No pending consequences.");
      if (step.kind === "mortality") {
        requireValid(pending.mortal && !pending.critical && !pending.extra, "Resolve injuries first.");
        message = "Mortally Wounded · Death Save at next turn start";
        pending = undefined;
        break;
      }
      requireValid(pending.critical || pending.extra, "No injury due.");
      if (step.kind === "injury-roll") {
        requireValid(!pending.rolled, "Already rolled.");
        const total = step.dice[0] + step.dice[1];
        const injury = bodyTable[total-2];
        const duplicate = actor.injuries.some(i => i.definitionId === injury.id);
        message = (pending.critical ? "Double sixes" : "Already mortal") + " · " + step.dice.join(" + ") +
          " · " + injury.name + (duplicate ? " · Duplicate, roll again" : "");
        if (!duplicate) pending = { ...pending, rolled: total };
        break;
      }
      requireValid(pending.rolled, "Roll the injury first.");
      const injury = bodyTable[pending.rolled-2];
      requireValid(!!injury.limb === !!step.side, "Choose the affected side only for a limb injury.");
      const victim = actor.loadout.hands.find(h => h.hand === step.side);
      if (injury.disables && victim) {
        grip = structuredClone(weaponState(actor));
        const weapon = actor.inventory.weapons.find(w => w.id === victim.equipmentInstanceId);
        requireValid(weapon, "Unsupported held equipment.");
        weapon.droppedAt = { ...actor.position! };
        actor.loadout.hands = actor.loadout.hands.filter(h => h.equipmentInstanceId !== weapon.id);
        if (actor.loadout.activeWeaponId === weapon.id) actor.loadout.activeWeaponId = null;
      }
      actor.injuries.push({ id: transactionId, definitionId: injury.id, location: "body", side: step.side,
        treatmentState: "untreated", inflictedByCombatantId: ctx.shooter ?? active,
        interruptedActorId: ctx.shooter ? active : undefined, inflictedAtRound: round, inflictedAtElapsedSeconds: elapsed });
      save.basePenalty += injury.base ?? 0;
      health.hitPoints.current -= 5;
      health.stabilization.stabilized = false;
      message = injury.name + (step.side ? " · " + step.side : "") + " · 5 direct damage · " + injury.effect +
        (grip ? " · Weapon dropped" : "");
      pending = pending.critical && pending.extra ? { type: "consequences", declarationId: pending.declarationId,
        targetId: actor.id, critical: false, mortal: true, extra: true } : undefined;
    }
  }
  const record: MedicalRecord = { before, step, after: structuredClone(health), message, grip, declarationId };
  return { record, pending };
}

export function applyMedical(ctx: CommandContext, actor: CombatantInstance, step: MedicalStep) {
  const { combat } = ctx.encounter;
  const result = medicalTransition({ actor, active: combat.currentTurn?.combatantId ?? actor.id,
    shooter: combat.pendingHeldAction?.attack ? combat.pendingHeldAction.action.actorId : undefined, index: ctx.index,
    round: combat.clock.roundNumber, elapsed: combat.clock.completedRounds * RED_ROUND_DURATION_SECONDS, time: ctx.now(),
    transactionId: ctx.transactionId, pending: combat.rangedPending }, step);
  combat.rangedPending = result.pending;
  ctx.emit("medical.resolved", result.record, medicalPages, actor.id);
}

export function medicalCommand(ctx: CommandContext, cmd: MedicalCommand) {
  const { encounter } = ctx;
  const turn = encounter.combat.currentTurn;
  requireValid(encounter.status === "active" && turn?.id === cmd.turnId && (encounter.combat.pendingHeldAction?.action.actorId ?? turn.combatantId) === cmd.actorId,
    "Use the active combatant and turn.");
  if (cmd.type === "death-save") {
    const actor = participant(encounter,cmd.actorId);
    requireValid(turn.stage === "start" && !turn.startOfTurnResolved && mortal(actor), "Death Save not due.");
    validateMode(encounter,cmd.mode);
    requireValid(!!cmd.face === (cmd.mode === "manual"), "Use one manual d10 or automatic dice.");
    const face = cmd.face ?? ctx.engine.roll({ count: 1, sides: 10 }).rolls[0];
    applyMedical(ctx,actor,{ kind: "death-save", mode: cmd.mode, face });
    turn.stage = "acting";
    turn.startOfTurnResolved = true;
    if (!conscious(actor)) turn.action = { status: "spent", kind: "custom" };
    promptSlot(ctx);
    return;
  }
  const pending = encounter.combat.rangedPending;
  requireValid(pending?.type === "consequences" && cmd.declarationId === pending.declarationId, "No matching consequences.");
  const target = participant(encounter,pending.targetId);
  const step = cmd.step;
  if (step.kind === "injury-roll") {
    requireValid(!pending.rolled && (pending.critical || pending.extra), "No injury roll due.");
    requireValid(bodyTable.some(entry => !target.injuries.some(i => i.definitionId === entry.id)),
      "All body injuries are present. No distinct result is available under the Core table.");
    validateMode(encounter,step.mode);
    requireValid(!!step.dice === (step.mode === "manual"), "Use two manual d6 or automatic dice.");
    const dice = step.dice ?? ctx.engine.roll({ count: 2, sides: 6 }).rolls;
    applyMedical(ctx,target,{ ...step, dice });
  } else applyMedical(ctx,target,step);
}
