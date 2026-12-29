import { WORKSPACE_INDEX } from "../../content/catalog";
import { useState } from "react";
import { Button } from "../../components/ui";
import { CORE_SKILLS } from "../../content/core";
import type { ActionPlan, SkillUse } from "../../domain/combat/contracts";
import { dueHolds, waiting } from "../../domain/combat/holds";
import { activeTasks, finalStep, missedTasks } from "../../domain/combat/tasks";
import { holdLabel, planLabel, targets } from "./turn-presentation";
import type { Encounter } from "../../domain/models";
import { CommandDialog, type CommandProps } from "./CommandDialog";

type Props = CommandProps & { check: (use: SkillUse) => void };
function at(encounter: Encounter) {
  const { id, combatantId } = encounter.combat.currentTurn!;
  return { turnId: id, actorId: combatantId };
}

function Targets({ encounter }: { encounter: Encounter }) {
  const [type, setType] = useState("");
  const objects = encounter.battlefield.objectLayer.objects;
  return <div className="sheet-line">
    <label>Intended target<select name="target" required value={type} onChange={e => setType(e.target.value)}>
      <option value="" disabled>Choose target</option>
      <option value="self">Self / carried item</option>
      <option value="combatant">Combatant</option>
      <option value="object" disabled={!objects.length}>Map object</option>
      <option value="position">Grid square</option>
    </select></label>
    {type === "combatant" && <label>Combatant<select required name="actor" defaultValue="">
      <option value="" disabled>Choose combatant</option>
      {encounter.combatants.filter(c => c.participation === "deployed").map((c, i) =>
        <option key={c.id} value={c.id}>{i + 1} · {c.identity.name}</option>)}
    </select></label>}
    {type === "object" && <label>Object<select required name="object" defaultValue="">
      <option value="" disabled>Choose object</option>
      {objects.map(o => <option value={o.id} key={o.id}>
        {o.label ?? o.definitionId} · {o.anchor.x}, {o.anchor.y}
      </option>)}
    </select></label>}
    {type === "position" && <>
      <label>X<input type="number" name="x" min={0} max={encounter.battlefield.grid.dimensions.columns - 1} required /></label>
      <label>Y<input type="number" name="y" min={0} max={encounter.battlefield.grid.dimensions.rows - 1} required /></label>
    </>}
  </div>;
}

function target(data: FormData): ActionPlan["target"] {
  switch (data.get("target")) {
    case "combatant": return { type: "combatant", combatantId: String(data.get("actor")) };
    case "object": return { type: "object", objectId: String(data.get("object")) };
    case "position": return { type: "position", position: { x: Number(data.get("x")), y: Number(data.get("y")) } };
    case "self": return { type: "self" };
    default: throw new Error("Choose an intended target.");
  }
}

function Ruling({ name = "outcome" }: { name?: string }) {
  return <label>Owner ruling · record the result without changing the map or inventory
    <input name={name} required placeholder="Describe what happened" />
  </label>;
}

