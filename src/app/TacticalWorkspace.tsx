
import {
  useMemo,
  useState,
} from "react";

import {
  Grid3X3,
} from "lucide-react";

import {
  AppShell,
  AppHeader,
} from "../components/layout";

import {
  Panel,
} from "../components/ui";

import type {
  CombatantId,
} from "../domain/models";

import {
  createCombatStateFixture,
  WAREHOUSE_CONTENT,
} from "../domain/fixtures";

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

export interface TacticalWorkspaceProps {
  onOpenDesignPreview: () => void;
}

export function TacticalWorkspace({
  onOpenDesignPreview,
}: TacticalWorkspaceProps) {

  // =====================================
  // ENCOUNTER FIXTURE
  // =====================================

  const [fixture] = useState(
    () => createCombatStateFixture(),
  );

  const { encounter } = fixture;

  const { initiative, clock } =
    encounter.combat;

  // =====================================
  // LOCAL UI STATE
  // =====================================

  const [logCollapsed, setLogCollapsed] =
    useState(false);

  const [
    selectedCombatantId,
    setSelectedCombatantId,
  ] = useState<CombatantId | null>(
    initiative.activeCombatantId,
  );

  // =====================================
  // SELECTED COMBATANT
  // =====================================

  const selectedCombatant =
    encounter.combatants.find(
      (combatant) =>
        combatant.id === selectedCombatantId,
    ) ?? null;

  // =====================================
  // FACTION PRESENTATION
  // =====================================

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

  // =====================================
  // DEVELOPMENT COMBAT LOG
  // =====================================

  const previewLog = useMemo(
    () => createPreviewLog(encounter),
    [encounter],
  );

  // =====================================
  // TACTICAL WORKSPACE
  // =====================================

  return (
    <AppShell
      logCollapsed={logCollapsed}

      /* =====================================
         APPLICATION HEADER
         ===================================== */

      header={
        <AppHeader
          onOpenDesignPreview={
            onOpenDesignPreview
          }
        />
      }

      /* =====================================
         INITIATIVE TIMELINE
         ===================================== */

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
          onSelect={setSelectedCombatantId}
        />
      }

      /* =====================================
         COMBATANT ROSTER
         ===================================== */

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
          onSelect={setSelectedCombatantId}
        />
      }

      /* =====================================
         BATTLEFIELD
         ===================================== */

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

      /* =====================================
         COMBATANT INSPECTOR
         ===================================== */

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

      /* =====================================
         ACTION TOOLBAR
         ===================================== */

      actions={
        <ActionToolbar
          encounter={encounter}
          weapons={WAREHOUSE_CONTENT.weapons}
        />
      }

      /* =====================================
         COMBAT LOG
         ===================================== */

      log={
        <CombatLogPanel
          log={previewLog}
          collapsed={logCollapsed}
          onToggleCollapsed={() =>
            setLogCollapsed(
              (current) => !current,
            )
          }
        />
      }
    />
  );
}
