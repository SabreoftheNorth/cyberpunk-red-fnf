import { holdLabel, planLabel } from "../combat/turn-presentation";
import type { CombatEvent, CombatLogEntry, CombatLogState, Encounter, ShotCheck } from "../../domain/models";
import { committedTransactions, type CombatSession, type LockedSide, type CheckReport } from "../../domain/combat/contracts";

function calculation(side: LockedSide, report: CheckReport) {
  const { skillBase: base, modifiers, input } = side;
  const { task, useSkill, improvedOdds } = report.check.declaration;
  const stat = base.statResult;
  return [
    task + " · " + (useSkill ? "Use a Skill · " + useSkill.source : "Standalone · no Action cost"),
    ...(improvedOdds ? ["Improved odds · " + improvedOdds] : []),
    [base.stat + " " + stat.baseValue, ...stat.modifiers.map(m => m.source + " " + m.value),
      "effective " + stat.effectiveValue].join(" · "),
    (base.mode === "base" ? "Recorded Base " + base.recordedBase + " · included STAT " + base.referenceStatValue +
      " · change " + base.statAdjustment : "Level " + (base.skillLevel ?? "0 (untrained)")) +
      (base.specialization ? " · " + base.specialization : ""),
    ...base.appliedModifiers.map(m => m.source + " " + m.value),
    ...base.excludedModifierIds.map(id => "Included in Base · " + id),
    ...modifiers.excludedModifiers.map(m => "Excluded · " + m.modifier.source + " · " + m.reason),
    ...(input.complementaryId ? ["Complementary check · " + input.complementaryId] : []),
    ...(input.extraTime ? ["Extra time · " + input.extraTime.normalSeconds + " → " + input.extraTime.actualSeconds + " s"] : []),
  ];
}

function shotDetails(side: ShotCheck) {
  const extra = side.additionalRoll === null ? "" : (side.initialRoll === 1 ? " − " : " + ") + side.additionalRoll;
  return [
    side.skill + " · " + side.mode + " · Base " + side.base +
      side.modifiers.map(m => " · " + m.source + " (" + m.value + ")").join("") +
      " + LUCK " + side.luckSpent + " + d10 " + side.initialRoll + extra + " = " + side.total,
    "LUCK · " + side.luckBefore + " → " + (side.luckBefore - side.luckSpent),
  ];
}

