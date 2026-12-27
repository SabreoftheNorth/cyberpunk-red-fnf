
import { HeartPulse } from "lucide-react";

import type {
  CombatantInstance,
} from "../../../domain/models";

import {
  Meter,
} from "../../../components/ui";

import {
  getCombatantHealthTone,
} from "../presentation";

import {
  InspectorSection,
} from "./InspectorSection";

export interface CombatantResourcesProps {
  combatant: CombatantInstance;
}

export function CombatantResources({
  combatant,
}: CombatantResourcesProps) {
  const {
    health,
    luck,
    humanity,
  } = combatant;

  return (
    <InspectorSection
      title="Resources"
      icon={<HeartPulse size={14} />}
      defaultOpen
    >
      <Meter
        label="Hit Points"
        value={health.hitPoints.current}
        maximum={health.hitPoints.maximum}
        tone={getCombatantHealthTone(combatant)}
      />

      {luck.available ? (
        luck.maximum > 0 ? (
          <Meter
            label="LUCK"
            value={luck.remaining}
            maximum={luck.maximum}
            tone="primary"
          />
        ) : (
          <div className="flex justify-between text-xs">
            <span className="text-fnf-muted">
              LUCK
            </span>

            <span className="font-data">
              0 / 0
            </span>
          </div>
        )
      ) : (
        <div className="flex justify-between text-xs">
          <span className="text-fnf-muted">
            LUCK
          </span>

          <span className="font-data text-fnf-muted">
            Unavailable
          </span>
        </div>
      )}

      {humanity !== null ? (
        humanity.maximum > 0 ? (
          <Meter
            label="Humanity"
            value={humanity.current}
            maximum={humanity.maximum}
            tone="neutral"
          />
        ) : (
          <div className="flex justify-between text-xs">
            <span className="text-fnf-muted">
              Humanity
            </span>

            <span className="font-data">
              {humanity.current} / {humanity.maximum}
            </span>
          </div>
        )
      ) : (
        <div className="flex justify-between text-xs">
          <span className="text-fnf-muted">
            Humanity
          </span>

          <span className="font-data text-fnf-muted">
            Not recorded
          </span>
        </div>
      )}

      <div className="flex justify-between border-t border-fnf-border pt-2 text-[10px]">
        <span className="text-fnf-muted">
          Stabilization
        </span>

        <span className="font-data">
          {health.stabilization.stabilized
            ? "Stabilized"
            : "Not stabilized"}
        </span>
      </div>
    </InspectorSection>
  );
}
