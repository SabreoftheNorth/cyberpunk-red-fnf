import { cappedGrant } from "./held-attack";
import { resolveSheet } from "../rules";
import { medicalCommand } from "./medical";
import { conscious } from "../rules/trauma";
import { guardRanged, rangedCommand } from "./ranged";
import { attackDeclaration } from "./attack-declaration";
import { guardInterruption, turnCommand } from "./execution";
import { validateDeploymentPosition } from "../validation/deployment";
import { checkCommand } from "./checks";
import type { DiceEngine } from "../dice";
import { createEncounterHistory, createEncounterSnapshot, type FactoryContext } from "../factories";
import { RED_ROUND_DURATION_SECONDS, type CombatEvent, type Encounter, type EncounterTransactionKind } from "../models";
import { EncounterSchema, validateEncounter, validateHistory, type CatalogIndex, type ValidationCatalog } from "../validation";
import { commandSchema, committedTransactions, core, requireValid, type CombatCommand, type CombatSession, type CommandContext } from "./contracts";
import { lifecycle } from "./lifecycle";

export interface CombatServices {
  context: FactoryContext;
  engine: DiceEngine;
  catalog: ValidationCatalog;
  index: CatalogIndex;
}
export interface CombatState {
  encounter: Encounter;
  revision: number;
  session: CombatSession | null;
}
export type CommandReceipt = { accepted: false; message: string } |
  { accepted: true; revision: number; transactionId: string };

function validate(encounter: Encounter, services: CombatServices) {
  const parsed = EncounterSchema.safeParse(encounter);
  requireValid(parsed.success, parsed.error?.issues[0].message ?? "Invalid encounter.");
  const result = validateEncounter(encounter, {}, services.catalog);
  requireValid(result.valid, result.issues.find(i => i.severity === "error")?.message ?? "Invalid encounter.");
}

