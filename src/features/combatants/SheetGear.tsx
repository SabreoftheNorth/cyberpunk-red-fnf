import { useState } from "react";
import { Button } from "../../components/ui";
import { WORKSPACE_INDEX, WORKSPACE_CONTENT } from "../../content/catalog";
import { CORE_AMMUNITION, CORE_ARMOR, CORE_PISTOLS } from "../../content/core";
import { createArmorInstance, createAmmunitionStack, createWeaponInstance } from "../../domain/factories";
import type { HitLocation, WeaponQuality } from "../../domain/models";
import { NumberField, type SheetProps } from "./sheet-fields";

export function SheetGear({actor, change, sheet}: SheetProps) {
  const {armor, weapons, ammunition} = actor.inventory;
  const [armorId, setArmorId] = useState("light-armorjack");
  const [location, setLocation] = useState<HitLocation>("body");
  const definition = WORKSPACE_INDEX.armor.get(armorId)!;
  const suitWorn = armor.some((item) => item.definitionId === definition.id && item.equipped);

  return <>
    <h3>Armor · {sheet?.sp.head} head / {sheet?.sp.body} body · {sheet?.armorPenalty} REF, DEX, MOVE</h3>
    <p>Highest current SP per location. Only the most severe worn penalty applies. Core pp. 184–185, 350.</p>
    <div className="sheet-line">
      <label>Armor type<select value={armorId} onChange={(e) => setArmorId(e.target.value)}>
        {CORE_ARMOR.map((d) => <option key={d.id} value={d.id}>
          {d.name} · SP {d.stoppingPower} · {d.armorPenalty} · {d.costEb} eb
        </option>)}
      </select></label>
      {definition.pairedSuit ? <p>Head + body · one suit</p> :
        <label>Location<select value={location} onChange={(e) => setLocation(e.target.value as HitLocation)}>
          <option value="head">Head</option><option value="body">Body</option>
        </select></label>}
      <Button size="sm" variant="friendly" onClick={() => change((a) => {
        const locations: HitLocation[] = definition.pairedSuit ? ["head","body"] : [location];
        for (const where of locations) {
          const item = createArmorInstance(definition, where);
          item.equipped = !definition.pairedSuit || !suitWorn;
          a.inventory.armor.push(item);
        }
      })}>Add armor</Button>
    </div>
    {armor.map((piece) => {
      const def = WORKSPACE_INDEX.armor.get(piece.definitionId)!;
      if (def.pairedSuit && piece.location === "body") return null;
      const peers = armor.filter((other) => other.definitionId === piece.definitionId);
      const pairIndex = peers.filter((p) => p.location === "head").indexOf(piece);
      const body = def.pairedSuit ? peers.filter((p) => p.location === "body")[pairIndex] : undefined;
      const pieces = body ? [piece,body] : [piece];
      const ids = pieces.map((p) => p.id);
      return <div key={piece.id} className="sheet-line sheet-card">
        <strong className="flex-1 self-center">{def.name}</strong>
        {pieces.map((p) => <NumberField key={p.id} label={p.location + " SP / " + p.maximumSP}
          min={0} max={p.maximumSP} value={p.currentSP}
          onChange={(value) => change((a) => { a.inventory.armor.find((x) => x.id === p.id)!.currentSP = value; })} />)}
        <label className="sheet-check"><input type="checkbox" checked={piece.equipped}
          disabled={def.pairedSuit && !piece.equipped && peers.some((other) => other.equipped)}
          onChange={(e) => change((a) => {
            for (const p of a.inventory.armor) if (ids.includes(p.id)) p.equipped = e.target.checked;
          })} />Worn</label>
        <Button size="sm" onClick={() => change((a) => {
          a.inventory.armor = a.inventory.armor.filter((p) => !ids.includes(p.id));
        })}>Remove</Button>
      </div>;
    })}

    <h3>Pistols</h3>
    <p>Standard equipment values · Core pp. 94, 341–345. Record other gear in sheet notes.</p>
    <div className="flex flex-wrap gap-2">
      {CORE_PISTOLS.map((def) => <Button key={def.id} size="sm" onClick={() => change((a) => {
        a.inventory.weapons.push(createWeaponInstance(def));
      })}>+ {def.name} · {def.costEb} eb</Button>)}
    </div>
    {weapons.map((weapon,i) => {
      const def = WORKSPACE_INDEX.weapons.get(weapon.definitionId)!;
      const feed = def.ammunitionFeed;
      if (feed.type !== "magazine") return null;
      const ammo = WORKSPACE_CONTENT.ammunition.find((item) => feed.compatibleAmmoTypeIds.includes(item.ammunitionTypeId))!;
      const capacity = weapon.magazineCapacityOverride ?? feed.capacity;
      const held = actor.loadout.hands.find((hand) => hand.equipmentInstanceId === weapon.id);
      return <div className="sheet-line sheet-card" key={weapon.id}>
        <strong className="flex-1 self-center">{def.name}</strong>
        <label>Quality<select value={weapon.quality}
          onChange={(e) => change((a) => { a.inventory.weapons[i].quality = e.target.value as WeaponQuality; })}>
          <option value="poor">Poor</option><option value="standard">Standard</option><option value="excellent">Excellent</option>
        </select></label>
        <NumberField label={"Loaded / " + capacity} min={0} max={capacity}
          value={weapon.loadedAmmo.reduce((n,item) => n + item.quantity,0)}
          onChange={(v) => change((a) => {
            a.inventory.weapons[i].loadedAmmo = v === 0 ? [] : [{ammunitionDefinitionId:ammo.id, quantity:v}];
          })} />
        <label>Hand<select value={held?.hand ?? ""} onChange={(e) => change((a) => {
          const hand = e.target.value;
          a.loadout.hands = a.loadout.hands.filter((h) => h.equipmentInstanceId !== weapon.id);
          if (hand === "left" || hand === "right") a.loadout.hands.push({hand,equipmentInstanceId:weapon.id});
        })}>
          <option value="">Stowed</option>
          {(["left","right"] as const).map((side) =>
            <option key={side} value={side}
              disabled={actor.loadout.hands.some((h) => h.hand === side && h.equipmentInstanceId !== weapon.id)}>{side}</option>)}
        </select></label>
        <label className="sheet-check"><input type="checkbox" checked={actor.loadout.activeWeaponId === weapon.id}
          onChange={(e) => change((a) => { a.loadout.activeWeaponId = e.target.checked ? weapon.id : null; })} />
          Active</label>
        <Button size="sm" onClick={() => change((a) => {
          a.inventory.weapons.splice(i,1);
          if (a.loadout.activeWeaponId === weapon.id) a.loadout.activeWeaponId = null;
          a.loadout.hands = a.loadout.hands.filter((h) => h.equipmentInstanceId !== weapon.id);
        })}>Remove</Button>
      </div>;
    })}

    <h3>Reserve ammunition</h3>
    <div className="flex flex-wrap gap-2">
      {CORE_AMMUNITION.map((def) => <Button key={def.id} size="sm" onClick={() => change((a) => {
        a.inventory.ammunition.push(createAmmunitionStack(def, def.unitsPerPurchase));
      })}>+ {def.unitsPerPurchase} {def.name}</Button>)}
    </div>
    {ammunition.map((item,i) => <div key={item.id} className="sheet-line">
      <strong className="flex-1 self-center">{WORKSPACE_INDEX.ammunition.get(item.definitionId)?.name}</strong>
      <NumberField label="Rounds" min={1} value={item.quantity}
        onChange={(value) => change((a) => { a.inventory.ammunition[i].quantity = value; })} />
      <Button size="sm" onClick={() => change((a) => { a.inventory.ammunition.splice(i,1); })}>Remove</Button>
    </div>)}
  </>;
}
