import { attackActor } from "../../domain/combat/held-attack";
import { useState } from "react";
import { Button } from "../../components/ui";
import { WORKSPACE_INDEX } from "../../content/catalog";
import { committedTransactions, type CombatSession } from "../../domain/combat/contracts";
import { bodyTable } from "../../domain/rules/trauma";
import { resolveSheet } from "../../domain/rules";
import { CommandDialog, type CommandProps } from "./CommandDialog";

export function MedicalDialog(props: CommandProps & { session: CombatSession }) {
  const { encounter, send, session } = props;
  const { currentTurn: turn, rangedPending: pending } = encounter.combat;
  const setting = encounter.settings.diceMode;
  const [mode,setMode] = useState<"manual"|"automatic">(setting === "automatic" ? "automatic" : "manual");
  if (!turn) return null;
  const death = turn.stage === "start";
  const gate = pending?.type === "consequences" ? pending : undefined;
  if (!gate && !death) return null;
  const target = encounter.combatants.find(a => a.id === (gate?.targetId ?? turn.combatantId))!;
  const save = target.health.deathSave;
  const injury = gate?.rolled ? bodyTable[gate.rolled-2] : undefined;
  const rolling = !injury && (gate?.critical || gate?.extra);
  const at = { turnId: turn.id, actorId: attackActor(encounter) };
  const last = committedTransactions(session).at(-1)?.events.at(-1);
  const title = death ? "Death Save" : injury ? "Apply injury" : rolling ? "Roll injury" : "Confirm mortality";
  const body = resolveSheet(target,WORKSPACE_INDEX.armor).stats.BODY.effectiveValue;
  return <CommandDialog {...props} title={title + " · " + target.identity.name}
    actions={<Button type="submit" variant="primary">{title}</Button>}
    submit={data => {
      if (death) return send({ type: "death-save", ...at, mode, face: mode === "manual" ? Number(data.get("face")) : undefined });
      if (!gate) return;
      const side = data.get("side") as "left" | "right" | null;
      send({ type:"consequence", ...at, declarationId: gate.declarationId,
        step: injury ? { kind:"apply-injury", side: side ?? undefined } :
          rolling ? { kind:"injury-roll", mode, dice: mode === "manual" ? data.getAll("die").map(Number) : undefined } :
          { kind:"mortality" } });
    }}>
    <strong>{target.health.hitPoints.current} HP · BODY {body} · Base penalty {save.basePenalty} · Accumulated +{save.accumulatedPenalty}</strong>
    {death ? <p>Roll one d10 plus penalties below BODY. A natural 10 fails. Failure means death.</p> :
      <p>{gate?.critical ? "Double sixes" : gate?.extra ? "Damage while already mortal" :
        "Mortally Wounded · Death Save required at the start of this combatant’s turn."}
        {gate?.critical && gate.extra && " · A separate injury for damage while mortal follows."}</p>}
    {last?.type === "medical.resolved" && <p className="text-fnf-warning">{last.payload.message}</p>}
    {injury && <div className="sheet-card">
      <h3>{injury.name} · 5 direct HP damage</h3>
      <p>{injury.effect}{injury.base && " · +1 base Death Save penalty"}</p>
      {injury.limb && <label>Affected side<select name="side" defaultValue="" required>
        <option value="" disabled>Choose side</option><option value="left">Left</option><option value="right">Right</option>
      </select></label>}
      {injury.disables && <p>Any weapon held by that hand drops at this square, including a two-handed weapon.</p>}
    </div>}
    {(death || rolling) && <div className="sheet-line">
      {setting === "mixed" && <label>Dice<select value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
        <option value="manual">Manual</option><option value="automatic">Automatic</option>
      </select></label>}
      {mode === "manual" && (death ? <label>Death d10<input required name="face" type="number" min={1} max={10} /></label> :
        [1,2].map(n => <label key={n}>Injury d6 · {n}<input name="die" type="number" required min={1} max={6} /></label>))}
    </div>}
    <p>Core pp. 186–188 · Closing leaves this step pending.</p>
  </CommandDialog>;
}
