
import {
  Activity,
  Timer,
} from "lucide-react";

import type {
  CombatantId,
  CombatantInstance,
  InitiativeState,
} from "../../domain/models";

import {
  resolveFactionPresentation,
  formatStateLabel,
  type FactionPresentationMap,
} from "../combatants/presentation";

import { InitiativeCard } from "./InitiativeCard";

export interface InitiativeTimelineProps {
  initiative: InitiativeState;

  combatants: readonly CombatantInstance[];

  factions: FactionPresentationMap;

  roundNumber: number;

  elapsedSeconds: number;

  selectedCombatantId: CombatantId | null;

  onSelect: (id: CombatantId) => void;
}

function formatCombatTime(
  elapsedSeconds: number,
): string {
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0")
  );
}

export function InitiativeTimeline({
  initiative,
  combatants,
  factions,
  roundNumber,
  elapsedSeconds,
  selectedCombatantId,
  onSelect,
}: InitiativeTimelineProps) {
  const combatantsById = new Map(
    combatants.map((combatant) => [
      combatant.id,
      combatant,
    ]),
  );

  return (
    <section
      className={[
        "flex min-h-0 min-w-0 items-stretch",

        "rounded-panel border border-fnf-border",

        "bg-fnf-surface",
      ].join(" ")}
    >
      <div
        className={[
          "flex w-32 shrink-0 flex-col",

          "justify-center gap-0.5 px-3",

          "border-r border-fnf-border",
        ].join(" ")}
      >
        <div className="flex items-center gap-2">
          <Timer
            size={13}
            className="text-fnf-primary"
            aria-hidden="true"
          />

          <span className="font-tactical text-xs font-bold uppercase tracking-widest text-fnf-primary">
            Round {String(roundNumber).padStart(2, "0")}
          </span>
        </div>

        <span className="font-data text-xl leading-none text-fnf-text">
          {formatCombatTime(elapsedSeconds)}
        </span>

        <span className="font-data text-[9px] uppercase text-fnf-muted">
          Combat time
        </span>
      </div>

      {initiative.entries.length === 0 ? (
        <div className="flex min-w-0 flex-1 items-center justify-center gap-3 px-3 text-fnf-muted">
          <Activity
            size={20}
            aria-hidden="true"
          />

          <div>
            <p className="font-tactical text-sm font-bold uppercase tracking-widest">
              Initiative Timeline
            </p>

            <p className="text-xs">
              {initiative.status === "uninitialized"
                ? "Combat has not started."
                : formatStateLabel(initiative.status)}
            </p>
          </div>
        </div>
      ) : (
        <div
          role="group"
          aria-label="Initiative order"
          className={[
            "flex min-h-0 min-w-0 flex-1",

            "items-stretch gap-1.5",

            "overflow-x-auto overflow-y-hidden",

            "p-1.5",
          ].join(" ")}
        >
          {initiative.entries.map((entry, index) => {
            const combatant = combatantsById.get(
              entry.combatantId,
            );

            if (!combatant) {
              return (
                <div
                  key={entry.combatantId}
                  className="flex w-36 shrink-0 items-center justify-center border border-fnf-danger p-2 text-xs text-fnf-danger"
                >
                  Unknown combatant
                </div>
              );
            }

            return (
              <InitiativeCard
                key={entry.combatantId}
                entry={entry}
                combatant={combatant}
                faction={resolveFactionPresentation(
                  combatant.factionId,
                  factions,
                )}
                position={index + 1}
                active={
                  initiative.activeCombatantId ===
                  combatant.id
                }
                selected={
                  selectedCombatantId === combatant.id
                }
                onSelect={onSelect}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
