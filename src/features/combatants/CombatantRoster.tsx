import type { ReactNode } from "react";

import { Users } from "lucide-react";

import type {
  CombatantInstance,
  CombatantId,
} from "../../domain/models";

import { Panel } from "../../components/ui";

import {
  WorkspacePlaceholder,
} from "../../components/layout";

import { CombatantCard } from "./CombatantCard";

import {
  resolveFactionPresentation,
  type FactionPresentationMap,
} from "./presentation";

export interface CombatantRosterProps {
  controls?: ReactNode;
  combatants: readonly CombatantInstance[];

  factions: FactionPresentationMap;

  selectedCombatantId: CombatantId | null;

  activeCombatantId: CombatantId | null;

  onSelect: (id: CombatantId) => void;
}

export function CombatantRoster({
  controls,
  combatants,
  factions,
  selectedCombatantId,
  activeCombatantId,
  onSelect,
}: CombatantRosterProps) {
  const deployedCount = combatants.filter(
    (combatant) =>
      combatant.participation === "deployed",
  ).length;

  return (
    <Panel
      title="Combatants"
      icon={<Users size={15} />}
      contentClassName="!p-2"
      headerActions={
        <span className="font-data text-xs text-fnf-muted">
          {String(combatants.length).padStart(2, "0")}
        </span>
      }
    >
      {controls}
      {combatants.length === 0 ? (
        <WorkspacePlaceholder
          title="Empty Roster"
          description="No combatants have been loaded."
          icon={<Users size={30} />}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1 px-1">
            <span className="font-data text-[10px] uppercase text-fnf-muted">
              Deployed
            </span>

            <span className="font-data text-[10px] text-fnf-text">
              {deployedCount}/{combatants.length}
            </span>
          </div>

          <div
            role="group"
            aria-label="Select combatant"
            className="flex flex-col gap-2"
          >
            {combatants.map((combatant) => (
              <CombatantCard
                key={combatant.id}
                combatant={combatant}
                faction={resolveFactionPresentation(
                  combatant.factionId,
                  factions,
                )}
                selected={
                  combatant.id === selectedCombatantId
                }
                active={
                  combatant.id === activeCombatantId
                }
                onSelect={onSelect}
              />
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
