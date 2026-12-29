import { getWoundSummary } from "../../../domain/rules";
import { formatStateLabel } from "../presentation";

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

  const wound = getWoundSummary(health);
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

      <p className="text-[11px] text-fnf-muted">
        {formatStateLabel(wound.state)} · Serious below {wound.seriousThreshold} HP
        <br />Death Save penalty · Base {health.deathSave.basePenalty} + accumulated {health.deathSave.accumulatedPenalty}
        <br />{health.lifeState} · {health.consciousness}
        {health.stabilization.unconsciousUntilElapsedSeconds !== undefined &&
          " · until " + health.stabilization.unconsciousUntilElapsedSeconds + " s"}
        {health.lifeState === "alive" && health.hitPoints.current < wound.seriousThreshold &&
          <span className="block text-fnf-warning">Actions {health.hitPoints.current < 1 ? "−4" : "−2"} · Core p. 186</span>}
        {humanity && humanity.current < 0 && (
          <span className="block text-fnf-warning">Review negative Humanity manually (Core p. 80).</span>
        )}
      </p>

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
