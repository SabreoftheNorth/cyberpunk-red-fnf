import type { AttackDeclarationRecord, TurnActionState } from "../models";
import { requireValid, type CombatCommand, type CombatSession, type CommandContext } from "./contracts";
import { validateAttack } from "./targeting";
import { attackBudget, matchReservation } from "./held-attack";

export function attackPages(melee: boolean) {
  return melee ? [130, 169, 175, 176, 182] : [130, 169, 170, 172, 173, 182];
}

export function attackDeclaration(ctx: CommandContext, session: CombatSession,
  command: Extract<CombatCommand, { type: "declare-attack" | "cancel-attack" }>, transactionId: string): CombatSession {
  const { actorId, turnId } = command;
  const turn = attackBudget(ctx.encounter, turnId, actorId);
  requireValid(!session.pending, "Resolve or cancel the declared check first.");
  if (command.type === "cancel-attack") {
    const pending = session.pendingAttack;
    requireValid(pending?.record.declarationId === command.declarationId && pending.revision === ctx.revision,
      "No matching attack declaration.");
    ctx.emit("attack.declaration", { ...pending.record, state: "cancelled" }, [], actorId, "player");
    return { ...session, pendingAttack: undefined };
  }
  const held = ctx.encounter.combat.pendingHeldAction;
  if (held) matchReservation(held.action,command.choice);
  const assessment = validateAttack(ctx, actorId, command.choice);
  checkCapacity(turn.action, assessment.rof);
  const { weapon, targetName, distance, dv } = assessment;
  const record: AttackDeclarationRecord = {
    declarationId: transactionId, state: "locked", choice: command.choice, weapon, targetName, distance, dv,
  };
  ctx.emit("attack.declaration", record, attackPages(assessment.melee), actorId, "player");
  return { ...session, pendingAttack: { revision: ctx.revision + 1, record, assessment } };
}

// Core p. 169. A second attack must also come from a ROF 2 source.
export function checkCapacity(action: TurnActionState, rof: number) {
  if (action.status === "available") return;
  requireValid(action.status === "attacking" && action.attackBudget.spentCapacity === 1 &&
    action.attackBudget.attacksPerformed === 1, "The Action has already been used this turn.");
  requireValid(rof === 2, "The second attack requires a ROF 2 weapon.");
}