// A private draft and one publish boundary. Historical snapshots, events and
// command input must never share mutable data with the working encounter.
export function executeCombat(state: CombatState, expectedRevision: number, input: CombatCommand, services: CombatServices) {
  requireValid(expectedRevision === state.revision, "Stale command. Reopen the controls.");
  const parsed = commandSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(issue.path.join(".") + " · " + issue.message);
  }
  const command = parsed.data;
  const resolvesAttack = command.type === "strike" || command.type === "fire-cover" || command.type === "fire";
  requireValid(state.session || command.type === "prepare", "Prepare initiative first.");
  validate(state.encounter, services);
  if (command.type === "prepare") {
    for (const c of state.encounter.combatants) {
      if (c.participation !== "deployed" || !c.position) continue;
      const position = validateDeploymentPosition(state.encounter, c.position, services.catalog, c.id);
      if (!position.valid) throw new Error(c.identity.name + " · " + position.reason);
    }
  }
  const encounter = structuredClone(state.encounter);
  const { context, engine, index } = services;
  const createdAt = context.now();
  // The recovery journal shares one namespace for snapshot, transaction and
  // event IDs. validateHistory only sees the suffix since the last restore.
  const used = new Set<string>();
  let footSquares = 0;
  let firstWeaponChange = true;
  if (state.session) {
    used.add(state.session.history.initialSnapshotId);
    for (const tx of committedTransactions(state.session)) {
      used.add(tx.beforeSnapshotId);
      used.add(tx.afterSnapshotId);
      used.add(tx.id);
      for (const event of tx.events) {
        used.add(event.id);
        if (event.type === "movement.resolved" && event.context.turnId === encounter.combat.currentTurn?.id) {
          footSquares += event.payload.result.path.positions.length - 1;
        }
        if ((command.type === "weapon" || resolvesAttack) &&
            ((event.type === "medical.resolved" && event.payload.grip) || event.type === "weapon.handled" || event.type === "melee.strike" || event.type === "ranged.shot") &&
            event.actorId === command.actorId) firstWeaponChange = false;
      }
    }
  }
  const factory = {
    generateId() {
      const id = context.generateId();
      requireValid(id.trim() && !used.has(id), "Invalid or duplicate combat ID.");
      used.add(id);
      return id;
    },
    now: () => createdAt,
  };
  let session = state.session;
  if (!session) {
    const initial = createEncounterSnapshot(state.encounter, state.revision, factory);
    session = { history: createEncounterHistory(initial), snapshots: [initial], pending: null, reports: [] };
  }
  const { history, snapshots } = session;
  requireValid(history.encounterId === encounter.id && snapshots.at(-1)?.revision === state.revision,
    "Session does not match this encounter.");
  const transactionId = factory.generateId();
  const events: CombatEvent[] = [];
  const previous = history.transactions.at(-1) ?? session.archivedTransactions?.at(-1);
  let sequence = previous?.events.at(-1)?.sequence ?? 0;
  const ctx: CommandContext = {
    ...factory, transactionId, footSquares, encounter, index, engine, firstWeaponChange, catalog: services.catalog, revision: state.revision,
    emit(type, payload, pages, actorId, origin = "rule-engine") {
      const { currentTurn, clock, initiative } = encounter.combat;
      events.push({
        id: factory.generateId(), transactionId, sequence: ++sequence, createdAt, origin, actorId,
        context: {
          encounterId: encounter.id, roundNumber: clock.roundNumber, turnId: currentTurn?.id ?? null,
          activeCombatantId: initiative.activeCombatantId,
          elapsedSeconds: clock.completedRounds * RED_ROUND_DURATION_SECONDS,
        },
        type, payload: structuredClone(payload), ruleReferences: core(pages),
      } as CombatEvent);
    },
  };
  const turn = encounter.combat.currentTurn;
  if (turn?.stage === "start" && encounter.status === "active") {
    requireValid(command.type === "death-save" || command.type === "abandon", "Resolve the Death Save first.");
  } else guardInterruption(encounter, command);
  if (turn && !encounter.combat.pendingHeldAction?.attack && !conscious(encounter.combatants.find(a => a.id === turn.combatantId)!)) {
    requireValid(["death-save","abandon","complete","pause","resume","end-turn","trigger","forgo","execute-held",
      "resolve","cancel-check"].includes(command.type) ||
      (command.type === "declare" && command.check.useSkill?.source === "held"), "This combatant cannot act.");
  }
  guardRanged(encounter, command.type);
  let kind: EncounterTransactionKind;
  requireValid(!session.pendingAttack || resolvesAttack || command.type === "cancel-attack", "Resolve or cancel the pending attack declaration first.");
  if (command.type === "death-save" || command.type === "consequence") {
    requireValid(!session.pending, "Finish the locked check first.");
    medicalCommand(ctx, command);
    kind = "manual-adjustment";
  } else if (resolvesAttack || command.type === "damage" || command.type === "forgo-attack") {
    kind = "action";
    session = rangedCommand(ctx, session, command);
  } else if (command.type === "declare-attack" || command.type === "cancel-attack") {
    kind = "action";
    session = attackDeclaration(ctx, session, command, transactionId);
  } else if (command.type === "declare" || command.type === "resolve" || command.type === "cancel-check") {
    kind = (command.type === "declare" ? command.check : session.pending?.declaration)?.useSkill
      ? "action" : "manual-adjustment";
    session = checkCommand(ctx, session, command);
  } else {
    requireValid(!session.pending, "Resolve or cancel the declared check first.");
    kind = "turnId" in command && command.type !== "end-turn" ? turnCommand(ctx, command) : lifecycle(ctx, command);
  }
  if (turn && encounter.combat.pendingHeldAction?.attack &&
      (command.type === "damage" || command.type === "consequence")) {
    const actor = encounter.combatants.find(a => a.id === turn.combatantId)!;
    const move = resolveSheet(actor,index.armor).stats.MOVE.effectiveValue;
    for (const pool of [turn.movement.standard,turn.movement.run]) {
      if (!pool) continue;
      pool.grantedSquares = cappedGrant(pool.grantedSquares,pool.spentSquares,move);
      pool.closed = pool.started && pool.spentSquares === pool.grantedSquares;
    }
  }
  encounter.metadata.updatedAt = createdAt;
  validate(encounter, services);
  const revision = state.revision + 1;
  const after = createEncounterSnapshot(encounter, revision, factory);
  const nextSnapshots = [...snapshots, after];
  const nextHistory = {
    ...history, cursor: history.cursor + 1, currentSnapshotId: after.id,
    transactions: [...history.transactions, {
      id: transactionId, encounterId: encounter.id, kind, description: command.type,
      actorId: events.find(e => e.actorId)?.actorId, createdAt, events,
      beforeSnapshotId: history.currentSnapshotId, afterSnapshotId: after.id,
    }],
  };
  const integrity = validateHistory(nextHistory, nextSnapshots);
  requireValid(integrity.valid, integrity.issues[0]?.message ?? "Invalid combat history.");
  return { encounter, revision, session: { ...session, history: nextHistory, snapshots: nextSnapshots } };
}
