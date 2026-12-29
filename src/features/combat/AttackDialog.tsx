import { useState } from "react";
import { Button } from "../../components/ui";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../content/catalog";
import { committedTransactions, type AttackChoice, type CombatSession } from "../../domain/combat/contracts";
import { assessTarget, readyWeapon } from "../../domain/combat/targeting";
import type { CombatantInstance, Encounter, GridPosition } from "../../domain/models";
import { getAvailableLuck } from "../../domain/rules";
import { faces } from "./dice-input";
import { ManualDice } from "./CheckDialog";
import { CommandDialog, type CommandProps } from "./CommandDialog";

type Assessment = ReturnType<typeof assessTarget>;
type Target = AttackChoice["target"];
const coordinate = (p: GridPosition) => p.x + ", " + p.y;

function targets(encounter: Encounter, actorId: string) {
  const rows: { label: string; target: Target }[] = [];
  for (const a of encounter.combatants) {
    if (a.id === actorId || a.participation !== "deployed" || !a.position || a.health.lifeState === "dead") continue;
    rows.push({ label: a.identity.name + " · " + coordinate(a.position),
      target: { type: "combatant", combatantId: a.id } });
  }
  for (const obj of encounter.battlefield.objectLayer.objects) {
    const def = WORKSPACE_INDEX.battlefieldObjects.get(obj.definitionId);
    if (!def?.destructible) continue;
    obj.sections.forEach((s, i) => {
      if (!s.cover || !s.cover.hitPoints.current) return;
      const p = s.placement;
      const position = p.type === "cell" ? coordinate(p.position) :
        coordinate(p.edge.from) + " ↔ " + coordinate(p.edge.to);
      rows.push({ label: "Cover · " + (obj.label || def.name) + " #" + (i + 1) +
        " · " + position + " · " + s.cover.hitPoints.current + " HP",
      target: { type: "object", objectId: obj.id, sectionId: s.id } });
    });
  }
  return rows;
}

function Summary({ aim }: { aim: Assessment }) {
  return <div className="sheet-card flex flex-col gap-2" aria-live="polite">
    <h3>{aim.weapon} → {aim.targetName}</h3>
    <p>{aim.quality} · {aim.grip.join(" + ")} · {aim.skill} Base {aim.base} · ROF {aim.rof}
      {aim.ammunitionCost > 0 && " · Single shot"}</p>
    <strong>{coordinate(aim.origin)} → {coordinate(aim.destination)} · {aim.distance} m/yd · {" "}
      {aim.melee ? "Melee reach 2 m/yd" : "Range DV " + (aim.dv ?? "N/A")}</strong>
    <p>Sight · {aim.sightBlocker ?? "Clear"}　 Attack line · {aim.attackBlocker ?? "Clear"}</p>
    {aim.reflex !== undefined && <p>Defender REF {aim.reflex} · {aim.melee ? "Opposed Evasion" :
      aim.canEvade ? "Owner chooses range DV or Evasion" : "Ranged Evasion requires REF 8+"}</p>}
    {aim.issues.map(issue => <strong key={issue} className="text-fnf-warning">{issue}</strong>)}
  </div>;
}

function Luck({ actor, role }: { actor: CombatantInstance; role: string }) {
  const pool = getAvailableLuck(actor.luck);
  return <label>{role} LUCK · {pool} available
    <input name={role} type="number" min={0} max={pool} required defaultValue={0} />
  </label>;
}

type Mode = Encounter["settings"]["diceMode"];

function RollFields({ label, mode, role }: { label: string; mode: Mode; role: "actor" | "defender" | number }) {
  const [manual, setManual] = useState(mode !== "automatic");
  return <div className="sheet-card">
    <h3>{label}</h3>
    {mode === "mixed" ? <label>{label} dice<select value={manual ? "manual" : "automatic"}
      onChange={e => setManual(e.target.value === "manual")}>
      <option value="manual">Manual</option><option value="automatic">Automatic</option>
    </select></label> : <p>{mode} dice</p>}
    {manual && (typeof role === "number" ? <div className="sheet-line mt-3">
      {Array.from({ length: role }, (_, i) => <label key={i}>d6 · {i + 1}
        <input name="d6" type="number" min={1} max={6} required />
      </label>)}
    </div> : <ManualDice role={role} />)}
  </div>;
}