export function ActionsDialog(props: Props) {
  const { encounter, send, check } = props;
  const turn = encounter.combat.currentTurn!;
  const ref = at(encounter);
  const actor = encounter.combatants.find(c => c.id === ref.actorId)!;
  const prone = actor.posture === "prone";
  const [mode, setMode] = useState("object");
  const [kind, setKind] = useState("use-object");
  const [trigger, setTrigger] = useState("event");
  const [skill, setSkill] = useState("perception");
  const [taskId, setTaskId] = useState("");
  const tasks = activeTasks(encounter);
  const task = tasks.find(t => t.id === taskId);
  const later = encounter.combat.initiative.entries.map((e, i) => ({
    position: i + 1, name: encounter.combatants.find(c => c.id === e.combatantId)?.identity.name,
  })).slice(encounter.combat.initiative.entries.findIndex(e => e.combatantId === actor.id) + 1);
  const holding = mode === "hold";
  const long = mode === "long";
  const attack = holding && kind === "attack";
  const choices = attack ? targets(encounter,actor.id) : [];
  const getUp = holding && kind === "get-up";
  const skillAction = (holding || long) && kind === "use-skill";
  const finishSkill = task && finalStep(task) && task.action.kind === "use-skill";
  function submit(data: FormData) {
    if (task) {
      if (finishSkill) return check({ source: "task", taskId, turnId: ref.turnId });
      return send({ type: "continue-task", ...ref, taskId, outcome: data.get("outcome")?.toString() });
    }
    if (attack) return send({ type:"hold", ...ref, action:{kind:"attack",
      target: choices[Number(data.get("aim"))].target, reservedWeapons:data.getAll("reserve").map(String)},
      trigger:trigger === "event" ? {type:"event",description:String(data.get("event"))} :
        {type:"initiative-position",initiativePosition:Number(data.get("slot"))} });
    const fields = { notes: String(data.get("notes")), target: getUp ? { type: "self" as const } : target(data) };
    const object = { kind: "use-object" as const, ...fields };
    const action = skillAction ? { kind: "use-skill" as const, ...fields, skillId: skill,
      specialization: data.get("spec")?.toString().trim() } : object;
    if (holding) return send({ type: "hold", ...ref,
      action: getUp ? { kind: "get-up", target: { type: "self" } } : action,
      trigger: trigger === "event" ? { type: "event", description: String(data.get("event")) } :
        { type: "initiative-position", initiativePosition: Number(data.get("slot")) },
    });
    if (long) return send({ type: "begin-task", ...ref, seconds: Number(data.get("seconds")), action });
    send({ type: "object", ...ref, action: object, outcome: String(data.get("outcome")) });
  }
  return <CommandDialog {...props} title={"Action · " + actor.identity.name} submit={submit}
    actions={<Button variant="friendly" type="submit">{task ? finishSkill ? "Final Skill Check" : "Pay installment" :
      holding ? "Hold Action" : long ? "Begin task" : "Use an Object"}</Button>}>
    <p>Choose one Action. Movement may continue afterward. Core pp. 127–128, 168–169.</p>
    <div className="sheet-line">
      <Button onClick={() => check({ source: "quick", turnId: ref.turnId })}>Use a Skill</Button>
      <Button disabled={!prone} onClick={() => send({ type: "get-up", ...ref })}>Get Up</Button>
      <Button disabled={prone || !turn.movement.standard.started} onClick={() => send({ type: "run", ...ref })}>Run</Button>
      <p>{prone ? "Get Up to move." : "Run requires at least one committed standard square."}</p>
    </div>
    <div className="sheet-line">
      <label>Action plan<select value={task ? taskId : mode} onChange={e => {
        const next = e.target.value;
        if (tasks.some(t => t.id === next)) setTaskId(next);
        else { setTaskId(""); setMode(next); setKind("use-object"); }
      }}>
        {tasks.map(t => <option value={t.id} key={t.id}>
          Continue · {t.action.notes} · {t.investedSeconds}/{t.requiredSeconds}s
        </option>)}
        <option value="object">Quick object use</option>
        <option value="long">New multi-turn task</option>
        <option value="hold">Hold an Action</option>
      </select></label>
      {!task && (holding || long) && <label>Action type<select value={kind} onChange={e => setKind(e.target.value)}>
        <option value="use-object">Use an Object</option>
        <option value="use-skill">Use a Skill</option>
        {holding && <option value="attack">Attack</option>}
        {holding && prone && <option value="get-up">Get Up</option>}
      </select></label>}
    </div>
    {task ? <>
      <h3>{planLabel(encounter, task.action)}</h3>
      <p>{task.investedSeconds} of {task.requiredSeconds} seconds paid · {finalStep(task) ? "Final Action" : "Pay 3 more seconds"}</p>
      {finalStep(task) && !finishSkill && <Ruling />}
    </> : <div className="sheet-card space-y-3" key={mode + kind}>
      {attack && <>
        <label>Intended target<select required name="aim" defaultValue="">
          <option value="" disabled>Choose combatant or cover section</option>
          {choices.map((row,i) => <option key={i} value={i}>{row.label}</option>)}
        </select></label>
        <p>Reserve one Attack Action. Choose ready weapons. Declare defense and LUCK at each attack.</p>
        {actor.inventory.weapons.filter(w => actor.loadout.hands.some(h => h.equipmentInstanceId === w.id)).map(w =>
          <label className="sheet-check" key={w.id}><input type="checkbox" name="reserve" value={w.id} />
            {w.customName || WORKSPACE_INDEX.weapons.get(w.definitionId)?.name} · {w.quality} · {actor.loadout.hands
              .filter(h => h.equipmentInstanceId === w.id).map(h => h.hand).join(" + ")}</label>)}
      </>}
      {!getUp && !attack && <>
        <label>Task<input name="notes" required placeholder={skillAction ? "Describe the skill task" : "Describe the object and its use"} /></label>
        {skillAction && <div className="sheet-line">
          <label>Skill<select value={skill} onChange={e => setSkill(e.target.value)}>
            {CORE_SKILLS.map(s => <option key={s.id} value={s.id}>{s.name} · {s.stat}</option>)}
          </select></label>
          {CORE_SKILLS.find(s => s.id === skill)?.requiresSpecialization &&
            <label>Specialization<input name="spec" key={skill} required /></label>}
        </div>}
        <Targets encounter={encounter} />
        <p>{skillAction ? "Choose a combatant target for an opposed roll. Declare dice and LUCK at resolution." :
          "Use only for tasks requiring no Skill Check. You adjudicate reach, eligibility and effects."}</p>
      </>}
      {holding ? <>
        <div className="sheet-line">
          <label>Trigger<select value={trigger} onChange={e => setTrigger(e.target.value)}>
            <option value="event">Specified event</option>
            <option value="slot" disabled={!later.length}>Later queue position</option>
          </select></label>
          {trigger === "event" ? <label>Event<input name="event" required /></label> :
            <label>Queue position<select name="slot" defaultValue="" required>
              <option value="" disabled>Choose position</option>
              {later.map(s => <option value={s.position} key={s.position}>#{s.position} · {s.name}</option>)}
            </select></label>}
        </div>
        <p>Locks the Action, target and trigger for this round. Mark events manually. Resolve or forgo when triggered.</p>
      </> : long ? <>
        <label>Total seconds<input type="number" name="seconds" min={4} required defaultValue={6} /></label>
        <p>Pay one Action for each 3 seconds, including the final partial installment. Roll only at completion.</p>
      </> : <Ruling />}
    </div>}
  </CommandDialog>;
}

export function EndDialog(props: CommandProps) {
  const { encounter, send } = props;
  const ref = at(encounter);
  const missed = missedTasks(encounter);
  const lastTurn = encounter.combat.initiative.entries.at(-1)?.combatantId === ref.actorId;
  const expiring = lastTurn ? waiting(encounter) : [];
  const name = encounter.combatants.find(c => c.id === ref.actorId)?.identity.name;
  return <CommandDialog {...props} title="End turn" submit={data => send({
    type: "end-turn", ...ref, rulings: missed.map(t => ({
      taskId: t.id, decision: data.get(t.id) as "retain" | "cancel",
    })),
  })} actions={<Button variant="primary" type="submit">Confirm end turn</Button>}>
    <p>End {name}’s turn and forfeit unused movement and Action? This advances the queue.</p>
    {encounter.combat.currentTurn?.action.status === "attacking" && <p>Ending the turn forfeits the second ROF 2 attack.</p>}
    {!!expiring.length && <div className="sheet-card">
      <h3>Waiting holds expire at round end</h3>
      {expiring.map(hold => <p key={hold.id}>{holdLabel(encounter, hold)}</p>)}
      <p>If an event occurred, close this dialog and mark it before ending the turn.</p>
    </div>}
    {missed.map(t => <label key={t.id}>Missed installment · {planLabel(encounter, t.action)} · {t.investedSeconds}/{t.requiredSeconds} s
      <select name={t.id} required defaultValue="">
        <option value="" disabled>Choose your ruling</option>
        <option value="retain">Retain progress</option><option value="cancel">Cancel task</option>
      </select>
    </label>)}
  </CommandDialog>;
}

export function HoldsDialog(props: Props & { attack: () => void }) {
  const { encounter, send, check } = props;
  const ref = at(encounter);
  const pending = encounter.combat.pendingHeldAction;
  const due = dueHolds(encounter);
  const held = encounter.combat.heldActions.find(h => h.id === pending?.heldActionId);
  if (held) {
    const heldId = held.id;
    const budget = pending?.attack?.action;
    if (budget) return <CommandDialog {...props} title="Held Attack" actions={<>
      {budget.status === "spent" ?
        <Button variant="friendly" onClick={() => send({ type:"execute-held", ...ref, heldId })}>Resume turn</Button> : <>
          <Button onClick={() => send({ type:"forgo", ...ref, heldId })}>Forgo remaining attacks</Button>
          <Button variant="friendly" onClick={props.attack}>Declare held attack</Button>
        </>}
    </>}>
      <strong>{holdLabel(encounter,held)}</strong>
      <p>{budget.status === "spent" ? "Attack complete" : budget.status === "attacking" ?
        "One ROF 2 attack left" : "One reserved Attack Action"} · No movement during interruption.</p>
    </CommandDialog>;
    return <CommandDialog {...props} title="Held Action triggered" submit={data => {
      if (held.intendedAction.kind === "use-skill") check({ source: "held", turnId: ref.turnId, heldId });
      else send({ type: "execute-held", ...ref, heldId, outcome: data.get("outcome")?.toString() });
    }} actions={<>
      <Button onClick={() => send({ type: "forgo", ...ref, heldId })}>Forgo Action</Button>
      <Button type="submit" variant="friendly">Execute held Action</Button>
    </>}>
      <strong>{holdLabel(encounter, held)}</strong>
      <p>Resolve or forgo now. The interrupted turn retains its movement and Action.</p>
      {held.intendedAction.kind === "use-object" && <Ruling />}
    </CommandDialog>;
  }
  return <CommandDialog {...props} title="Held Actions">
    <p>{due.length ? "Multiple Actions are due. Choose which to resolve first." :
      "Mark a specified event when it happens. Queue positions prompt automatically."}</p>
    {(due.length ? due : waiting(encounter)).map(h => <div className="sheet-card sheet-line" key={h.id}>
      <strong className="flex-1">{holdLabel(encounter, h)}</strong>
      {(due.length || h.trigger.type === "event") ? <Button variant="primary"
        onClick={() => send({ type: "trigger", ...ref, heldId: h.id })}>
        {due.length ? "Resolve next" : "Mark event"}
      </Button> : null}
    </div>)}
  </CommandDialog>;
}
