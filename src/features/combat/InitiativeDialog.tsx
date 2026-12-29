import { useState } from "react";
import { Button } from "../../components/ui";
import { WORKSPACE_INDEX } from "../../content/catalog";
import { eligibility, initiativeBase, initiativeOrder, soloPoints } from "../../domain/combat/initiative";
import type { Encounter, InitiativeEntry, InitiativeRollRecord } from "../../domain/models";
import { CommandDialog, type CommandProps } from "./CommandDialog";

export function PrepareDialog(props: CommandProps) {
  const { encounter, send } = props;
  const deployed = encounter.combatants.filter(c => c.participation === "deployed");
  const solos = deployed.filter(c => soloPoints(c).rank > 0);
  const ready = deployed.length > 0 && !deployed.some(eligibility);
  return <CommandDialog {...props} title="Prepare initiative"
    actions={<Button type="submit" variant="friendly" disabled={!ready}>Lock setup</Button>}
    submit={data => send({
      type: "prepare",
      ruleMode: data.get("rules") as Encounter["settings"]["ruleMode"],
      diceMode: data.get("dice") as Encounter["settings"]["diceMode"],
      reactions: solos.map(actor => ({ actorId: actor.id, points: Number(data.get("solo-" + actor.id)) })),
    })}>
    <div className="sheet-line">
      <label>Enforcement<select name="rules" defaultValue={encounter.settings.ruleMode}>
        <option value="strict">Strict</option><option value="assisted">Assisted</option><option value="sandbox">Sandbox</option>
      </select></label>
      <label>Dice<select name="dice" defaultValue={encounter.settings.diceMode}>
        <option value="mixed">Mixed · choose per roll</option><option value="manual">Manual</option>
        <option value="automatic">Automatic</option>
      </select></label>
    </div>
    <p>All deployed combatants are under your control. Locking setup closes the editor for this encounter. Check the header for local save status. Reload restores the last successful save.</p>
    <h3>Participants · {deployed.length} deployed</h3>
    {!ready && <strong className="text-fnf-warning">Return to Edit mode to deploy participants or resolve app restrictions.</strong>}
    {encounter.combatants.map(actor => {
      const reason = eligibility(actor);
      if (reason) return <p key={actor.id}>{actor.identity.name} · {reason}</p>;
      const solo = soloPoints(actor);
      return <div className="sheet-card sheet-line" key={actor.id}>
        <strong className="flex-1 self-center">{actor.identity.name}</strong>
        {solo.rank > 0 && <label>Initiative Reaction · {solo.available} available of rank {solo.rank}
          <input name={"solo-" + actor.id} type="number" min={0} max={solo.available} required defaultValue={solo.reaction} />
        </label>}
      </div>;
    })}
    <p>Solo Initiative Reaction adds +1 per allocated point before rolling. Other allocations stay in place. Core p. 146.</p>
  </CommandDialog>;
}

function rollText(r: InitiativeRollRecord) {
  return r.mode + " · REF " + r.reflex + " + d10 " + r.dieResult +
    r.modifiers.map(m => " · " + m.source + " " + m.value).join("") + " = " + r.total;
}

function RollRow({ entry, encounter, send, pending }: Pick<CommandProps, "encounter" | "send"> &
  { entry: InitiativeEntry; pending: boolean }) {
  const actor = encounter.combatants.find(c => c.id === entry.combatantId)!;
  const [face, setFace] = useState("");
  const valid = Number.isInteger(Number(face)) && Number(face) >= 1 && Number(face) <= 10;
  const { reflex, modifiers } = initiativeBase(actor, WORKSPACE_INDEX);
  const { diceMode } = encounter.settings;
  const name = actor.identity.name;
  const command = { type: "initiative" as const, actorId: actor.id };
  return <div className="sheet-line sheet-card">
    <div className="flex-1 self-center">
      <strong>{name} · {entry.initialRoll ? entry.initiativeValue : "Pending"}</strong>
      <p>{entry.initialRoll ? rollText(entry.initialRoll) :
        "Effective REF " + reflex + modifiers.map(m => " · " + m.source + " " + m.value).join("")}</p>
      {entry.tieBreakRolls.map((r, i) => <p key={i}>Tie {i + 1} · {rollText(r)}</p>)}
    </div>
    {pending && <>
      {diceMode !== "automatic" && <>
        <label className="max-w-32">Manual d10
          <input type="number" min={1} max={10} value={face} aria-label={name + " d10"}
            onChange={e => setFace(e.target.value)} />
        </label>
        <Button disabled={!valid} onClick={() => send({ ...command, mode: "manual", face: Number(face) })}>Record d10</Button>
      </>}
      {diceMode !== "manual" && <Button variant="primary" disabled={!!face} onClick={() => send({ ...command, mode: "automatic" })}>Roll d10</Button>}
    </>}
  </div>;
}

export function InitiativeDialog(props: CommandProps) {
  const { encounter, send } = props;
  const { entries, status } = encounter.combat.initiative;
  const { pending } = initiativeOrder(entries);
  const rolling = encounter.status === "initiative";
  return <CommandDialog {...props} title="Initiative queue"
    actions={rolling && status === "ready" && <Button variant="friendly" onClick={() => send({ type: "start" })}>Start round 1</Button>}>
    <p>Core pp. 126–127, 168 · Effective REF + one d10 and initiative modifiers. No LUCK or critical dice.</p>
    <h3>{status === "ready" ? "Final order" : status === "rolling" ? "Initial rolls" : "Reroll tied group"}</h3>
    {status === "resolving-ties" && <p>Only the tied group rerolls. Original scores stay in place.</p>}
    {entries.map(entry => <RollRow key={entry.combatantId + "-" + entry.tieBreakRolls.length + "-" + !!entry.initialRoll}
      entry={entry} encounter={encounter} send={send} pending={rolling && pending.includes(entry)} />)}
  </CommandDialog>;
}
