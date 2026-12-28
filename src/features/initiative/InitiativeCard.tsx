
import type {
  CombatantId,
  CombatantInstance,
  InitiativeEntry,
} from "../../domain/models";

import {
  FACTION_TEXT_CLASSES,
  FACTION_BACKGROUND_CLASSES,
  getCombatantInitials,
  type FactionPresentation,
} from "../combatants/presentation";

export interface InitiativeCardProps {
  entry: InitiativeEntry;

  combatant: CombatantInstance;

  faction: FactionPresentation;

  position: number;

  active: boolean;

  selected: boolean;

  onSelect: (id: CombatantId) => void;
}

export function InitiativeCard({
  entry,
  combatant,
  faction,
  position,
  active,
  selected,
  onSelect,
}: InitiativeCardProps) {
  const name = combatant.identity.name;
  const score = !entry.initialRoll && !entry.initiativeValue ? "—" : entry.initiativeValue;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-current={active ? "step" : undefined}
      aria-label={`Select ${name}, initiative ${score}`}
      onClick={() => onSelect(combatant.id)}
      className={[
        "relative flex h-full w-36 shrink-0",

        "items-center gap-2 px-2 py-1",

        "rounded-tactical border text-left",

        "transition-colors duration-150",

        active
          ? "border-fnf-primary bg-fnf-primary-dim"
          : "border-fnf-border bg-fnf-inset hover:bg-fnf-hover",

        selected
          ? "ring-1 ring-inset ring-fnf-friendly"
          : "",

        entry.enabled
          ? ""
          : "opacity-50",
      ].join(" ")}
    >
      <div
        aria-hidden="true"
        className={[
          "flex size-8 shrink-0",

          "items-center justify-center",

          "rounded-tactical",

          "font-tactical text-sm font-bold",

          FACTION_TEXT_CLASSES[faction.tone],

          FACTION_BACKGROUND_CLASSES[faction.tone],
        ].join(" ")}
      >
        {getCombatantInitials(name)}
      </div>

      <div className="min-w-0 flex-1">
        <div
          title={name}
          className={[
            "truncate font-tactical",

            "text-xs font-bold uppercase",

            FACTION_TEXT_CLASSES[faction.tone],
          ].join(" ")}
        >
          {name}
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={[
              "font-data text-base leading-tight",

              active
                ? "text-fnf-primary"
                : "text-fnf-text",
            ].join(" ")}
          >
            {score}
          </span>

          <span className="font-data text-[9px] text-fnf-muted">
            #{position}
          </span>
        </div>

        <div
          className={[
            "truncate font-tactical",

            "text-[10px] font-bold uppercase",

            active
              ? "text-fnf-primary"
              : "text-fnf-muted",
          ].join(" ")}
        >
          {!entry.enabled
            ? "Inactive"
            : active
              ? "Active turn"
              : selected
                ? "Selected"
                : "In queue"}
        </div>
      </div>
    </button>
  );
}

