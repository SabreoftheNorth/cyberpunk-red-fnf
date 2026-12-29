import { useMovementPlan } from "../features/combat/useMovementPlan";
import { CombatControls } from "../features/combat/CombatControls";
import { sessionLog } from "../features/combat-log/session-log";
import { RED_ROUND_DURATION_SECONDS } from "../domain/models";

import { useEffect, useMemo } from "react";
import { Grid3X3 } from "lucide-react";

import {
  AppShell,
  AppHeader,
} from "../components/layout";

import { Panel } from "../components/ui";

import { WORKSPACE_CONTENT } from "../content/catalog";
import { RosterControls } from "../features/combatants/RosterControls";

import {
  CombatantRoster,
} from "../features/combatants/CombatantRoster";

import {
  InitiativeTimeline,
} from "../features/initiative/InitiativeTimeline";

import {
  getFactionPresentation,
} from "../features/combatants/presentation";

import {
  BattlefieldViewport,
} from "../features/battlefield/BattlefieldViewport";

import {
  CombatantInspector,
} from "../features/combatants/inspector/CombatantInspector";

import {
  ActionToolbar,
} from "../features/combat/ActionToolbar";

import {
  CombatLogPanel,
} from "../features/combat-log/CombatLogPanel";

import {
  createPreviewLog,
} from "../features/combat-log/preview-log";

import {
  uiStore,
  useUIStore,
} from "../stores/ui-store";

import {
  useEncounterStore,
} from "../stores/encounter-store";

import { EditorToolbar } from "../features/editor/EditorToolbar";

interface TacticalWorkspaceProps {
  onOpenDesignPreview: () => void;
}

export function TacticalWorkspace({
  onOpenDesignPreview,
}: TacticalWorkspaceProps) {
  // Authoritative encounter state

  const encounter = useEncounterStore(
    (state) => state.encounter,
  );

  const mode = useEncounterStore(
    (state) => state.mode,
  );

  const movement = useMovementPlan(encounter);
  const { initiative, clock } = encounter.combat;

  // Presentation state

  const selectedCombatantId = useUIStore(
    (state) => state.selection.selectedCombatantId,
  );

  const selectCombatant = useUIStore(
    (state) => state.selectCombatant,
  );

  const logCollapsed = useUIStore(
    (state) => state.log.collapsed,
  );

  const toggleLogCollapsed = useUIStore(
    (state) => state.toggleLogCollapsed,
  );

  // Keep selection valid without automatically
  // selecting every new active combatant.

  useEffect(() => {
    const currentSelection =
      uiStore.getState().selection.selectedCombatantId;

    const selectionExists =
      currentSelection !== null &&
      encounter.combatants.some(
        (combatant) =>
          combatant.id === currentSelection,
      );

    if (!selectionExists) {
      selectCombatant(
        initiative.activeCombatantId ??
          encounter.combatants[0]?.id ??
          null,
      );
    }
  }, [
    encounter.combatants,
    initiative.activeCombatantId,
    selectCombatant,
  ]);

  const selectedCombatant =
    encounter.combatants.find(
      (combatant) =>
        combatant.id === selectedCombatantId,
    ) ?? null;

  const factions = useMemo(
    () => getFactionPresentation(encounter.factions),
    [encounter.factions],
  );

  const session = useEncounterStore(state => state.session);
  const preview = !session && encounter.status !== "preparation";
  const log = useMemo(
    () => preview ? createPreviewLog(encounter) : sessionLog(encounter, session),
    [encounter, preview, session],
  );

  return (
    <AppShell
      logCollapsed={logCollapsed}

      header={
        <AppHeader
          onOpenDesignPreview={onOpenDesignPreview}
          status={preview ? undefined : encounter.status}
          showWorkspaceControls
        />
      }

      initiative={
        <InitiativeTimeline
          initiative={initiative}
          combatants={encounter.combatants}
          factions={factions}
          roundNumber={clock.roundNumber}
          elapsedSeconds={clock.completedRounds * RED_ROUND_DURATION_SECONDS}
          selectedCombatantId={selectedCombatantId}
          onSelect={selectCombatant}
        />
      }

      roster={
        <CombatantRoster
          controls={mode === "edit" && encounter.status === "preparation" &&
            <RosterControls key={encounter.id} encounter={encounter} selected={selectedCombatant} />}
          combatants={encounter.combatants}
          factions={factions}
          selectedCombatantId={selectedCombatantId}
          activeCombatantId={initiative.activeCombatantId}
          onSelect={selectCombatant}
        />
      }

      battlefield={
        <Panel
          title="Battlefield"
          icon={<Grid3X3 size={15} />}
          contentClassName="!p-0 overflow-hidden"
          headerActions={
            <div className="flex items-center gap-3">
              <span
                className={[
                  "font-data text-[10px] uppercase",
                  mode === "edit"
                    ? "text-fnf-friendly"
                    : "text-fnf-primary",
                ].join(" ")}
              >
                {mode === "edit"
                  ? "Editor"
                  : "Combat"}
              </span>

              <span className="font-data text-[10px] uppercase text-fnf-muted">
                {encounter.battlefield.name}
              </span>
            </div>
          }
        >
          <BattlefieldViewport
            movement={movement}
            key={encounter.id}
            encounter={encounter}
            catalog={WORKSPACE_CONTENT}
            factions={factions}
          />
        </Panel>
      }

      inspector={
        <CombatantInspector
          combatant={selectedCombatant}
          factions={factions}
          catalog={WORKSPACE_CONTENT}
          active={
            selectedCombatant !== null &&
            selectedCombatant.id ===
              initiative.activeCombatantId
          }
        />
      }

      actions={
        mode === "edit" ? (
          <EditorToolbar />
        ) : !preview ? (
          <CombatControls key={encounter.id} movement={movement} />
        ) : (
          <ActionToolbar
            encounter={encounter}
            weapons={WORKSPACE_CONTENT.weapons}
          />
        )
      }

      log={
        <CombatLogPanel
          key={encounter.id}
          preview={preview}
          participants={encounter.combatants}
          log={log}
          collapsed={logCollapsed}
          onToggleCollapsed={toggleLogCollapsed}
        />
      }
    />
  );
}
