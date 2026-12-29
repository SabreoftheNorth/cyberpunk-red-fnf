import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui";
import { WORKSPACE_INDEX } from "../../content/catalog";
import { duplicateCombatant } from "../../domain/factories";
import type { CombatantInstance, Encounter } from "../../domain/models";
import { resolveSheet } from "../../domain/rules";
import { editorStore, useEditorStore } from "../../stores/editor-store";
import { encounterStore } from "../../stores/encounter-store";
import { uiStore } from "../../stores/ui-store";
import { newSheet, openSheet, prepareSheet, updateSheetDraft, type RosterEdit } from "../editor/roster-editor";
import { FactionEditor } from "./FactionEditor";
import { SheetGear } from "./SheetGear";
import { SheetIdentity } from "./SheetIdentity";
import { SheetSkills } from "./SheetSkills";
import { SheetStatus } from "./SheetStatus";

const tabs = ["Sheet", "Skills", "Equipment", "Status"] as const;
type Tab = typeof tabs[number];

export function RosterControls({encounter, selected}: {
  encounter: Encounter;
  selected: CombatantInstance | null;
}) {
  const [editing, setEditing] = useState<{ before: Encounter; draft: RosterEdit } | null>(null);
  const deploying = useEditorStore((state) =>
    state.tool === "deploy-combatant" ? state.deploymentCombatantId : null,
  );
  function open(draft: RosterEdit) {
    editorStore.getState().setTool("inspect");
    setEditing({before:encounter, draft});
  }
  return <>
    <div className="mb-3 flex flex-col gap-1.5 border-b border-fnf-border pb-2">
      <div className="grid grid-cols-2 gap-1">
        <Button size="sm" variant="friendly" onClick={() => open({
          type:"add", actor:newSheet(encounter.id,"quick"),
        })}>+ Quick NPC</Button>
        <Button size="sm" variant="primary" onClick={() => open({
          type:"add", actor:newSheet(encounter.id,"advanced"),
        })}>+ Advanced</Button>
      </div>
      <Button size="sm" onClick={() => open({type:"factions", factions:encounter.factions})}>Manage factions</Button>
      {selected && selected.participation !== "removed" && <>
        <div className="truncate pt-1 text-xs text-fnf-muted">{selected.identity.name} · {selected.participation}</div>
        <div className="grid grid-cols-2 gap-1">
          <Button size="sm" onClick={() => open({type:"edit",actor:openSheet(selected)})}>Edit sheet</Button>
          <Button size="sm" onClick={() => open({type:"add",actor:duplicateCombatant(openSheet(selected))})}>Duplicate</Button>
          <Button size="sm" variant="friendly" onClick={() => {
            uiStore.getState().setViewportTool("inspect");
            editorStore.getState().selectDeploymentCombatant(selected.id);
          }}>{selected.position ? "Reposition" : "Deploy"}</Button>
          <Button size="sm" variant="danger" onClick={() => open({type:"remove",id:selected.id})}>Remove</Button>
          {selected.position && <Button size="sm" onClick={() => {
            editorStore.getState().setTool("inspect");
            encounterStore.getState().reserveCombatant(selected.id);
          }}>To reserve</Button>}
        </div>
      </>}
      {deploying && <Button size="sm" variant="primary"
        onClick={() => editorStore.getState().setTool("inspect")}>
        Stop placing {encounter.combatants.find((a) => a.id === deploying)?.identity.name}
      </Button>}
    </div>
    {editing && <RosterDialog {...editing} close={() => setEditing(null)} />}
  </>;
}

