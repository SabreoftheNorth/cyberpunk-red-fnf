import { Button } from "../../components/ui";
import { remaining } from "../../domain/combat/movement";
import { RED_GRID_CELL_SIZE, type Encounter } from "../../domain/models";
import type { MovementPlan } from "./useMovementPlan";

export function MovementControls({ plan, encounter }: { plan: MovementPlan; encounter: Encounter }) {
  const { active, route } = plan;
  const turn = encounter.combat.currentTurn!;
  if (!active) return null;
  const dest = active.destination;
  return <div className="flex flex-wrap items-center gap-3 overflow-auto rounded-panel border border-fnf-friendly bg-fnf-surface px-4 py-2">
    <div role="group" aria-label="Movement allowance" className="flex gap-1">
      {(["standard", "run"] as const).map(pool => <Button key={pool} size="sm"
        variant={active.budget === pool ? "friendly" : "secondary"} aria-pressed={active.budget === pool}
        disabled={!remaining(turn.movement[pool])} onClick={() => plan.begin(pool)}>
        {pool} · {remaining(turn.movement[pool])} sq</Button>)}
    </div>
    <div aria-live="polite" className="mr-auto text-sm">
      <strong>{dest ? "Destination " + dest.x + ", " + dest.y : "Click a stopping square on the battlefield"}</strong>
      {route && <span className={route.fits ? "text-fnf-friendly" : "text-fnf-warning"}>
        {" · Cost " + route.cost + " / " + route.allowance + " sq · " + route.result.steps * RED_GRID_CELL_SIZE + " m/yd"}
        {!route.fits && " · Too far"}
      </span>}
      <p className={plan.error ? "text-xs text-fnf-warning" : "text-xs text-fnf-muted"}>
        {plan.error || "Commit one segment at a time. Mark event triggers at the stopping square."}
      </p>
    </div>
    <Button onClick={plan.cancel}>Cancel move</Button>
    <Button variant="friendly" disabled={!route?.fits} onClick={plan.commit}>Commit move</Button>
  </div>;
}
