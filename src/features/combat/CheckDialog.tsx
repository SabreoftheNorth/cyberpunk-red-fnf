import { stabilizationDV, stabilizationTask } from "../../domain/combat/medical";
import { conscious } from "../../domain/rules/trauma";
import { faces } from "./dice-input";
import { useState } from "react";
import { Button } from "../../components/ui";
import { CORE_SKILLS } from "../../content/core";
import { WORKSPACE_INDEX } from "../../content/catalog";
import { availableBonuses, isRetry } from "../../domain/combat/declarations";
import type { CheckReport, CheckSide, LockedCheck, LockedSide, SkillUse } from "../../domain/combat/contracts";
import type { CheckResolutionRecord, CombatActionIntent, CombatantInstance, Encounter } from "../../domain/models";
import { CORE_SITUATIONAL_MODIFIERS, getAvailableLuck, listDifficultyDefinitions } from "../../domain/rules";
import { CommandDialog, type CommandProps } from "./CommandDialog";

type Role = "actor" | "defender";
const situations = Object.values(CORE_SITUATIONAL_MODIFIERS);

function readSide(data: FormData, role: Role): CheckSide {
  const field = (name: string) => String(data.get(role + name) ?? "");
  const modifiers = situations.filter(s => field(s.name)).map(s => ({ source: s.name, value: s.value }));
  return {
    hand: (field("hand") || undefined) as CheckSide["hand"],
    actorId: field("id"), skillId: field("skill"), specialization: field("spec").trim() || undefined,
    mode: field("mode") as CheckSide["mode"], luck: Number(field("luck")), isAction: !!field("action"),
    modifiers: [...modifiers, ...(field("modifier") ? [{ source: field("source"), value: Number(field("modifier")) }] : [])],
    complementaryId: field("bonus") || undefined,
    extraTime: field("extra") ? { normalSeconds: Number(field("normal")), actualSeconds: Number(field("actual")) } : undefined,
  };
}

function SideFields({ role, actor, encounter, reports, intent, action, care }: {
  care?: boolean; intent?: CombatActionIntent; action: boolean;
  role: Role; actor: CombatantInstance; encounter: Encounter; reports: CheckReport[];
}) {
  const [skill, setSkill] = useState(intent?.skillId ?? (care ? "first-aid" : "perception"));
  const [extra, setExtra] = useState(false);
  const [custom, setCustom] = useState(false);
  const definition = WORKSPACE_INDEX.skills!.get(skill)!;
  const luck = getAvailableLuck(actor.luck);
  const dice = encounter.settings.diceMode;
  const bonuses = availableBonuses(reports);
  return <>
    <div className="sheet-line">
      <label>Skill<select disabled={!!intent} name={role + "skill"} value={skill} onChange={e => setSkill(e.target.value)}>
        {CORE_SKILLS.filter(s => !care || ["first-aid","paramedic"].includes(s.id)).map(s => <option key={s.id} value={s.id}>{s.name} · {s.stat}</option>)}
      </select></label>
      {definition.requiresSpecialization && <label>Specialization
        <input defaultValue={intent?.specialization} readOnly={!!intent} name={role + "spec"} key={skill} list={role + "specs"} required />
        <datalist id={role + "specs"}>{actor.skills.filter(s => s.skillId === skill).map(s =>
          <option value={s.specialization} key={s.specialization} />)}</datalist>
      </label>}
    </div>
    <div className="sheet-line">
      <label>LUCK · {luck} available<input type="number" min={0} max={luck} required defaultValue={0}
        name={role + "luck"} disabled={!luck} /></label>
      <label>Dice<select name={role + "mode"}>
        {dice !== "manual" && <option value="automatic">Automatic</option>}
        {dice !== "automatic" && <option value="manual">Manual</option>}
      </select></label>
    </div>
    <label className="sheet-check"><input disabled={action} name={role + "action"} type="checkbox" defaultChecked={role === "actor"} />
      Apply Action modifiers, including wound penalties</label>
    {actor.injuries.some(i => i.side) && <label>Hand involved<select name={role + "hand"}>
      <option value="">None</option><option value="left">Left</option><option value="right">Right</option>
      <option value="both">Both</option></select></label>}
    <details>
      <summary className="cursor-pointer text-fnf-friendly">Situational modifiers · Core p. 130</summary>
      {situations.map(s => <label className="sheet-check" key={s.name}>
        <input name={role + s.name} type="checkbox" />{s.name} {s.value}
      </label>)}
    </details>
    <label className="sheet-check"><input type="checkbox" checked={custom} onChange={e => setCustom(e.target.checked)} />
      Add a named modifier</label>
    {custom && <div className="sheet-line">
      <label>Source<input name={role + "source"} required /></label>
      <label>Adjustment<input type="number" name={role + "modifier"} required /></label>
    </div>}
    {!!bonuses.length && <label>Approve related success · +1 once
      <select name={role + "bonus"}>
        <option value="">No complementary check</option>
        {bonuses.map(b => <option value={b.id} key={b.id}>
          {encounter.combatants.find(c => c.id === b.actorId)?.identity.name} · {b.base.skillId} · {b.task}
        </option>)}
      </select>
    </label>}
    <label className="sheet-check"><input name={role + "extra"} type="checkbox" checked={extra}
      onChange={e => setExtra(e.target.checked)} />Approve extra time · 4× or more for +1</label>
    {extra && <div className="sheet-line">
      <label>Normal seconds<input type="number" name={role + "normal"} min={0} step="any" required /></label>
      <label>Actual seconds<input type="number" name={role + "actual"} min={0} step="any" required /></label>
    </div>}
  </>;
}