function checkDice(data: FormData, role: "actor" | "defender") {
  const dice = faces(data, role);
  return dice ? { mode: "manual" as const, ...dice } : { mode: "automatic" as const };
}

export function DamageDialog(props: CommandProps & { session: CombatSession }) {
  const { encounter, send } = props;
  const { currentTurn: turn, rangedPending: pending } = encounter.combat;
  if (!turn || pending?.type !== "damage") return null;
  const target = encounter.combatants.find(c => c.id === pending.targetId);
  const object = encounter.battlefield.objectLayer.objects.find(o => o.id === pending.targetId);
  const section = object?.sections.find(s => s.id === pending.sectionId);
  const label = object && section ? (object.label || WORKSPACE_INDEX.battlefieldObjects.get(object.definitionId)?.name) +
    " #" + (object.sections.indexOf(section) + 1) + " · " + section.cover?.hitPoints.current + " HP" : target?.identity.name;
  const last = committedTransactions(props.session).at(-1)?.events.at(-1);
  const shot = last?.type === "melee.strike" || last?.type === "ranged.shot" ? last.payload : null;
  return <CommandDialog {...props} title={"Hit · " + label}
    actions={<Button type="submit" variant="primary">Apply damage</Button>}
    submit={data => {
      const values = data.getAll("d6").map(Number);
      send({ type: "damage", actorId: turn.combatantId, turnId: turn.id, declarationId: pending.declarationId,
        dice: values.length ? { mode: "manual", values } : { mode: "automatic" } });
    }}>
    {shot && <strong>{shot.name} · {shot.attack.total} vs {shot.evasion ? "Evasion" : "DV"} {shot.dv}
      {!shot.melee && " · " + (shot.loadedBefore - 1) + " loaded"}{shot.malfunction && " · Malfunction"}</strong>}
    <p>Attack committed. Resolve {pending.count}d6 {section ? "cover" : "body"} damage before continuing. Closing keeps damage pending.</p>
    <RollFields label="Damage" mode={encounter.settings.diceMode} role={pending.count} />
    {section ? <p>Core p. 182 · Only this section takes damage. Excess damage is lost.</p> : <>
    {pending.melee && <p>Core pp. 175–176 · Use half body SP rounded up. Penetration ablates actual SP.</p>}
    <p>Core pp. 184–187 · Two or more sixes or HP below 1 will suspend this encounter for pending injury or mortality rules.</p></>}
  </CommandDialog>;
}

