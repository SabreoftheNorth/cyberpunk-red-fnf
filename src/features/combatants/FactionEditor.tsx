import { Button } from "../../components/ui";
import { createEntityId } from "../../domain/factories";
import type { Encounter, FactionDisposition, FactionState } from "../../domain/models";

export function FactionEditor({encounter, value, change}: {
  encounter: Encounter;
  value: FactionState;
  change: (next: FactionState) => void;
}) {
  const {factions, relationships} = value;
  return <>
    <p>The first faction sets the display perspective. Relationships are directional. Unspecified relationships appear neutral. All combatants stay under manual control.</p>
    <Button variant="friendly" onClick={() => change({
      ...value, factions: [...factions, {id:createEntityId(),name:"",color:"#39c6d6"}],
    })}>+ Add faction</Button>
    {factions.map((faction,i) => {
      const inUse = encounter.combatants.some((a) => a.factionId === faction.id);
      return <div className="sheet-card" key={faction.id}>
        <div className="sheet-line">
          <label>{i === 0 ? "View from" : "Faction name"}
            <input required value={faction.name} onChange={(e) => change({
              ...value, factions:factions.map((f) => f === faction ? {...f,name:e.target.value} : f),
            })} />
          </label>
          {i > 0 && <Button size="sm" onClick={() => change({
            ...value, factions:[faction,...factions.filter((f) => f !== faction)],
          })}>View from here</Button>}
          <Button size="sm" disabled={inUse} onClick={() => change({
            factions:factions.filter((f) => f !== faction),
            relationships:relationships.filter((r) => r.fromFactionId !== faction.id && r.toFactionId !== faction.id),
          })}>{inUse ? "Assigned" : "Remove"}</Button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {factions.filter((f) => f !== faction).map((other) => {
            const current = relationships.find((r) => r.fromFactionId === faction.id && r.toFactionId === other.id);
            return <label key={other.id}>Towards {other.name || "unnamed faction"}
              <select value={current?.disposition ?? "neutral"} onChange={(e) => change({
                factions,
                relationships: [...relationships.filter((r) => r !== current), {
                  fromFactionId:faction.id, toFactionId:other.id, disposition:e.target.value as FactionDisposition,
                }],
              })}>
                <option value="neutral">Neutral</option><option value="friendly">Friendly</option>
                <option value="hostile">Hostile</option>
              </select>
            </label>;
          })}
        </div>
      </div>;
    })}
  </>;
}
