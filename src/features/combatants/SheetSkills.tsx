import { useState } from "react";
import { Button } from "../../components/ui";
import { CORE_SKILLS } from "../../content/core";
import { WORKSPACE_INDEX } from "../../content/catalog";
import { SKILL_CATEGORIES, type SkillEntry } from "../../domain/models";
import { formatStateLabel } from "./presentation";
import { NumberField, type SheetProps } from "./sheet-fields";

export function SheetSkills({actor, sheet, change}: SheetProps) {
  const [skillId, setSkillId] = useState("perception");
  const [spec, setSpec] = useState("");
  const [mode, setMode] = useState<SkillEntry["mode"]>(actor.creationMode === "quick" ? "base" : "level");
  const definition = WORKSPACE_INDEX.skills!.get(skillId)!;
  const specialization = definition.requiresSpecialization ? spec.trim() : undefined;
  const duplicate = actor.skills.some((item) => item.skillId === skillId &&
    item.specialization?.trim().toLowerCase() === specialization?.toLowerCase());

  function add() {
    change((a) => {
      const fields = { skillId, specialization };
      a.skills.unshift(mode === "level"
        ? { ...fields, mode, level: 0 }
        : { ...fields, mode, base: 0 });
    });
    setSpec("");
  }

  return <>
    <p>Enter a Level to add the current STAT, or a Base to copy the combined number. New Bases include the current effective STAT at save unless you specify another reference. Core pp. 128, 412.</p>
    <div className="sheet-line">
      <label className="grow-[2]!">Core skill · {CORE_SKILLS.length}
        <select value={skillId} onChange={(e) => { setSkillId(e.target.value); setSpec(""); }}>
          {SKILL_CATEGORIES.map((category) =>
            <optgroup key={category} label={formatStateLabel(category)}>
              {CORE_SKILLS.filter((s) => s.category === category).map((s) =>
                <option key={s.id} value={s.id}>{s.name} · {s.stat}{s.costMultiplier === 2 ? " ×2" : ""}</option>)}
            </optgroup>)}
        </select>
      </label>
      {definition.requiresSpecialization &&
        <label>Specialization<input value={spec} onChange={(e) => setSpec(e.target.value)} /></label>}
      <label>Entry<select value={mode} onChange={(e) => setMode(e.target.value === "level" ? "level" : "base")}>
        <option value="base">Recorded Base</option><option value="level">Skill Level</option>
      </select></label>
      <Button size="sm" variant="friendly" disabled={duplicate || specialization === ""} onClick={add}>
        {duplicate ? "On sheet" : "Add skill"}
      </Button>
    </div>
    <p>{definition.name} · Core p. {definition.source.reference?.pages[0]} · {definition.costMultiplier}× advancement cost
      {definition.requiresSpecialization && " · Enter a specific area, language, instrument, science or form."}</p>
    <h3>Recorded skills · {actor.skills.length}</h3>
    {actor.skills.map((entry,i) => {
      const def = WORKSPACE_INDEX.skills!.get(entry.skillId);
      if (!def) return <p key={i}>Unknown skill {entry.skillId}</p>;
      const result = sheet?.skill(def, entry.specialization);
      const mods = sheet?.skillModifiers.filter((m) => m.skillId === def.id &&
        (!m.specialization || m.specialization === entry.specialization)) ?? [];
      return <div className="sheet-card" key={JSON.stringify([entry.skillId,entry.specialization])}>
        <div className="sheet-line">
          <div className="flex-1 self-center">
            <strong>{def.name} {entry.specialization}</strong>
            <p>{def.stat} {result?.statResult.effectiveValue} · ×{def.costMultiplier}</p>
          </div>
          <NumberField label={entry.mode === "base" ? "Recorded Base" : "Skill Level"}
            min={entry.mode === "level" ? 0 : undefined}
            value={entry.mode === "level" ? entry.level : entry.base}
            onChange={(v) => change((a) => {
              const item = a.skills[i];
              if (item.mode === "level") item.level = v;
              else item.base = v;
            })} />
          {entry.mode === "base" && <label>Included {def.stat}
            <input type="number" step={1} placeholder={"Auto · " + (result?.referenceStatValue ?? "")}
              value={entry.referenceStatValue ?? ""}
              onChange={(e) => change((a) => {
                const item = a.skills[i];
                if (item.mode !== "base") return;
                if (e.target.value) item.referenceStatValue = e.target.valueAsNumber;
                else delete item.referenceStatValue;
              })} />
          </label>}
          <div className="flex-1 self-center font-data text-fnf-friendly">Base {result?.finalBase ?? "—"}
            {result && <p>{entry.mode === "level" ? "STAT" : "Δ STAT"} {entry.mode === "level"
              ? result.statResult.effectiveValue : result.statAdjustment} · Mods {result.modifierTotal}</p>}
          </div>
          <Button size="sm" aria-label={"Remove " + def.name + " " + (entry.specialization ?? "")}
            onClick={() => change((a) => { a.skills.splice(i,1); })}>Remove</Button>
        </div>
        {entry.mode === "base" && mods.map((mod) =>
          <label className="sheet-check" key={mod.id}>
            <input type="checkbox" checked={entry.includedModifierIds?.includes(mod.id) ?? false}
              onChange={(e) => change((a) => {
                const item = a.skills[i];
                if (item.mode !== "base") return;
                const ids = new Set(item.includedModifierIds);
                if (e.target.checked) ids.add(mod.id);
                else ids.delete(mod.id);
                item.includedModifierIds = [...ids];
              })} />
            Recorded Base already includes {mod.source} ({mod.value})
          </label>)}
      </div>;
    })}
    <p>For an unarmored Base, enter the unarmored STAT in “Included STAT”. Clearing the reference captures the effective STAT at the next save. Add separate modifiers under Status.</p>
  </>;
}
