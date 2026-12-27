
import {
  ChevronRight,
  Crosshair,
} from "lucide-react";

import type {
  CombatantInstance,
  CombatantId,
} from "../../domain/models";

import {
  Meter,
  StatusLabel,
} from "../../components/ui";

import {
  FACTION_TEXT_CLASSES,
  FACTION_BACKGROUND_CLASSES,
  getCombatantInitials,
  getCombatantHealthTone,
  formatStateLabel,
  type FactionPresentation,
} from "./presentation";

export interface CombatantCardProps {
  combatant: CombatantInstance;
  faction: FactionPresentation;
  selected: boolean;
  active: boolean;
  onSelect: (id: CombatantId) => void;
}

export function CombatantCard({
  combatant,
  faction,
  selected,
  active,
  onSelect,
}: CombatantCardProps) {
  const { identity, health } = combatant;

  const factionText =
    FACTION_TEXT_CLASSES[faction.tone];

  const factionBackground =
    FACTION_BACKGROUND_CLASSES[faction.tone];

  const classification =
    combatant.classification === "player-character"
      ? "PC"
      : "NPC";

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Select ${identity.name}`}
      onClick={() => onSelect(combatant.id)}
      className={[
        "relative flex w-full min-w-0",

        "flex-col gap-2 p-2 text-left",

        "rounded-tactical border",

        "transition-colors duration-150",

        selected
          ? "border-fnf-friendly bg-fnf-elevated"
          : "border-fnf-border bg-fnf-inset hover:bg-fnf-hover",

        combatant.participation === "removed"
          ? "opacity-60"
          : "",
      ].join(" ")}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-0 w-0.5 bg-fnf-primary"
        />
      )}

      <div className="flex min-w-0 items-center gap-2">
        <div
          aria-hidden="true"
          className={[
            "flex size-9 shrink-0",

            "items-center justify-center",

            "rounded-tactical border",

            "border-fnf-border",

            "font-tactical text-base font-bold",

            factionText,

            factionBackground,
          ].join(" ")}
        >
          {getCombatantInitials(identity.name)}
        </div>

        <div className="min-w-0 flex-1">
          <div
            title={identity.name}
            className={[
              "truncate font-tactical",

              "text-base font-bold leading-tight",

              factionText,
            ].join(" ")}
          >
            {identity.name}
          </div>

          <div
            title={faction.name}
            className="truncate text-[10px] text-fnf-muted"
          >
            {faction.name} · {classification}
          </div>
        </div>

        {selected && (
          <ChevronRight
            size={14}
            className="shrink-0 text-fnf-friendly"
            aria-hidden="true"
          />
        )}
      </div>

      <Meter
        label="HP"
        value={health.hitPoints.current}
        maximum={health.hitPoints.maximum}
        tone={getCombatantHealthTone(combatant)}
      />

      <div className="flex flex-wrap items-center gap-1">
        {active && (
          <StatusLabel tone="primary">
            <Crosshair
              size={10}
              aria-hidden="true"
            />
            Active
          </StatusLabel>
        )}

        {selected && (
          <StatusLabel tone="friendly">
            Selected
          </StatusLabel>
        )}

        <StatusLabel tone="neutral">
          {formatStateLabel(combatant.participation)}
        </StatusLabel>

        <StatusLabel
          tone={
            health.lifeState === "dead"
              ? "danger"
              : "neutral"
          }
        >
          {formatStateLabel(health.lifeState)}
        </StatusLabel>

        {health.consciousness !== "conscious" && (
          <StatusLabel tone="warning">
            {formatStateLabel(health.consciousness)}
          </StatusLabel>
        )}

        {combatant.posture === "prone" && (
          <StatusLabel tone="warning">
            Prone
          </StatusLabel>
        )}
      </div>
    </button>
  );
}
