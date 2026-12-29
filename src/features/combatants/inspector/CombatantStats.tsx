
import { Activity } from "lucide-react";

import type {
  CombatantInstance,
} from "../../../domain/models";

import {
  getInspectorStats,
} from "./inspector-data";

import {
  InspectorSection,
} from "./InspectorSection";

export interface CombatantStatsProps {
  combatant: CombatantInstance;
}

export function CombatantStats({
  combatant,
}: CombatantStatsProps) {
  const stats =
    getInspectorStats(combatant);

  return (
    <InspectorSection
      title="Statistics"
      icon={<Activity size={14} />}
      defaultOpen
    >
      <div className="grid grid-cols-5 gap-1">
        {stats.map((stat) => (
          <div
            key={stat.key}
            title={`${stat.label}: base ${stat.base}, effective ${stat.effective}`}
            className={[
              "flex min-w-0 flex-col",

              "items-center justify-center",

              "rounded-tactical border",

              "border-fnf-border",

              "bg-fnf-elevated px-1 py-2",
            ].join(" ")}
          >
            <span className="font-data text-[9px] text-fnf-muted">
              {stat.key}
            </span>

            <span
              className={[
                "font-tactical text-2xl",

                "font-bold leading-tight",

                stat.difference < 0
                  ? "text-fnf-danger"
                  : stat.difference > 0
                    ? "text-fnf-success"
                    : "text-fnf-text",
              ].join(" ")}
            >
              {stat.effective}
            </span>

            {stat.difference !== 0 && (
              <span className="font-data text-[9px] text-fnf-muted">
                Base {stat.base}
              </span>
            )}
          </div>
        ))}
      </div>

      <p className="text-[10px] text-fnf-muted">
        Includes worn armor, recorded Humanity and STAT modifiers.
      </p>
    </InspectorSection>
  );
}
