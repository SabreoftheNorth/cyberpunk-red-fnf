
import { useState } from "react";

import {
  UserPlus,
  Crosshair,
  Undo2,
} from "lucide-react";

import { Button } from "../../components/ui";

import {
  useEncounterStore,
} from "../../stores/encounter-store";

import {
  useEditorStore,
} from "../../stores/editor-store";

import { uiStore } from "../../stores/ui-store";

import {
  createDevelopmentTemplate,
} from "./deployment-content";

import type {
  DevelopmentCombatantKind,
} from "./deployment-content";

export function DeploymentPalette() {
  const encounter = useEncounterStore(
    (state) => state.encounter,
  );

  const addCombatant = useEncounterStore(
    (state) => state.addCombatant,
  );

  const reserveCombatant = useEncounterStore(
    (state) => state.reserveCombatant,
  );

  const selectedId = useEditorStore(
    (state) => state.deploymentCombatantId,
  );

  const selectDeploymentCombatant =
    useEditorStore(
      (state) =>
        state.selectDeploymentCombatant,
    );

  const setTool = useEditorStore(
    (state) => state.setTool,
  );

  const tool = useEditorStore(
    (state) => state.tool,
  );

  const [kind, setKind] =
    useState<DevelopmentCombatantKind>(
      "security",
    );

  const [name, setName] = useState("");

  const [factionId, setFactionId] =
    useState("");

  const [error, setError] =
    useState<string | null>(null);

  const editable =
    encounter.status === "preparation";

  const combatants = encounter.combatants.filter(
    (item) => item.participation !== "removed",
  );

  const selected = combatants.find(
    (item) => item.id === selectedId,
  );

  function handleAdd() {
    const combatantName = name.trim();

    if (!combatantName) {
      setError("Enter a combatant name.");
      return;
    }

    try {
      addCombatant(
        createDevelopmentTemplate(
          kind,
          combatantName,
        ),
        factionId || null,
      );

      setName("");
      setError(null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to add combatant.",
      );
    }
  }

  function handleDeploy() {
    if (!selected) {
      return;
    }

    selectDeploymentCombatant(selected.id);

    uiStore.getState()
      .selectCombatant(selected.id);

    uiStore.getState()
      .setViewportTool("inspect");

    setError(null);
  }

  function handleReserve() {
    if (!selected) {
      return;
    }

    try {
      reserveCombatant(selected.id);

      setTool("inspect");
      setError(null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to reserve combatant.",
      );
    }
  }

  const inputClass =
    "h-7 rounded-tactical border border-fnf-border bg-fnf-inset px-2 font-data text-[10px] text-fnf-text";

  if (!editable) {
    return (
      <span className="font-data text-[10px] text-fnf-warning">
        Create a new preparation battlefield
        before editing deployment.
      </span>
    );
  }

  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          aria-label="Development combatant type"
          value={kind}
          onChange={(event) =>
            setKind(
              event.target.value as
                DevelopmentCombatantKind,
            )
          }
          className={inputClass}
        >
          <option value="edgerunner">
            Edgerunner
          </option>

          <option value="security">
            Security
          </option>

          <option value="civilian">
            Civilian
          </option>
        </select>

        <input
          aria-label="Combatant name"
          placeholder="Combatant name"
          maxLength={80}
          value={name}
          onChange={(event) =>
            setName(event.target.value)
          }
          className={`${inputClass} w-36`}
        />

        <select
          aria-label="Combatant faction"
          value={factionId}
          onChange={(event) =>
            setFactionId(event.target.value)
          }
          className={inputClass}
        >
          <option value="">
            Unassigned faction
          </option>

          {encounter.factions.factions.map(
            (faction) => (
              <option
                key={faction.id}
                value={faction.id}
              >
                {faction.name}
              </option>
            ),
          )}
        </select>

        <Button
          size="sm"
          variant="friendly"
          icon={<UserPlus size={13} />}
          onClick={handleAdd}
        >
          Add Reserve
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <select
          aria-label="Deployment combatant"
          value={selected?.id ?? ""}
          onChange={(event) => {
            const id = event.target.value;

            if (id) {
              selectDeploymentCombatant(id);

              uiStore.getState()
                .selectCombatant(id);

              uiStore.getState()
                .setViewportTool("inspect");
            } else {
              setTool("inspect");
            }
          }}
          className={`${inputClass} min-w-40`}
        >
          <option value="">
            Select combatant
          </option>

          {combatants.map((combatant) => (
            <option
              key={combatant.id}
              value={combatant.id}
            >
              {combatant.identity.name}
              {" // "}
              {combatant.participation}
            </option>
          ))}
        </select>

        <Button
          size="sm"
          variant="friendly"
          disabled={!selected}
          icon={<Crosshair size={13} />}
          onClick={handleDeploy}
        >
          Deploy / Reposition
        </Button>

        <Button
          size="sm"
          variant="secondary"
          disabled={
            !selected ||
            selected.participation !== "deployed"
          }
          icon={<Undo2 size={13} />}
          onClick={handleReserve}
        >
          To Reserve
        </Button>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => setTool("inspect")}
        >
          Inspect
        </Button>
      </div>

      <span className="font-data text-[10px] text-fnf-muted">
        {tool === "deploy-combatant" && selected
          ? `Click a square to deploy ${selected.identity.name}.`
          : "Development templates // No combat actions consumed."}
      </span>

      {error && (
        <span
          role="alert"
          className="font-data text-[10px] text-fnf-danger"
        >
          {error}
        </span>
      )}
    </div>
  );
}