export function CheckDialog(props: CommandProps & { reports: CheckReport[]; selectedId?: string; useSkill?: SkillUse }) {
  const use = props.useSkill;
  const combat = props.encounter.combat;
  const fixed = use?.source === "held" ? combat.pendingHeldAction?.action :
    use?.source === "task" ? combat.ongoingTasks.find(t => t.id === use.taskId)?.action : undefined;
  const fixedDefender = fixed?.target.type === "combatant" ? fixed.target.combatantId : undefined;
  const { encounter, send, reports, selectedId } = props;
  const participants = encounter.combatants.filter(c => c.participation === "deployed");
  const [actorId, setActor] = useState(fixed?.actorId ?? (use ? combat.currentTurn!.combatantId :
    participants.find(c => c.id === selectedId)?.id ?? combat.currentTurn!.combatantId));
  const [defenderId, setDefender] = useState(fixedDefender ?? "");
  const care = use?.source === "stabilize";
  const [patientId,setPatient] = useState("");
  const patient = participants.find(a => a.id === patientId);
  const [freeTask, setTask] = useState(fixed?.notes ?? "");
  const task = patient ? stabilizationTask(patient) : freeTask;
  const [opposed, setOpposed] = useState(false);
  const [override, setOverride] = useState(false);
  const mode = encounter.settings.ruleMode;
  const retry = isRetry(reports, actorId, task);
  function fields(role: Role, actorIdForRole: string) {
    const actor = participants.find(c => c.id === actorIdForRole);
    return <fieldset className="sheet-card min-w-0 space-y-3" key={role}>
      <label>{role === "actor" ? "Acting combatant" : "Defender"}
        <select disabled={role === "actor" ? !!use : !!fixedDefender} required name={role + "id"} value={actorIdForRole} onChange={e => {
          if (role === "actor") { setActor(e.target.value); setDefender(""); setOverride(false); }
          else setDefender(e.target.value);
        }}>
          <option value="" disabled>Choose combatant</option>
          {participants.map((c, i) => <option value={c.id} key={c.id} disabled={!conscious(c) || (role === "defender" && c.id === actorId)}>
            {i + 1} · {c.identity.name}
          </option>)}
        </select>
      </label>
      {actor && <SideFields care={care} intent={role === "actor" ? fixed : undefined} action={!!use && role === "actor"} key={actor.id} role={role} actor={actor} encounter={encounter} reports={reports} />}
    </fieldset>;
  }
  return <CommandDialog {...props} title={care ? "Stabilize · Core pp. 222–223" : use ? "Use a Skill · " + use.source : "Standalone Skill Check"}
    actions={<Button type="submit" variant="friendly">Lock declarations</Button>}
    submit={data => send({ type: "declare", check: {
      task, useSkill: use?.source === "stabilize" ? { ...use,targetId:patientId } : use, actor: {
        ...readSide(data, "actor"), actorId,
        ...(use ? { isAction: true } : {}),
        ...(fixed ? { skillId: fixed.skillId!, specialization: fixed.specialization } : {}),
      },
      opposition: opposed ? { kind: "opposed", defender: { ...readSide(data, "defender"), actorId: defenderId } } :
        { kind: "difficulty", dv: patient ? stabilizationDV(patient)! : Number(data.get("dv")) },
      improvedOdds: data.get("odds")?.toString().trim() || undefined,
      overrideReason: data.get("reason")?.toString().trim() || undefined,
    } })}>
    {use ? <p>{use.source === "held" ? "Resolves the reserved Action and resumes the interrupted turn." :
      "Resolution spends the active combatant’s Action, even on failure."} Declare LUCK before rolling. Extra time must fit the paid duration.</p> :
    <p>Adjudication only · Spends declared LUCK on resolution. Leaves the turn and clock unchanged. Reuse the same task name for retries.</p>}
    {care ? <>
      <label>Patient<select value={patientId} required onChange={e => { setPatient(e.target.value); setOverride(false); }}>
        <option value="" disabled>Choose self or adjacent patient</option>
        {participants.filter(c => stabilizationDV(c) && !c.health.stabilization.stabilized).map(c =>
          <option key={c.id} value={c.id}>{c.identity.name} · {c.health.hitPoints.current} HP · DV {stabilizationDV(c)}</option>)}
      </select></label>
      <p>Requires clear access. Mortal success restores 1 HP and causes 60 seconds of unconsciousness. Other wounds receive no immediate HP.</p>
    </> : <div className="sheet-line">
      <label className="grow-[2]!">Task<input required readOnly={!!fixed} value={task} list="previous-tasks"
        onChange={e => { setTask(e.target.value); setOverride(false); }} /></label>
      <datalist id="previous-tasks">{reports.filter(r => r.actor.actorId === actorId).map(r =>
        <option key={r.actor.id} value={r.check.declaration.task} />)}</datalist>
      <label>Opposition<select value={opposed ? "opposed" : "difficulty"} onChange={e => setOpposed(e.target.value === "opposed")}>
        <option value="difficulty">Fixed DV</option><option value="opposed" disabled={participants.length < 2 || (!!fixed && (!fixedDefender || fixedDefender === actorId))}>Opposed</option>
      </select></label>
      {!opposed && <label>DV · must beat<input name="dv" type="number" defaultValue={13} list="difficulties" required />
        <datalist id="difficulties">{listDifficultyDefinitions().map(d => <option key={d.dv} value={d.dv}>{d.name}</option>)}</datalist>
      </label>}
    </div>}
    {retry && <div className="sheet-card space-y-2">
      <h3>Failed attempt · Core p. 130</h3>
      {mode !== "strict" && <label className="sheet-check"><input type="checkbox" checked={override}
        onChange={e => setOverride(e.target.checked)} />Retry without improvement · log {mode} exception</label>}
      {!override ? <label>How have the odds improved?<input key="odds" required name="odds" pattern=".*\S.*" /></label>
        : mode === "assisted" && <label>Override reason<input key="reason" required name="reason" pattern=".*\S.*" /></label>}
    </div>}
    <div className={opposed ? "grid grid-cols-2 gap-3" : ""}>
      {fields("actor", actorId)}{opposed && fields("defender", defenderId)}
    </div>
  </CommandDialog>;
}

