import { Button } from "../../components/ui";
import { CORE_SKILLS } from "../../content/core";
import { STAT_KEYS, type StatKey } from "../../domain/models";
import { createEntityId } from "../../domain/factories";
import { NumberField, type SheetProps } from "./sheet-fields";

export function SheetStatus({actor, change}: SheetProps) {
  return <>
    <h3>Current condition</h3>
    <div className="sheet-line">
      <label>Posture<select value={actor.posture} onChange={(e) => change((a) => {
        a.posture = e.target.value === "prone" ? "prone" : "standing";
      })}><option value="standing">Standing</option><option value="prone">Prone</option></select></label>
      <label>Consciousness<select value={actor.health.consciousness} onChange={(e) => change((a) => {
        a.health.consciousness = e.target.value === "conscious" ? "conscious" : "unconscious";
      })}><option value="conscious">Conscious</option><option value="unconscious">Unconscious</option></select></label>
      <label>Life state<select value={actor.health.lifeState} onChange={(e) => change((a) => {
        a.health.lifeState = e.target.value === "alive" ? "alive" : "dead";
      })}><option value="alive">Alive</option><option value="dead">Dead</option></select></label>
    </div>
    <h3>Owner-recorded effects</h3>
    <p>Record active conditions and explicit adjustments only. Armor is included automatically. Skill adjustments apply to every specialization unless already included on the Skills tab. No automatic timing or Role effects.</p>
    <div className="flex gap-2">
      {(["Note", "STAT", "Skill"] as const).map((kind) =>
        <Button key={kind} size="sm" onClick={() => change((a) => {
          const id = createEntityId();
          const shared = { id, source: "Sheet adjustment", value: 0 };
          a.statusEffects.push({
            id, definitionId: "sheet-effect", targetCombatantId: a.id,
            duration: {type:"indefinite"}, notes: "",
            statModifiers: kind === "STAT" ? [{...shared, stat:"REF"}] : [],
            skillModifiers: kind === "Skill" ? [{...shared, skillId:"perception"}] : [],
            checkModifiers: [],
          });
        })}>+ {kind}{kind === "Note" ? "" : " modifier"}</Button>)}
    </div>
    {actor.statusEffects.map((effect,i) => {
      const stat = effect.statModifiers[0];
      const skill = effect.skillModifiers[0];
      const manual = effect.definitionId === "sheet-effect";
      return <div className="sheet-line sheet-card" key={effect.id}>
        <label>{manual ? "Condition or source" : effect.definitionId}
          <input required={manual} value={effect.notes ?? ""} onChange={(e) => change((a) => {
            const item = a.statusEffects[i];
            item.notes = e.target.value;
            if (manual) {
              for (const mod of [...item.statModifiers,...item.skillModifiers]) mod.source = e.target.value;
            }
          })} />
        </label>
        {manual && stat && <label>STAT<select value={stat.stat} onChange={(e) => change((a) => {
          a.statusEffects[i].statModifiers[0].stat = e.target.value as StatKey;
        })}>{STAT_KEYS.map((k) => <option key={k}>{k}</option>)}</select></label>}
        {manual && skill && <label>Skill<select value={skill.skillId} onChange={(e) => change((a) => {
          a.statusEffects[i].skillModifiers[0].skillId = e.target.value;
        })}>{CORE_SKILLS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        {manual && (stat || skill) && <NumberField label="Adjustment" value={(stat ?? skill).value}
          onChange={(v) => change((a) => {
            const item = a.statusEffects[i];
            (item.statModifiers[0] ?? item.skillModifiers[0]).value = v;
          })} />}
        <Button size="sm" onClick={() => change((a) => {
          a.statusEffects.splice(i,1);
          for (const entry of a.skills) {
            if (entry.mode === "base" && entry.includedModifierIds) {
              entry.includedModifierIds = entry.includedModifierIds.filter(
                (id) => !effect.skillModifiers.some((m) => m.id === id),
              );
            }
          }
        })}>Remove effect</Button>
      </div>;
    })}
  </>;
}
