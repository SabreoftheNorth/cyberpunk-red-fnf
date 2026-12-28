import { Button } from "../../components/ui";
import { CORE_ROLE_DEFINITIONS } from "../../content/core";
import {
  STAT_KEYS, STAT_LABELS, type CombatantClassification, type FactionState,
} from "../../domain/models";
import { deriveSheetValues, getWoundSummary } from "../../domain/rules";
import { formatStateLabel } from "./presentation";
import { NumberField, type SheetProps } from "./sheet-fields";

export function SheetIdentity({actor, change, sheet, factions}: SheetProps & { factions: FactionState }) {
  const { identity, stats, health, humanity, luck, roles } = actor;
  const hp = health.hitPoints;
  const wound = getWoundSummary(health);
  const availableRoles = CORE_ROLE_DEFINITIONS.filter(
    (role) => !roles.roles.some((item) => item.roleId === role.id),
  );
  return <>
    <div className="sheet-line">
      <label>Name<input value={identity.name} autoFocus required placeholder="Name or handle"
        onChange={(e) => change((a) => { a.identity.name = e.target.value; })} /></label>
      <label>Handle<input value={identity.handle ?? ""}
        onChange={(e) => change((a) => { a.identity.handle = e.target.value; })} /></label>
      <label>Classification<select value={actor.classification}
        onChange={(e) => change((a) => { a.classification = e.target.value as CombatantClassification; })}>
        <option value="player-character">Player character</option>
        <option value="non-player-character">NPC</option>
      </select></label>
      <label>Faction<select value={actor.factionId ?? ""}
        onChange={(e) => change((a) => { a.factionId = e.target.value || null; })}>
        <option value="">Unaffiliated</option>
        {factions.factions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select></label>
    </div>
    <h3>Sheet STATs</h3>
    <p>Enter permanent values before worn armor and temporary effects. Use original EMP when recording Humanity. Zero STATs and 10 HP are blank-sheet defaults.</p>
    <div className="grid grid-cols-5 gap-3 lg:grid-cols-10">
      {STAT_KEYS.map((key) => <div key={key} title={STAT_LABELS[key]}>
        <NumberField label={key} min={0} value={stats.base[key]}
          onChange={(value) => change((a) => {
            a.stats.base[key] = value;
            if (key === "LUCK") {
              if (a.luck.available && Object.is(a.luck.remaining, a.luck.maximum)) a.luck.remaining = value;
              a.luck.maximum = value;
            }
          })} />
        {sheet && sheet.stats[key].effectiveValue !== stats.base[key] &&
          <span className="font-data text-fnf-primary">→ {sheet.stats[key].effectiveValue}</span>}
      </div>)}
    </div>

    <h3>Resources</h3>
    <div className="sheet-line">
      <label>Maximum HP<select value={hp.maximumMode}
        onChange={(e) => change((a) => {
          a.health.hitPoints.maximumMode = e.target.value === "manual" ? "manual" : "derived";
        })}>
        <option value="derived">Derived · p. 79</option><option value="manual">From sheet</option>
      </select></label>
      <NumberField label="HP limit" min={1} value={hp.maximum} disabled={hp.maximumMode === "derived"}
        onChange={(value) => change((a) => {
          if (Object.is(hp.current, hp.maximum)) a.health.hitPoints.current = value;
          a.health.hitPoints.maximum = value;
        })} />
      <NumberField label="Current HP" max={hp.maximum} value={hp.current}
        onChange={(v) => change((a) => { a.health.hitPoints.current = v; })} />
      <div className="flex-1 self-center text-xs">
        {formatStateLabel(wound.state)}<br />
        Serious below {wound.seriousThreshold} HP<br />Base Death Save {stats.base.BODY}
      </div>
    </div>
    <div className="sheet-line">
      <label>LUCK pool<select value={luck.available ? "on" : "off"} onChange={(e) => change((a) => {
        a.luck.available = e.target.value === "on";
        a.luck.remaining = a.luck.available ? a.luck.maximum : 0;
      })}>
        <option value="off">Unavailable</option><option value="on">Available</option>
      </select></label>
      <NumberField label={"Remaining / " + luck.maximum} min={0} max={luck.maximum}
        value={luck.remaining} disabled={!luck.available}
        onChange={(v) => change((a) => { a.luck.remaining = v; })} />
      <label>Humanity<select value={humanity ? "on" : "off"} onChange={(e) => change((a) => {
        const initial = deriveSheetValues(a.stats.base).humanity;
        a.humanity = e.target.value === "on" ? {maximum:initial, current:initial} : null;
      })}>
        <option value="off">Unrecorded</option><option value="on">Record HUM</option>
      </select></label>
      {humanity && <>
        <NumberField label="Max HUM" min={0} value={humanity.maximum}
          onChange={(v) => change((a) => { a.humanity!.maximum = v; })} />
        <NumberField label="Current HUM" value={humanity.current} max={humanity.maximum}
          onChange={(v) => change((a) => { a.humanity!.current = v; })} />
      </>}
    </div>
    {humanity && <p>Starting HUM = original EMP × 10. Copy any reduced maximum and current HUM from the sheet. {humanity.current < 0 && "Negative HUM needs owner review (p. 80)."}</p>}

    <h3>Roles</h3>
    {roles.roles.map((item, i) => {
      const role = CORE_ROLE_DEFINITIONS.find((r) => r.id === item.roleId);
      return <div className="sheet-line" key={item.roleId}>
        <span className="flex-1 self-center">{role?.name} · {role?.abilityName}</span>
        <NumberField label="Rank" min={0} value={item.rank}
          onChange={(v) => change((a) => { a.roles.roles[i].rank = v; })} />
        <Button size="sm" disabled={[...roles.resources,...roles.allocations].some((r) => r.roleId === item.roleId)}
          onClick={() => change((a) => { a.roles.roles.splice(i,1); })}>Remove Role</Button>
      </div>;
    })}
    <div className="sheet-line">
      <label>Add a Role<select value="" onChange={(e) => change((a) => {
        a.roles.roles.push({roleId:e.target.value,rank:1});
      })}>
        <option value="" disabled>Choose a Role…</option>
        {availableRoles.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.abilityName}</option>)}
      </select></label>
      <p className="flex-1">Copy existing ranks. Starting budgets and advancement requirements are outside this editor.</p>
    </div>
    {actor.creationMode === "advanced" && <div className="sheet-line">
      <label>Origin<input value={identity.origin ?? ""} onChange={(e) => change((a) => { a.identity.origin = e.target.value; })} /></label>
      <label>Gender<input value={identity.gender ?? ""} onChange={(e) => change((a) => { a.identity.gender = e.target.value; })} /></label>
      <label>Age<input type="number" min={0} value={identity.age ?? ""} onChange={(e) => change((a) => {
        if (e.target.value) a.identity.age = e.target.valueAsNumber;
        else delete a.identity.age;
      })} /></label>
    </div>}
    <label>Sheet notes and other equipment<textarea rows={2} value={identity.notes ?? ""}
      onChange={(e) => change((a) => { a.identity.notes = e.target.value; })} /></label>
  </>;
}