export function ManualDice({ role }: { role: Role }) {
  const [face, setFace] = useState("");
  return <div className="sheet-line mt-3">
    <label>Manual d10<input name={role} type="number" min={1} max={10} required value={face}
      onChange={e => setFace(e.target.value)} /></label>
    {[1, 10].includes(Number(face)) && <label>Extra d10 · {Number(face) === 1 ? "subtract" : "add"}
      <input name={role + "extra"} type="number" min={1} max={10} required /></label>}
  </div>;
}

function Breakdown({ side, role, result, reports }: {
  side: LockedSide; role: Role; result?: CheckResolutionRecord; reports: CheckReport[];
}) {
  const { skillBase: base, modifiers, input } = side;
  const stat = base.statResult;
  const related = input.complementaryId && reports.find(r =>
    r.actor.id === input.complementaryId || r.defender?.id === input.complementaryId);
  return <div className="sheet-card space-y-1">
    <h3>{role} · {side.name}</h3>
    <strong>{WORKSPACE_INDEX.skills!.get(base.skillId)?.name} {base.specialization} · Base {base.finalBase}</strong>
    <p>{base.stat} {stat.baseValue}{stat.modifiers.map(m => " · " + m.source + " " + m.value).join("")}
      {" → "}{stat.effectiveValue} effective</p>
    <p>{base.recordedBase !== null ? "Recorded " + base.recordedBase + " · included STAT " + base.referenceStatValue +
      " · change " + base.statAdjustment : "Skill level " + (base.mode === "untrained" ? "0 (untrained)" : base.skillLevel)}
      {base.appliedModifiers.map(m => " · " + m.source + " " + m.value).join("")}</p>
    {!!base.excludedModifierIds.length && <p>Already included · {base.excludedModifierIds.join(", ")}</p>}
    <p>{input.isAction ? "Action modifiers enabled" : "Outside an Action"} · Modifiers {modifiers.total}
      {modifiers.appliedModifiers.map(m => " · " + m.source + " " + m.value).join("")}
      {related && " · Complementary +1 from " + related.check.declaration.task}
      {input.extraTime && " · Extra time +1 (" + input.extraTime.normalSeconds + " → " + input.extraTime.actualSeconds + " s)"}</p>
    <p>LUCK +{side.pointsToSpend} · {getAvailableLuck(side.luck)} available before roll · {input.mode}</p>
    {result ? <div className="font-data text-sm">
      {base.finalBase} + ({modifiers.total}) + {side.pointsToSpend} + d10 {result.roll.dice[0].value}
      {result.roll.dice[1] && (result.roll.dice[1].contribution < 0 ? " − " : " + ") + result.roll.dice[1].value}
      {" = "}{result.finalTotal} · {result.outcome} · margin {result.margin}
      {result.criticalState !== "none" && <p>{result.criticalState} · one additional die</p>}
    </div> : input.mode === "manual" && <ManualDice role={role} />}
  </div>;
}

