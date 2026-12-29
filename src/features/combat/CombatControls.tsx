import { conscious, spinalTurn } from "../../domain/rules/trauma";
import { MedicalDialog } from "./MedicalDialog";
import { AttackDialog, DamageDialog } from "./AttackDialog";
import { WeaponDialog } from "./WeaponDialog";
import { useState } from "react";
import { Button } from "../../components/ui";
import type { CombatCommand, SkillUse } from "../../domain/combat/contracts";
import { isLive } from "../../domain/combat/initiative";
import type { Encounter, EncounterConclusion } from "../../domain/models";
import { encounterStore, useEncounterStore } from "../../stores/encounter-store";
import { useUIStore } from "../../stores/ui-store";
import { NewBattlefieldDialog } from "../editor/NewBattlefieldDialog";
import { CommandDialog, type CommandProps } from "./CommandDialog";
import { PrepareDialog, InitiativeDialog } from "./InitiativeDialog";
import { CheckDialog, RollDialog } from "./CheckDialog";

import { dueHolds, waiting } from "../../domain/combat/holds";
import { activeTasks } from "../../domain/combat/tasks";
import { remaining } from "../../domain/combat/movement";
import { MovementControls } from "./MovementControls";
import type { MovementPlan } from "./useMovementPlan";
import { ActionsDialog, EndDialog, HoldsDialog } from "./ActionDialogs";

type Panel = "medical" | "damage" | "attack" | "weapons" | "action" | "holds" | "prepare" | "queue" | "check" | "dice" | "reports" | "end" | "close" | "new";

function interrupted(encounter: Encounter) {
  return !!encounter.combat.pendingHeldAction || dueHolds(encounter).length > 0;
}

function CloseDialog(props: CommandProps) {
  const onlyAbandon = props.encounter.combat.currentTurn?.stage === "start" || props.encounter.status === "initiative" || props.encounter.combat.rangedPending?.type === "consequences";
  const [abandon, setAbandon] = useState(onlyAbandon);
  return <CommandDialog {...props} title="Finish encounter"
    actions={<Button type="submit" variant={abandon ? "danger" : "friendly"}>
      {abandon ? "Confirm abandonment" : "Confirm conclusion"}
    </Button>}
    submit={data => props.send(abandon ? { type: "abandon" } : {
      type: "complete", outcome: data.get("outcome") as EncounterConclusion["outcome"],
      summary: data.get("summary")?.toString().trim() || undefined,
    })}>
    <p>This closes the session permanently. Partial rounds add no time. Unfinished tasks are cancelled and waiting holds expire. History remains with this encounter until you replace it.</p>
    {!onlyAbandon && <label className="sheet-check">
      <input type="checkbox" checked={abandon} onChange={e => setAbandon(e.target.checked)} />Abandon without an outcome
    </label>}
    {!abandon && <>
      <label>Outcome<select name="outcome" required defaultValue="">
        <option disabled value="">Choose outcome</option>
        {["victory", "defeat", "retreat", "negotiated", "custom"].map(x => <option key={x}>{x}</option>)}
      </select></label>
      <label>Summary<textarea name="summary" /></label>
    </>}
  </CommandDialog>;
}

