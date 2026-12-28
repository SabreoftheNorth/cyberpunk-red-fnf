import { useState } from "react";
import { Button } from "../../components/ui";
import type { CombatCommand } from "../../domain/combat/contracts";
import { isLive } from "../../domain/combat/initiative";
import type { EncounterConclusion } from "../../domain/models";
import { useEncounterStore } from "../../stores/encounter-store";
import { useUIStore } from "../../stores/ui-store";
import { NewBattlefieldDialog } from "../editor/NewBattlefieldDialog";
import { CommandDialog, type CommandProps } from "./CommandDialog";
import { PrepareDialog, InitiativeDialog } from "./InitiativeDialog";
import { CheckDialog, RollDialog } from "./CheckDialog";

type Panel = "prepare" | "queue" | "check" | "dice" | "reports" | "end" | "close" | "new";

function CloseDialog(props: CommandProps) {
  const [abandon, setAbandon] = useState(props.encounter.status === "initiative");
  return <CommandDialog {...props} title="Finish encounter"
    actions={<Button type="submit" variant={abandon ? "danger" : "friendly"}>
      {abandon ? "Confirm abandonment" : "Confirm conclusion"}
    </Button>}
    submit={data => props.send(abandon ? { type: "abandon" } : {
      type: "complete", outcome: data.get("outcome") as EncounterConclusion["outcome"],
      summary: data.get("summary")?.toString().trim() || undefined,
    })}>
    <p>This closes the session permanently. Partial rounds add no time. History stays available until you replace the battlefield or reload.</p>
    {props.encounter.status !== "initiative" && <label className="sheet-check">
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

export function CombatControls() {
  const { encounter, revision, session, dispatchCombat } = useEncounterStore(s => s);
  const selectedId = useUIStore(s => s.selection.selectedCombatantId);
  const [dialog, setDialog] = useState<{ panel: Panel; revision: number } | null>(null);
  const [error, setError] = useState("");
  const { status, combat, settings } = encounter;
  const turn = combat.currentTurn;
  const actor = encounter.combatants.find(c => c.id === turn?.combatantId);
  const { pending, reports } = session ?? { pending: null, reports: [] };
  const panel = dialog?.panel;
  function open(panel: Panel, expected = revision) {
    setError("");
    setDialog({ panel, revision: expected });
  }
  function close() {
    setError("");
    setDialog(null);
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
      case "declare": open("dice", result.revision); break;
      case "resolve": open("reports", result.revision); break;
      default: close();
    }
  }
  const props = { encounter, send, close, error };
  const deployed = encounter.combatants.filter(c => c.participation === "deployed").length;
  return <>
    <div className="flex flex-wrap items-center gap-3 overflow-auto rounded-panel border border-fnf-border bg-fnf-surface px-4 py-2">
      <div className="mr-auto max-w-md">
        <strong className="block truncate font-tactical text-lg uppercase tracking-wider text-fnf-friendly">
          {actor?.identity.name ?? encounter.name} · {status}
        </strong>
        <p className="truncate font-data text-xs text-fnf-muted">
          {turn ? "Move " + (turn.movement.standard.grantedSquares - turn.movement.standard.spentSquares) +
            " sq · Action " + turn.action.status + " · " + settings.diceMode + " · " + settings.ruleMode
            : status === "preparation" ? deployed + " deployed · Edit mode for setup"
            : encounter.conclusion ? encounter.conclusion.outcome + " · " + (encounter.conclusion.summary ?? "")
            : status === "initiative" ? combat.initiative.status : "Session closed"}
        </p>
        {!dialog && error && <p role="alert" className="text-xs text-fnf-warning">{error}</p>}
      </div>
      {status === "preparation" ? <Button variant="friendly" onClick={() => open("prepare")}>Prepare initiative</Button>
        : pending ? <Button variant="primary" onClick={() => open("dice")}>Pending check</Button>
        : <>
          <Button onClick={() => open("queue")}>{status === "initiative" ? "Resolve initiative" : "Queue"}</Button>
          {!!reports.length && <Button onClick={() => open("reports")}>Results</Button>}
          {status === "active" && <>
            <Button variant="friendly" onClick={() => open("check")}>Skill Check</Button>
            <Button variant="primary" onClick={() => open("end")}>End turn</Button>
            <Button onClick={() => send({ type: "pause" })}>Pause</Button>
          </>}
          {status === "paused" && <Button variant="friendly" onClick={() => send({ type: "resume" })}>Resume</Button>}
          {isLive(encounter) ? <Button variant="ghost" onClick={() => open("close")}>
            {status === "initiative" ? "Abandon" : "Finish"}
          </Button> : <Button variant="friendly" onClick={() => open("new")}>New Battlefield</Button>}
        </>}
    </div>
    {panel === "prepare" && <PrepareDialog {...props} />}
    {panel === "queue" && <InitiativeDialog {...props} />}
    {panel === "check" && <CheckDialog {...props} reports={reports} selectedId={selectedId ?? undefined} />}
    {panel === "dice" && pending && <RollDialog {...props} pending={pending} reports={reports} />}
    {panel === "reports" && <RollDialog {...props} reports={reports} />}
    {panel === "end" && turn && <CommandDialog {...props} title="End turn"
      actions={<Button variant="primary" onClick={() => send({
        type: "end-turn", actorId: turn.combatantId, turnId: turn.id,
      })}>Confirm end turn</Button>}>
      <p>End {actor?.identity.name}’s turn and forfeit unused movement and Action? This advances the queue.</p>
    </CommandDialog>}
    {panel === "close" && <CloseDialog {...props} />}
    {panel === "new" && <NewBattlefieldDialog onClose={close} />}
  </>;
}
