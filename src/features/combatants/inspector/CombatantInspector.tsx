
import {
  Shield,
  Target,
} from "lucide-react";

import type {
  CombatantInstance,
} from "../../../domain/models";

import {
  Panel,
  StatusLabel,
} from "../../../components/ui";

import {
  WorkspacePlaceholder,
} from "../../../components/layout";

import {
  FACTION_TEXT_CLASSES,
  FACTION_BACKGROUND_CLASSES,
  getCombatantInitials,
  formatStateLabel,
  resolveFactionPresentation,
  type FactionPresentationMap,
} from "../presentation";

import type {
  InspectorCatalog,
} from "./inspector-data";

import {
  CombatantStats,
} from "./CombatantStats";

import {
  CombatantResources,
} from "./CombatantResources";

import {
  CombatantEquipment,
} from "./CombatantEquipment";

import {
  CombatantDetails,
} from "./CombatantDetails";

export interface CombatantInspectorProps {
  combatant: CombatantInstance | null;

  factions: FactionPresentationMap;

  catalog?: InspectorCatalog;

  active: boolean;
}

export function CombatantInspector({
  combatant,
  factions,
  catalog = {},
  active,
}: CombatantInspectorProps) {
  if (combatant === null) {
    return (
      <Panel
        title="Inspector"
        icon={<Shield size={15} />}
      >
        <WorkspacePlaceholder
          title="No Selection"
          description="Select a combatant from the roster or initiative timeline."
          icon={<Target size={32} />}
        />
      </Panel>
    );
  }

  const faction =
    resolveFactionPresentation(
      combatant.factionId,
      factions,
    );

  return (
    <Panel
      title="Inspector"
      icon={<Shield size={15} />}
      contentClassName="!p-2"
      headerActions={
        <span className="font-data text-[9px] uppercase text-fnf-muted">
          Read-only
        </span>
      }
    >
      <div
        key={combatant.id}
        className="flex min-w-0 flex-col gap-2"
      >
        <div className="flex flex-col gap-2 rounded-tactical border border-fnf-border bg-fnf-elevated p-2">
          <div className="flex items-center gap-2">
            <div
              className={[
                "flex size-12 shrink-0",

                "items-center justify-center",

                "rounded-tactical border",

                "border-fnf-border",

                "font-tactical text-xl font-bold",

                FACTION_TEXT_CLASSES[
                  faction.tone
                ],

                FACTION_BACKGROUND_CLASSES[
                  faction.tone
                ],
              ].join(" ")}
            >
              {getCombatantInitials(
                combatant.identity.name,
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h2
                className={[
                  "break-words font-tactical",

                  "text-lg font-bold leading-tight",

                  FACTION_TEXT_CLASSES[
                    faction.tone
                  ],
                ].join(" ")}
              >
                {combatant.identity.name}
              </h2>

              <p className="text-[10px] text-fnf-muted">
                {faction.name}
              </p>

              <p className="text-[10px] text-fnf-muted">
                {formatStateLabel(
                  combatant.classification,
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {active && (
              <StatusLabel tone="primary">
                Active turn
              </StatusLabel>
            )}

            <StatusLabel
              tone={
                combatant.health.lifeState ===
                "dead"
                  ? "danger"
                  : "neutral"
              }
            >
              {formatStateLabel(
                combatant.health.lifeState,
              )}
            </StatusLabel>

            <StatusLabel tone="neutral">
              {formatStateLabel(
                combatant.health.consciousness,
              )}
            </StatusLabel>

            <StatusLabel
              tone={
                combatant.posture === "prone"
                  ? "warning"
                  : "neutral"
              }
            >
              {formatStateLabel(
                combatant.posture,
              )}
            </StatusLabel>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-fnf-border pt-2">
            <div>
              <p className="font-data text-[9px] uppercase text-fnf-muted">
                Position
              </p>

              <p className="font-data text-xs">
                {combatant.position
                  ? `${combatant.position.x}, ${combatant.position.y}`
                  : "Not deployed"}
              </p>
            </div>

            <div>
              <p className="font-data text-[9px] uppercase text-fnf-muted">
                Control
              </p>

              <p className="text-xs">
                {formatStateLabel(
                  combatant.controlMode,
                )}
              </p>
            </div>
          </div>
        </div>

        <CombatantResources
          combatant={combatant}
        />

        <CombatantStats
          combatant={combatant}
        />

        <CombatantEquipment
          combatant={combatant}
          catalog={catalog}
        />

        <CombatantDetails
          combatant={combatant}
          catalog={catalog}
        />
      </div>
    </Panel>
  );
}
