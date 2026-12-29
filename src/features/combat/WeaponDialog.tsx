import { useState } from "react";
import { Button } from "../../components/ui";
import { WORKSPACE_INDEX } from "../../content/catalog";
import { drawGrips, reloadPlan, weaponState } from "../../domain/combat/weapons";
import type { CombatantInstance, WeaponHandling, WeaponInstance } from "../../domain/models";
import { WeaponSummary } from "../combatants/WeaponSummary";
import { CommandDialog, type CommandProps } from "./CommandDialog";

function WeaponCard({ actor, weapon, available, commit }: {
  actor: CombatantInstance;
  weapon: WeaponInstance;
  available: boolean;
  commit: (handling: WeaponHandling) => void;
}) {
  const [accessible, confirm] = useState(false);
  const definition = WORKSPACE_INDEX.weapons.get(weapon.definitionId)!;
  const hands = actor.loadout.hands.filter(h => h.equipmentInstanceId === weapon.id);
  const selected = actor.loadout.activeWeaponId === weapon.id;
  const grips = drawGrips(actor, definition);
  const feed = definition.ammunitionFeed;
  const loaded = weapon.loadedAmmo.reduce((n, a) => n + a.quantity, 0);
  const ammo = feed.type === "magazine" && [...WORKSPACE_INDEX.ammunition.values()].find(a =>
    feed.compatibleAmmoTypeIds.includes(a.ammunitionTypeId) &&
    weapon.loadedAmmo.every(item => item.ammunitionDefinitionId === a.id));
  const capacity = weapon.magazineCapacityOverride ?? (feed.type === "magazine" ? feed.capacity : 0);
  const reserve = actor.inventory.ammunition.reduce((n, a) => n + (ammo && a.definitionId === ammo.id ? a.quantity : 0), 0);
  const destroyed = weapon.condition === "destroyed";
  let plan;
  let reason = "";
  if (hands.length && ammo && !destroyed) {
    try {
      plan = reloadPlan(weaponState(actor), weapon, ammo.id, WORKSPACE_INDEX);
    } catch (error) {
      reason = error instanceof Error ? error.message : "Cannot reload.";
    }
  }
  return <section className="sheet-card flex flex-col gap-2">
    <div className="flex flex-wrap items-center gap-2">
      <strong>{weapon.customName || definition.name}</strong>
      <span className="text-xs text-fnf-muted">{weapon.quality} · {hands.length ? hands.map(h => h.hand).join(" + ") : "stowed"}</span>
      {selected && <span className="text-xs text-fnf-friendly">Selected</span>}
      {weapon.malfunctioned && <span className="text-xs text-fnf-warning">Malfunction</span>}
      {destroyed && <span className="text-xs text-fnf-danger">Destroyed</span>}
    </div>
    <WeaponSummary weapon={weapon} />
    {ammo && <p>{ammo.name} · Loaded {loaded}/{capacity} · Reserve {reserve}</p>}
    {!hands.length ? grips.length ? <div className="flex flex-wrap items-center gap-2">
      <label className="sheet-check"><input type="checkbox" checked={accessible}
        onChange={e => confirm(e.target.checked)} />Easily accessible</label>
      {grips.map(grip => <Button key={grip} size="sm" variant="friendly" disabled={!accessible}
        onClick={() => commit({ operation: "draw", grip, accessible: true })}>
        Draw {grip === "both" ? "both hands" : grip} · free
      </Button>)}
    </div> : <p>No legal grip available. Free the required hands first.</p> : <>
      <div className="flex flex-wrap gap-2">
        {!selected && <Button size="sm" onClick={() => commit({ operation: "select" })}>Select · free</Button>}
        <Button size="sm" disabled={!available} onClick={() => commit({ operation: "stow" })}>Stow · 1 Action</Button>
        {ammo && <Button size="sm" variant="friendly" disabled={!available || !plan}
          onClick={() => commit({ operation: "reload", ammunitionId: ammo.id })}>
          Reload{plan ? " " + loaded + " → " + plan.loadedAfter : ""} · 1 Action
        </Button>}
        {weapon.malfunctioned && <Button size="sm" disabled={!available || destroyed}
          onClick={() => commit({ operation: "clear-malfunction" })}>Clear malfunction · 1 Action</Button>}
        <Button size="sm" variant="danger" onClick={() => {
          if (window.confirm("Drop this weapon here? Pickup is unavailable for the rest of the encounter.")) {
            commit({ operation: "drop" });
          }
        }}>Drop · free</Button>
      </div>
      {reason && <p>{reason}</p>}
    </>}
  </section>;
}

export function WeaponDialog(props: CommandProps) {
  const { encounter, send } = props;
  const turn = encounter.combat.currentTurn!;
  const actor = encounter.combatants.find(a => a.id === turn.combatantId)!;
  const available = turn.action.status === "available";
  const carried = actor.inventory.weapons.filter(w => !w.droppedAt);
  const ground = encounter.combatants.flatMap(a => a.inventory.weapons.filter(w => w.droppedAt));
  return <CommandDialog {...props} title={"Weapons · " + actor.identity.name}>
    <p>Action {turn.action.status} · Drawing selects the weapon. Selection is a free app control.
      Dropped weapons stay on the ground. Pickup is unavailable. Use Declare attack for strikes and single shots.</p>
    {!carried.length && <p>No carried weapons.</p>}
    {carried.map(w => <WeaponCard key={w.id} weapon={w} actor={actor} available={available}
      commit={handling => send({ type: "weapon", actorId: actor.id, turnId: turn.id, weaponId: w.id, handling })} />)}
    {!!ground.length && <h3>On the ground</h3>}
    {ground.map(w => <p key={w.id}>{w.customName || WORKSPACE_INDEX.weapons.get(w.definitionId)?.name}
      {" · "}{w.droppedAt!.x}, {w.droppedAt!.y} · {w.quality}</p>)}
    <p>Core pp. 128, 169–170, 176, 342 · Reload retains unused rounds. Clearing a malfunction requires no roll.</p>
  </CommandDialog>;
}