export function AttackDialog(props: CommandProps & { pending?: CombatSession["pendingAttack"] }) {
  const { encounter, send, pending } = props;
  const turn = encounter.combat.currentTurn!;
  const actor = encounter.combatants.find(c => c.id === turn.combatantId)!;
  const at = { actorId: actor.id, turnId: turn.id };
  const weapons = actor.inventory.weapons.filter(w => !w.droppedAt);
  const [weaponId, setWeapon] = useState(actor.loadout.activeWeaponId ?? "");
  const [targetKey, setTarget] = useState("");
  const [defense, setDefense] = useState("");
  if (pending) {
    const { choice, declarationId } = pending.record;
    const { melee } = pending.assessment;
    const cover = choice.target.type === "object";
    const opposed = choice.defense.type === "evasion";
    const mode = encounter.settings.diceMode;
    return <CommandDialog {...props} title={"Locked declaration · " + actor.identity.name}
      submit={data => {
        const roll = { ...at, declarationId, attack: checkDice(data, "actor") };
        if (melee) send({ type: "strike", ...roll, evasion: checkDice(data, "defender") });
        else if (cover) send({ type: "fire-cover", ...roll });
        else send({ type: "fire", ...roll, evasion: opposed ? checkDice(data, "defender") : undefined });
      }}
      actions={<><Button onClick={() => send({ type: "cancel-attack", ...at, declarationId })}>
        Cancel declaration
      </Button>
        <Button type="submit" variant="primary">{melee ? "Strike" : cover ? "Fire at cover" : "Fire single shot"}</Button></>}>
      <Summary aim={pending.assessment} />
      <strong>{choice.defense.type === "range" ? "Range DV" : "Opposed Evasion"} · Attacker LUCK {choice.luck}
        {choice.defense.type === "evasion" && " · Defender LUCK " + choice.defense.luck}</strong>

      <div className="sheet-line">
        <RollFields label="Attack" role="actor" mode={mode} />
        {opposed && <RollFields label="Evasion" role="defender" mode={mode} />}
      </div>
      <p>{melee ? "Striking spends declared LUCK." : "Firing spends one round and declared LUCK."} {turn.action.status === "attacking" || pending.assessment.rof === 1
        ? "This finishes the Attack Action." : "One ROF 2 attack will remain."} A hit requires damage.</p>

      <p>Closing keeps this unrolled declaration locked. Reloading restores the last save.</p>
    </CommandDialog>;
  }
  const options = targets(encounter, actor.id);
  const target = options.find(row => JSON.stringify(row.target) === targetKey)?.target;
  const defender = target?.type === "combatant" ? encounter.combatants.find(c => c.id === target.combatantId) : undefined;
  const weapon = weapons.find(w => w.id === weaponId);
  const profileId = weapon && WORKSPACE_INDEX.weapons.get(weapon.definitionId)?.attackProfiles[0]?.id;
  let aim: Assessment | undefined;
  let reason = "";
  if (weapon && profileId) {
    try {
      if (!target) readyWeapon(actor, WORKSPACE_INDEX, weaponId, profileId);
      else aim = assessTarget({ encounter, index: WORKSPACE_INDEX, catalog: WORKSPACE_CONTENT },
        actor.id, { weaponId, profileId, target });
    } catch (error) {
      reason = error instanceof Error ? error.message : "Check the weapon and target.";
    }
  }
  if (aim && turn.action.status === "attacking" && aim.rof !== 2) reason = "Only a ROF 2 weapon can make the second attack.";
  const response = aim?.melee ? "evasion" : aim?.canEvade ? defense : "range";
  return <CommandDialog {...props} title={"Declare attack · " + actor.identity.name}
    actions={<Button type="submit" variant="primary" disabled={!!reason || !aim || !!aim.issues.length || !response}>
      Lock declaration
    </Button>}
    submit={data => {
      if (reason || !aim || aim.issues.length || !response || !target || !profileId) return;
      send({ type: "declare-attack", ...at, choice: { weaponId, profileId, target, luck: Number(data.get("Attacker")),
        defense: response === "evasion" ? { type: "evasion", luck: Number(data.get("Defender")) } : { type: "range" } } });
    }}>
    <p>Choose a body target or shoot an intact cover section.
      Use Weapons to draw, reload or clear a malfunction.</p>
    <div className="sheet-line">
      <label>Weapon<select value={weaponId} required onChange={e => { setWeapon(e.target.value); setDefense(""); }}>
        <option value="">Choose a weapon</option>
        {weapons.map(w => <option key={w.id} value={w.id}>
          {w.customName || WORKSPACE_INDEX.weapons.get(w.definitionId)?.name} · {w.quality} · {" "}
          {actor.loadout.hands.filter(h => h.equipmentInstanceId === w.id).map(h => h.hand).join(" + ") || "stowed"}
        </option>)}
      </select></label>
      <label>Target<select value={targetKey} required onChange={e => { setTarget(e.target.value); setDefense(""); }}>
        <option value="">{options.length ? "Choose a target" : "No targets available"}</option>
        {options.map(o => <option key={JSON.stringify(o.target)} value={JSON.stringify(o.target)}>{o.label}</option>)}
      </select></label>
    </div>
    {reason && <strong className="text-fnf-warning" role="alert">{reason}</strong>}
    {aim && <Summary aim={aim} />}
    {aim && !aim.issues.length && <div className="sheet-line" key={weaponId + targetKey}>
      <Luck actor={actor} role="Attacker" />
      {aim.canEvade && !aim.melee && <label>Defense<select value={defense} required onChange={e => setDefense(e.target.value)}>
        <option value="">Choose defense</option>
        <option value="range">Range DV {aim.dv}</option><option value="evasion">Evasion</option>
      </select></label>}
      {response === "evasion" && defender && <Luck actor={defender} role="Defender" />}
    </div>}
    <p>Core pp. 130, 169–173, 176, 182 · Attack distance counts each diagonal as one 2 m/yd square.</p>
  </CommandDialog>;
}