function describe(event: CombatEvent, name: (id: string) => string, encounter: Encounter,
  report: CheckReport | undefined):
  Pick<CombatLogEntry, "category" | "message" | "details"> {
  const actor = event.actorId ? name(event.actorId) + " · " : "";
  switch (event.type) {
    case "medical.resolved": {
      const { step, before, after, message, declarationId } = event.payload;
      return { category: step.kind === "injury-roll" || step.kind === "apply-injury" ? "injury" : "health",
        message: actor + message, details: [
          "HP " + before.hitPoints.current + " → " + after.hitPoints.current + " · " + after.lifeState + " · " + after.consciousness,
          "Death Save penalty · base " + after.deathSave.basePenalty + " · accumulated " + after.deathSave.accumulatedPenalty,
          ...("mode" in step ? ["Dice · " + step.mode] : []),
          ...(step.kind === "stabilize" ? ["Action spent · check " + step.checkId] : []),
          ...(declarationId ? ["Declaration · " + declarationId] : []),
        ] };
    }
    case "encounter.status-changed":
      return { category: "system", message: "Encounter " + event.payload.current, details: [event.payload.previous + " → " + event.payload.current] };
    case "round.started":
    case "round.ended":
      return { category: "turn", message: "Round " + event.payload.roundNumber + " " + event.type.split(".")[1] };
    case "turn.started":
    case "turn.ended":
      return { category: "turn", message: actor + "Turn " + event.type.split(".")[1] };
    case "initiative.order-established":
      return { category: "initiative", message: "Queue · " + event.payload.combatantIds.map(name).join(" → ") };
    case "initiative.rolled": {
      const { initiativeValue, tieBreakRolls, initialRoll } = event.payload.entry;
      const roll = tieBreakRolls.at(-1) ?? initialRoll;
      return { category: "initiative", message: actor + "Initiative " + initiativeValue +
        tieBreakRolls.map(r => " · tie " + r.total).join(""),
        details: roll ? [(tieBreakRolls.length ? "Tie pass " + tieBreakRolls.length : "Original score") +
          " · effective REF " + roll.reflex + " + d10 " + roll.dieResult +
          roll.modifiers.map(m => " + " + m.source + " (" + m.value + ")").join("") + " = " + roll.total] : [] };
    }
    case "attack.declaration": {
      const { state, weapon, targetName, choice, distance, dv, declarationId } = event.payload;
      const { defense, target } = choice;
      return { category: "attack", message: actor + "Declaration " + state + " · " + weapon + " → " + targetName,
        details: [
          distance + " m/yd · " + (defense.type === "range" ? "Range DV " + dv : "Opposed Evasion"),
          "Declared LUCK · attacker " + choice.luck + (defense.type === "evasion" ? " · defender " + defense.luck : ""),
          "No roll or resource expenditure", "Weapon · " + choice.weaponId + " · " + choice.profileId,
          ...(target.type === "object" ? ["Cover · " + target.objectId + " · section " + target.sectionId] : []),
          "Declaration · " + declarationId,
        ] };
    }
    case "attack.forgone":
      return { category: "attack", message: actor + "Second attack forgone · Action spent" };
    case "melee.strike":
    case "ranged.shot": {
      const shot = event.payload;
      const object = encounter.battlefield.objectLayer.objects.find(o => o.id === shot.targetId);
      const target = shot.sectionId && object ? (object.label || "Cover") + " #" +
        (object.sections.findIndex(s => s.id === shot.sectionId) + 1) : name(shot.targetId);
      return { category: "attack", message: actor + (shot.hit ? "Hit" : "Miss") + " · " + shot.name + " → " +
        target + " · " + shot.attack.total + (shot.evasion ? " vs Evasion " : " vs DV ") + shot.dv +
        (shot.malfunction ? " · Malfunction" : ""), details: [
          ...(event.context.activeCombatantId && event.context.activeCombatantId !== event.actorId ?
            ["Held Attack during " + name(event.context.activeCombatantId) + "’s turn"] : []),
          ...shotDetails(shot.attack),
          ...(shot.evasion ? [name(shot.targetId) + " · Reactive Evasion", ...shotDetails(shot.evasion)] : []),
          ...(shot.sectionId ? ["Section · " + shot.sectionId] : []),
          (shot.melee ? "Strike " : "Loaded " + shot.loadedBefore + " → " + (shot.loadedBefore - 1) + " · Shot ") + shot.number +
            " · ROF " + shot.rof + (shot.number < shot.rof ? " · One ROF 2 attack left" : " · Action spent"),
          ...(shot.malfunction ? ["Poor quality · Clear malfunction before further use"] : []),
          "Weapon · " + shot.weaponId, "Declaration · " + shot.declarationId,
        ] };
    }
    case "cover.damage": {
      const d = event.payload;
      return { category: "damage", message: actor + "Cover HP " + d.hpBefore + " → " + d.hpAfter +
        (d.hpAfter ? "" : " · Destroyed"), details: [
          d.mode + " · " + d.dice.join(" + ") + " = " + d.total + " · " + d.excess + " excess lost",
          "Object · " + d.targetId + " · section " + d.sectionId, "Declaration · " + d.declarationId,
        ] };
    }
    case "melee.damage":
    case "ranged.damage": {
      const d = event.payload;
      return { category: "damage", message: actor + name(d.targetId) + " · " + d.total + (event.type === "melee.damage" ? " vs half body SP " : " vs body SP ") + d.sp +
        " · HP " + d.hpBefore + " → " + d.hpAfter + (d.critical || (d.mortal && d.hpAfter < d.hpBefore) ? " · Check consequences" : ""), details: [
          d.mode + " · " + d.dice.length + "d6 · " + d.dice.join(" + ") + " = " + d.total,
          ...d.layers.map(l => "Body SP " + l.before + " → " + l.after + " · " + l.id),
          ...(d.critical ? ["Critical Injury and bonus damage pending"] : []),
          ...(d.mortal ? ["Mortally Wounded"] : []),
          ...(d.hpBefore < 1 && d.hpAfter < d.hpBefore ? ["Additional injury and +1 Death Save penalty"] : []),
          "Declaration · " + d.declarationId,
        ] };
    }
    case "weapon.handled": {
      const { name: weapon, weaponId, handling, position, cost, transfer } = event.payload;
      const labels = { draw: "Drew", drop: "Dropped", stow: "Stowed", select: "Selected",
        reload: "Reloaded", "clear-malfunction": "Cleared malfunction on" };
      const change = transfer ? " · " + transfer.loadedBefore + " → " + transfer.loadedAfter + " loaded" : "";
      return { category: "equipment", message: actor + labels[handling.operation] + " " + weapon + change +
        (cost ? " · Action spent" : " · Free"), details: [
          "Weapon · " + weaponId,
          ...(handling.operation === "draw" ? ["Accessibility confirmed · " + handling.grip + " · selected"] : []),
          ...(handling.operation === "drop" ? ["Ground · " + position.x + ", " + position.y] : []),
          ...(handling.operation === "select" ? ["Selection only · application control"] : []),
          ...(transfer ? [transfer.ammunitionId + " · reserve " + transfer.reserveBefore + " → " + transfer.reserveAfter,
            "Transferred " + (transfer.loadedAfter - transfer.loadedBefore) + " rounds"] : []),
        ] };
    }
    case "movement.resolved": {
      const { result: r } = event.payload;
      return { category: "movement", message: actor + r.movementBudget + " · " + r.movementSpent +
        " sq spent · " + r.movementRemaining + " left · stopped at " + r.destination.x + ", " + r.destination.y,
        details: [r.path.positions.map(p => p.x + ", " + p.y).join(" → ")] };
    }
    case "action.declared":
      return { category: "action", message: actor + "Declared · " + planLabel(encounter, event.payload.intent) };
    case "action.resolved": {
      const { intent, notes } = event.payload.result;
      const { payment, runGranted } = event.payload;
      const cost = { turn: "Action spent", held: "Held Action resolved", installment: "Task result" }[payment];
      return { category: "action", message: actor + [cost, intent.kind, runGranted && runGranted + " sq granted", intent.notes, notes].filter(Boolean).join(" · "),
        details: [planLabel(encounter, intent)] };
    }
    case "task.changed": {
      const { task, decision } = event.payload;
      const label = { retain: "Retain progress", cancel: "Cancelled", progress: "Progress", completed: "Completed" };
      return { category: "action", message: actor + (decision === "progress" || decision === "completed" ? "Action spent · " : "") + label[decision] + " · " + task.action.notes + " · " +
        task.investedSeconds + "/" + task.requiredSeconds + " s", details: [planLabel(encounter, task.action)] };
    }
    case "held-action.changed": {
      const { current, previous, hold } = event.payload;
      return { category: "action", message: "Held Action " + current + " · " + holdLabel(encounter, hold),
        details: [previous ? previous + " → " + current : "Action reserved · no second Action cost",
          ...(hold.intendedAction.reservedWeapons ?? []).map(id => "Reserved weapon · " + id),
          ...(hold.intendedAction.target.type === "object" && hold.intendedAction.target.sectionId ?
            ["Section · " + hold.intendedAction.target.sectionId] : []),
          "Declaration turn · " + hold.declaredDuringTurnId, "Hold · " + hold.id] };
    }
    case "check.resolved": {
      const { result } = event.payload;
      const opposition = result.opposition;
      const target = opposition.type === "difficulty-value" ? "DV " + opposition.difficultyValue
        : opposition.type === "opposed-check" ? name(opposition.opponentId) + " " + opposition.opponentTotal : "";
      const { luck } = event.payload;
      const side = report?.actor.id === result.id ? report.check.actor : report?.check.defender;
      const { roll } = result;
      return { category: "dice", message: actor + result.base.skillId + " " + result.finalTotal + " vs " + target + " · " + result.outcome +
        (luck.spent ? " · LUCK spent " + luck.spent : ""),
        details: [
          ...(report && side ? calculation(side, report) : []),
          [...roll.modifiers.map(m => m.source + " (" + m.value + ")"), ...roll.dice.map(d => "d10 (" + d.contribution + ")")].join(" + ") +
            " = " + result.finalTotal + " · margin " + result.margin,
          "LUCK spent " + luck.spent + " · " + luck.before + " → " + luck.after,
          "Check · " + result.id + " · " + result.criticalState,
        ] };
    }
    case "dice.rolled": {
      const { roll } = event.payload;
      return { category: "dice", message: actor + roll.mode + " " + roll.purpose + " · d10 " +
        roll.dice.map(d => d.contribution).join(" / ") + " · total " + roll.total,
        details: ["Roll · " + roll.id, ...roll.dice.map(d => d.purpose + " · face " + d.value + " · contribution " + d.contribution),
          ...roll.modifiers.map(m => m.source + " " + m.value)] };
    }
    case "rule.overridden": {
      const ruling = event.payload.override;
      return { category: "warning", message: actor + ruling.ruleCode + " · " + ruling.reason,
        details: [ruling.description, ruling.mode + " · " + ruling.authorization + " · revision " + ruling.stateRevision,
          "Action · " + ruling.actionId + " · violation " + ruling.violationId] };
    }
    case "system.note":
      return { category: "system", message: actor + event.payload.message };
    default:
      return { category: "system", message: event.type };
  }
}

