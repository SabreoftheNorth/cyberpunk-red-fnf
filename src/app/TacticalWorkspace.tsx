
import { useEffect, useMemo, useState } from "react";
import { Grid3X3 } from "lucide-react";

import {
  AppShell,
  AppHeader,
} from "../components/layout";

import { Panel } from "../components/ui";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../domain/fixtures";

import { CombatantRoster } from "../features/combatants/CombatantRoster";

import { InitiativeTimeline } from "../features/initiative/InitiativeTimeline";

import type {
  FactionPresentationMap,
} from "../features/combatants/presentation";

import { BattlefieldViewport } from "../features/battlefield/BattlefieldViewport";

import { CombatantInspector } from "../features/combatants/inspector/CombatantInspector";

import { ActionToolbar } from "../features/combat/ActionToolbar";

import { CombatLogPanel } from "../features/combat-log/CombatLogPanel";

import { createPreviewLog } from "../features/combat-log/preview-log";

import { useUIStore } from "../stores/ui-store";

// ========================================
// COMPONENT PROPS
// ========================================

interface TacticalWorkspaceProps {
  onOpenDesignPreview: () => void;
}

// ========================================
// TACTICAL WORKSPACE
// ========================================

export function TacticalWorkspace({
  onOpenDesignPreview,
}: TacticalWorkspaceProps) {
  // --------------------------------------
  // DEVELOPMENT ENCOUNTER
  // --------------------------------------

  const [fixture] = useState(() =>
    createCombatStateFixture(),
  );

  const { encounter } = fixture;

  const { initiative, clock } =
    encounter.combat;

  // --------------------------------------
  // CENTRALIZED UI STATE
  // --------------------------------------

  const selectedCombatantId = useUIStore(
    (state) =>
      state.selection.selectedCombatantId,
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

  const resetEncounterUI = useUIStore(
    (state) => state.resetEncounterUI,
  );

  // --------------------------------------
  // ENCOUNTER INITIALIZATION
  // --------------------------------------

  useEffect(() => {
    resetEncounterUI(
      encounter.combat.initiative
        .activeCombatantId,
    );
  }, [encounter, resetEncounterUI]);

  // --------------------------------------
  // SELECTED COMBATANT
  // --------------------------------------

  const selectedCombatant =
    encounter.combatants.find(
      (combatant) =>
        combatant.id === selectedCombatantId,
    ) ?? null;

  // --------------------------------------
  // FACTION PRESENTATION
  // --------------------------------------

  const referenceFactionId =
    fixture.actor.factionId;

  const opposingFactionId =
    fixture.target.factionId;

  const factions: FactionPresentationMap =
    Object.fromEntries(
      encounter.factions.factions.map(
        (faction) => [
          faction.id,
          {
            name: faction.name,

            tone:
              faction.id === referenceFactionId
                ? "friendly"
                : faction.id === opposingFactionId
                  ? "hostile"
                  : "neutral",
          },
        ],
      ),
    );

  // --------------------------------------
  // DEVELOPMENT COMBAT LOG
  // --------------------------------------

  const previewLog = useMemo(
    () => createPreviewLog(encounter),
    [encounter],
  );

  // --------------------------------------
  // WORKSPACE LAYOUT
  // --------------------------------------

  return (
    <AppShell
      logCollapsed={logCollapsed}

      header={
        <AppHeader
          onOpenDesignPreview={
            onOpenDesignPreview
          }
        />
      }

      initiative={
        <InitiativeTimeline
          initiative={initiative}
          combatants={encounter.combatants}
          factions={factions}
          roundNumber={clock.roundNumber}
          elapsedSeconds={
            clock.completedRounds * 3
          }
          selectedCombatantId={
            selectedCombatantId
          }
          onSelect={selectCombatant}
        />
      }

      roster={
        <CombatantRoster
          combatants={encounter.combatants}
          factions={factions}
          selectedCombatantId={
            selectedCombatantId
          }
          activeCombatantId={
            initiative.activeCombatantId
          }
          onSelect={selectCombatant}
        />
      }

      battlefield={
        <Panel
          title="Battlefield"
          icon={<Grid3X3 size={15} />}
          contentClassName="!p-0 overflow-hidden"
          headerActions={
            <span className="font-data text-[10px] uppercase text-fnf-muted">
              {encounter.battlefield.name}
            </span>
          }
        >
          <BattlefieldViewport
            grid={encounter.battlefield.grid}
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
        <ActionToolbar
          encounter={encounter}
          weapons={WAREHOUSE_CONTENT.weapons}
        />
      }

      log={
        <CombatLogPanel
          log={previewLog}
          collapsed={logCollapsed}
          onToggleCollapsed={
            toggleLogCollapsed
          }
        />
      }
    />
  );
}
