import { WORKSPACE_INDEX, WORKSPACE_CONTENT } from "../../content/catalog";
import { weaponPrice } from "../../content/core";
import { RANGE_BANDS } from "../../content/core/ranges";
import type { WeaponInstance } from "../../domain/models";

export function WeaponSummary({ weapon }: { weapon: WeaponInstance }) {
  const def = WORKSPACE_INDEX.weapons.get(weapon.definitionId);
  const profile = def?.attackProfiles[0];
  if (!def || !profile?.damage || def.costEb === undefined) return null;
  const cost = weaponPrice(def.costEb, weapon.quality);
  const feed = def.ammunitionFeed;
  const ammo = feed.type === "magazine" && WORKSPACE_CONTENT.ammunition.find(
    a => feed.compatibleAmmoTypeIds.includes(a.ammunitionTypeId));
  const ranges: Readonly<Record<string, readonly (number | null)[]>> = WORKSPACE_CONTENT.rangeTables;
  const row = profile.rangeTableId && ranges[profile.rangeTableId];
  return <div className="w-full text-xs text-fnf-muted">
    {WORKSPACE_INDEX.skills?.get(profile.skillId)?.name} · {profile.damage.count}d{profile.damage.sides}
    {" · ROF "}{profile.rateOfFire} · {def.handsRequired}H design · {def.concealable ? "Concealable" : "Cannot conceal"}
    {cost !== undefined && <> · {cost} eb</>}
    {feed.type === "magazine" && ammo &&
      <> · {ammo.name} · Capacity {weapon.magazineCapacityOverride ?? feed.capacity}</>}
    {row && <details className="mt-1">
      <summary className="cursor-pointer text-fnf-friendly">Single-shot DVs · Core p. 173</summary>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 font-data text-[11px]">
        {RANGE_BANDS.map(([min,max], i) =>
          <div key={min} className="flex justify-between gap-1">
            <dt>{min}–{max} m/yd</dt><dd>{row[i] ?? "N/A"}</dd>
          </div>)}
      </dl>
    </details>}
  </div>;
}
