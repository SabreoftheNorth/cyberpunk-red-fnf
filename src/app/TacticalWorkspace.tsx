
import { useEffect, useMemo } from "react";
import { Grid3X3 } from "lucide-react";

import {
  AppShell,
  AppHeader,
} from "../components/layout";

import { Panel } from "../components/ui";

import { WAREHOUSE_CONTENT } from "../domain/fixtures";

import {
  CombatantRoster,
} from "../features/combatants/CombatantRoster";

import {
  InitiativeTimeline,
} from "../features/initiative/InitiativeTimeline";

import type {
  FactionPresentationMap,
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

  // Temporary faction presentation perspective

  const factions: FactionPresentationMap =
    useMemo(() => {
      const referenceFactionId =
        encounter.combatants.find(
          (combatant) =>
            combatant.identity.name === "Vilde Østenstad",
        )?.factionId ??
        encounter.combatants[0]?.factionId;

      return Object.fromEntries(
        encounter.factions.factions.map(
          (faction) => [
            faction.id,
            {
              name: faction.name,
              tone:
                referenceFactionId === undefined
                  ? "neutral"
                  : faction.id === referenceFactionId
                    ? "friendly"
                    : "hostile",
            },
          ],
        ),
      );
    }, [
      encounter.factions.factions,
      encounter.combatants,
    ]);

  const previewLog = useMemo(
    () => createPreviewLog(encounter),
    [encounter],
  );

  return (
    <AppShell
      logCollapsed={logCollapsed}

      header={
        <AppHeader
          onOpenDesignPreview={onOpenDesignPreview}
          showWorkspaceControls
        />
      }

      initiative={
        <InitiativeTimeline
          initiative={initiative}
          combatants={encounter.combatants}
          factions={factions}
          roundNumber={clock.roundNumber}
          elapsedSeconds={clock.completedRounds * 3}
          selectedCombatantId={selectedCombatantId}
          onSelect={selectCombatant}
        />
      }

      roster={
        <CombatantRoster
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
            key={encounter.id}
            encounter={encounter}
            catalog={WAREHOUSE_CONTENT}
            factions={factions}
          />
        </Panel>
      }

      inspector={
        <CombatantInspector
          combatant={selectedCombatant}
          factions={factions}
          catalog={WAREHOUSE_CONTENT}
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
        ) : (
          <ActionToolbar
            encounter={encounter}
            weapons={WAREHOUSE_CONTENT.weapons}
          />
        )
      }

      log={
        <CombatLogPanel
          log={previewLog}
          collapsed={logCollapsed}
          onToggleCollapsed={toggleLogCollapsed}
        />
      }
    />
  );
}