function RosterDialog({before,draft,close}: {before:Encounter; draft:RosterEdit; close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [edit,setEdit] = useState(draft);
  const [tab,setTab] = useState<Tab>("Sheet");
  const [error,setError] = useState("");
  const actor = "actor" in edit ? edit.actor : null;
  const [dirty,setDirty] = useState(false);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function cancel() {
    if (!dirty || window.confirm("Discard unsaved changes?")) close();
  }

  function update(next: RosterEdit) {
    setEdit(next);
    setDirty(true);
    setError("");
  }

  function change(mutator: (draft: CombatantInstance) => void) {
    if (!("actor" in edit)) return;
    try {
      update({...edit, actor:updateSheetDraft(edit.actor, mutator)});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Check the sheet values.");
    }
  }

  function save() {
    try {
      encounterStore.getState().editRoster(before, edit);
      if (actor || edit.type === "remove") {
        uiStore.getState().selectCombatant(actor?.id ?? null);
        uiStore.getState().selectAttackProfile(null);
        editorStore.setState({tool:"inspect", deploymentCombatantId: null});
      }
      close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save roster.");
    }
  }

  let sheet = null;
  let warning = "";
  if (actor) {
    try {
      const preview = prepareSheet(actor);
      sheet = resolveSheet(preview, WORKSPACE_INDEX.armor);
      for (const entry of preview.skills) {
        const def = WORKSPACE_INDEX.skills?.get(entry.skillId);
        if (def) sheet.skill(def,entry.specialization);
      }
    } catch (cause) {
      sheet = null;
      warning = cause instanceof Error ? cause.message : "Check the sheet values.";
    }
  }
  const title = edit.type === "factions" ? "Manage factions"
    : edit.type === "remove" ? "Remove combatant"
    : edit.type === "edit" ? "Edit sheet"
    : actor?.creationMode === "quick" ? "Quick NPC" : "Advanced character";

  return <dialog ref={ref} aria-labelledby="roster-title" className="roster-dialog"
    onCancel={(e) => { e.preventDefault(); cancel(); }}>
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <header>
        <div className="flex items-center justify-between gap-4">
          <h2 id="roster-title">{title}</h2>
          <span className="font-data text-xs text-fnf-friendly">PREPARATION / MANUAL</span>
        </div>
        {actor && <div className="flex flex-wrap gap-2 pt-3">
          {tabs.map((label) => <Button key={label} size="sm" aria-pressed={tab === label}
            variant={tab === label ? "primary" : "secondary"}
            onClick={() => setTab(label)}>{label}</Button>)}
          <span className="ml-auto self-center font-data text-xs text-fnf-muted">
            {sheet && "REF " + sheet.stats.REF.effectiveValue + " · DEX " + sheet.stats.DEX.effectiveValue +
              " · MOVE " + sheet.stats.MOVE.effectiveValue + " · SP " + sheet.sp.head + "/" + sheet.sp.body}
          </span>
        </div>}
      </header>
      <div className="sheet-body" key={tab}>
        {edit.type === "factions" && <FactionEditor encounter={before} value={edit.factions}
          change={(factions) => update({type:"factions",factions})} />}
        {edit.type === "remove" && <div>
          Remove {before.combatants.find((a) => a.id === edit.id)?.identity.name} and their equipment from this encounter?
          This clears their deployment. Editor undo is available until you switch modes or replace the encounter.
        </div>}
        {actor && <>
          {tab === "Sheet" && <SheetIdentity actor={actor} sheet={sheet} change={change} factions={before.factions} />}
          {tab === "Skills" && <SheetSkills actor={actor} sheet={sheet} change={change} />}
          {tab === "Equipment" && <SheetGear actor={actor} sheet={sheet} change={change} />}
          {tab === "Status" && <SheetStatus actor={actor} sheet={sheet} change={change} />}
        </>}
      </div>
      <footer className="flex items-center gap-3">
        <div className="mr-auto" role="alert">{error || warning || (actor && !actor.identity.name.trim() ? "Enter a name on the Sheet tab." : "")}</div>
        <Button onClick={cancel}>Cancel</Button>
        <Button type="submit" variant={edit.type === "remove" ? "danger" : "primary"}
          disabled={!!warning || !!(actor && !actor.identity.name.trim())}>
          {edit.type === "remove" ? "Confirm removal" : edit.type === "add" ? "Add to reserve" : "Save changes"}
        </Button>
      </footer>
    </form>
  </dialog>;
}