export function CombatControls({ movement }: { movement: MovementPlan }) {
  const { encounter, revision, session, dispatchCombat } = useEncounterStore(s => s);
  const selectedId = useUIStore(s => s.selection.selectedCombatantId);
  const [dialog, setDialog] = useState<{ panel: Panel; revision: number; useSkill?: SkillUse } | null>(null);
  const [error, setError] = useState("");
  const { status, combat, settings } = encounter;
  const turn = combat.currentTurn;
  const step = combat.rangedPending;
  const split = turn?.action.status === "attacking";
  const actor = encounter.combatants.find(c => c.id === turn?.combatantId);
  const { pending, reports } = session ?? { pending: null, reports: [] };
  const panel = dialog?.panel;
  const blocked = interrupted(encounter);
  const holds = waiting(encounter);
  const tasks = activeTasks(encounter);
  const standard = turn ? remaining(turn.movement.standard) : 0;
  const run = turn ? remaining(turn.movement.run) : 0;
  function open(panel: Panel, expected = revision, useSkill?: SkillUse) {
    setError("");
    setDialog({ panel, revision: expected, useSkill });
  }
  function close() {
    setError("");
    if (panel === "reports" && blocked && status === "active") open("holds");
    else setDialog(null);
  }
  function send(command: CombatCommand) {
    const result = dispatchCombat(dialog?.revision ?? revision, command);
    if (!result.accepted) {
      setError(result.message);
      return;
    }
    switch (command.type) {
      case "prepare":
      case "initiative": open("queue", result.revision); break;
      case "declare-attack": open("attack", result.revision); break;
      case "declare": open("dice", result.revision); break;
      case "resolve": open("reports", result.revision); break;
      default: {
        const next = encounterStore.getState().encounter;
        if (next.combat.rangedPending?.type === "damage") open("damage", result.revision);
        else if (next.status === "active" && (next.combat.rangedPending?.type === "consequences" ||
          next.combat.currentTurn?.stage === "start")) open("medical", result.revision);
        else if (next.status === "active" && interrupted(next)) open("holds", result.revision);
        else close();
      }
    }
  }
  const props = { encounter, send, close, error };
  const check = (use: SkillUse) => open("check", dialog?.revision ?? revision, use);
  if (movement.active && turn) return <MovementControls plan={movement} encounter={encounter} />;
  const deployed = encounter.combatants.filter(c => c.participation === "deployed").length;
  return <>
    <div className="flex flex-wrap items-center gap-2 overflow-auto rounded-panel border border-fnf-border bg-fnf-surface px-4 py-2">
      <div className="mr-auto max-w-md">
        <strong className="block truncate font-tactical text-lg uppercase tracking-wider text-fnf-friendly">
          {actor?.identity.name ?? encounter.name} · {status}
        </strong>
        <p className="truncate font-data text-xs text-fnf-muted">
          {turn ? "Move " + standard + " sq" + (turn.movement.run ? " · Run " + run + " sq" : "") +
            " · Action " + (split ? "1 ROF 2 attack left" : turn.action.status) + " · " + settings.diceMode + " · " + settings.ruleMode
            : status === "preparation" ? deployed + " deployed · Edit mode for setup"
            : encounter.conclusion ? encounter.conclusion.outcome + " · " + (encounter.conclusion.summary ?? "")
            : status === "initiative" ? combat.initiative.status : "Session closed"}
        </p>
        {turn && actor?.posture === "prone" && <p className="text-xs text-fnf-warning">Prone · Use Get Up before moving</p>}
        {actor && turn && <p className="text-xs text-fnf-warning">
          {!conscious(actor) ? actor.health.lifeState === "dead" ? "Dead · End turn" : "Unconscious · End turn" :
            spinalTurn(encounter,actor,turn.roundNumber) ? "Spinal Injury · No Action this turn" : ""}
        </p>}
        {!!tasks.length && <p className="truncate text-xs text-fnf-friendly">
          {tasks.map(t => t.action.notes + " · " + t.investedSeconds + "/" + t.requiredSeconds + " s").join(" / ")}
        </p>}
        {!dialog && error && <p role="alert" className="text-xs text-fnf-warning">{error}</p>}
      </div>
      {status === "preparation" ? <Button variant="friendly" onClick={() => open("prepare")}>Prepare initiative</Button>
        : step?.type === "damage" ? <Button variant="primary" onClick={() => open("damage")}>
          Resolve damage · {step.count}d6</Button>
        : step?.type === "consequences" || turn?.stage === "start" ? <>
          <Button variant="primary" onClick={() => open("medical")}>
            {turn?.stage === "start" ? "Death Save" : "Resolve consequences"}
          </Button>
          <Button variant="danger" onClick={() => open("close")}>Abandon</Button>
        </>
        : session?.pendingAttack ? <Button variant="primary" onClick={() => open("attack")}>Pending attack</Button>
        : pending ? <Button variant="primary" onClick={() => open("dice")}>Pending check</Button>
        : <>
          <Button onClick={() => open("queue")}>{status === "initiative" ? "Resolve initiative" : "Queue"}</Button>
          {!!reports.length && <Button onClick={() => open("reports")}>Results</Button>}
          {status === "active" && turn && <>
            {blocked ? <Button variant="primary" onClick={() => open("holds")}>Resolve Held Action</Button> :
              actor && !conscious(actor) ? <>
                {!!holds.length && <Button onClick={() => open("holds")}>Held Actions · {holds.length}</Button>}
                <Button variant="primary" onClick={() => open("end")}>End turn</Button>
              </> : <>
              <Button variant="friendly" disabled={actor?.posture === "prone" || !(standard || run)}
                onClick={() => movement.begin(standard ? "standard" : "run")}>Move</Button>
              <Button onClick={() => open("weapons")}>Weapons</Button>
              <Button disabled={!split && turn.action.status !== "available"} onClick={() => open("attack")}>Declare attack</Button>
              {split && <Button onClick={() => send({ type: "forgo-attack", turnId: turn.id, actorId: turn.combatantId })}>
                Forgo second attack</Button>}
              <Button variant="friendly" disabled={turn.action.status !== "available"}
                onClick={() => open("action")}>Actions</Button>
              {turn.action.status === "available" && <Button onClick={() => open("check", revision,
                { source:"stabilize", turnId:turn.id, targetId:"" })}>Stabilize</Button>}
              {!!holds.length && <Button variant="primary" onClick={() => open("holds")}>Held Actions · {holds.length}</Button>}
              <Button title="Standalone adjudication without Action cost" onClick={() => open("check")}>Skill Check</Button>
              <Button variant="primary" onClick={() => open("end")}>End turn</Button>
            </>}
            <Button onClick={() => send({ type: "pause" })}>Pause</Button>
          </>}
          {status === "paused" && <Button variant="friendly" onClick={() => send({ type: "resume" })}>Resume</Button>}
          {isLive(encounter) ? <Button variant="ghost" disabled={blocked} onClick={() => open("close")}>
            {status === "initiative" ? "Abandon" : "Finish"}
          </Button> : <Button variant="friendly" onClick={() => open("new")}>New Battlefield</Button>}
        </>}
    </div>
    {panel === "prepare" && <PrepareDialog {...props} />}
    {panel === "medical" && session && <MedicalDialog key={revision} {...props} session={session} />}
    {panel === "damage" && session && <DamageDialog {...props} session={session} />}
    {panel === "attack" && <AttackDialog {...props} pending={session?.pendingAttack} />}
    {panel === "weapons" && <WeaponDialog {...props} />}
    {panel === "queue" && <InitiativeDialog {...props} />}
    {panel === "action" && <ActionsDialog {...props} check={check} />}
    {panel === "holds" && <HoldsDialog attack={() => open("attack")} key={revision} {...props} check={check} />}
    {panel === "check" && <CheckDialog {...props} useSkill={dialog?.useSkill} reports={reports} selectedId={selectedId ?? undefined} />}
    {panel === "dice" && pending && <RollDialog {...props} pending={pending} reports={reports} />}
    {panel === "reports" && <RollDialog {...props} reports={reports} />}
    {panel === "end" && turn && <EndDialog {...props} />}
    {panel === "close" && <CloseDialog {...props} />}
    {panel === "new" && <NewBattlefieldDialog onClose={close} />}
  </>;
}