function targets(event: CombatEvent) {
  switch (event.type) {
    case "ranged.shot": return event.payload.sectionId ? [] : [event.payload.targetId];
    case "melee.strike":
    case "melee.damage":
    case "ranged.damage": return [event.payload.targetId];
    case "attack.declaration": {
      const target = event.payload.choice.target;
      return target.type === "combatant" ? [target.combatantId] : [];
    }
    case "initiative.order-established": return event.payload.combatantIds;
    case "check.resolved": {
      const { opposition } = event.payload.result;
      return opposition.type === "opposed-check" ? [opposition.opponentId] : [];
    }
    case "held-action.changed":
    case "task.changed":
    case "action.declared":
    case "action.resolved": {
      const { target } = event.type === "held-action.changed" ? event.payload.hold.intendedAction :
        event.type === "task.changed" ? event.payload.task.action :
        event.type === "action.declared" ? event.payload.intent : event.payload.result.intent;
      return target.type === "combatant" ? [target.combatantId] : [];
    }
    default: return [];
  }
}

export function sessionLog(encounter: Encounter, session: CombatSession | null): CombatLogState {
  const names = new Map(encounter.combatants.map(c => [c.id, c.identity.name]));
  const name = (id: string) => names.get(id) ?? id;
  const entries: CombatLogEntry[] = [];
  const reports = new Map<string, CheckReport>();
  for (const report of session?.reports ?? []) {
    reports.set(report.actor.id, report);
    if (report.defender) reports.set(report.defender.id, report);
  }
  for (const tx of session ? committedTransactions(session) : []) {
    for (const event of tx.events) {
      const { context, actorId, ruleReferences } = event;
      const report = event.type === "check.resolved" ? reports.get(event.payload.result.id) : undefined;
      entries.push({
        id: event.id, eventId: event.id, encounterId: encounter.id, transactionId: tx.id,
        actorId, eventType: event.type, sequence: event.sequence, createdAt: event.createdAt,
        roundNumber: context.roundNumber, turnId: context.turnId, targetIds: targets(event),
        severity: event.type === "rule.overridden" ? "warning" : "info",
        ...describe(event, name, encounter, report),
        audit: [
          ...(actorId ? ["Actor · " + name(actorId) + " · " + actorId] : []),
          "Round " + context.roundNumber + " · " + context.elapsedSeconds + " s · " +
            (context.activeCombatantId ? name(context.activeCombatantId) + " · turn " + context.turnId : "Outside a turn"),
          ...ruleReferences.map(r => r.book + " · pp. " + r.pages.join(", ") + (r.section ? " · " + r.section : "")),
          "Transaction · " + tx.description + " · " + tx.id,
          event.type + " · " + event.id + " · " + event.origin + " · " + event.createdAt,
        ],
      });
    }
  }
  return { encounterId: encounter.id, entries };
}