export function RollDialog(props: CommandProps & { pending?: LockedCheck; reports: CheckReport[] }) {
  const { pending, send, reports } = props;
  const [index, setIndex] = useState(reports.length - 1);
  const report = pending ? undefined : reports[index];
  const check = pending ?? report!.check;
  const { task, opposition, improvedOdds } = check.declaration;
  return <CommandDialog {...props} title={pending ? "Locked check" : "Check results"}
    actions={pending && <>
      <Button onClick={() => send({ type: "cancel-check", checkId: check.id })}>Cancel before rolling</Button>
      <Button variant="friendly" type="submit">Resolve check</Button>
    </>}
    submit={pending ? data => send({ type: "resolve", checkId: check.id, actor: faces(data, "actor"),
      defender: faces(data, "defender") }) : undefined}>
    {!pending && <label>Recorded checks<select value={index} onChange={e => setIndex(Number(e.target.value))}>
      {reports.map((r, i) => <option value={i} key={r.actor.id}>{i + 1} · {r.check.declaration.task}</option>)}
    </select></label>}
    <p>{check.declaration.useSkill ? "Use a Skill · " + check.declaration.useSkill.source : "Standalone · no Action cost"}</p>
    <strong>{task} · {opposition.kind === "difficulty" ? "Beat DV " + opposition.dv : "Opposed · ties favor defender"}</strong>
    {improvedOdds && <p>Improved odds · {improvedOdds}</p>}
    {!!check.authorization.violations.length && <p>Retry exception · {check.authorization.override?.reason ?? "Sandbox policy"}</p>}
    <Breakdown reports={reports} role="actor" side={check.actor} result={report?.actor} />
    {check.defender && <Breakdown reports={reports} role="defender" side={check.defender} result={report?.defender} />}
    <p>Core pp. 128–130, 186, 412 · {pending ? "Declarations are locked. Closing keeps the check pending in memory. Reload discards it." : "LUCK has been applied."}</p>
  </CommandDialog>;
}
