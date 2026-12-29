import { useMemo, useState } from "react";
import { WORKSPACE_CONTENT } from "../../content/catalog";
import { movementPreview } from "../../domain/combat/movement";
import type { Encounter, GridPosition } from "../../domain/models";
import { useEncounterStore } from "../../stores/encounter-store";
import { useUIStore } from "../../stores/ui-store";

type Pool = "standard" | "run";
type Draft = { revision: number; budget: Pool; destination?: GridPosition };

export function useMovementPlan(encounter: Encounter) {
  const revision = useEncounterStore(s => s.revision);
  const dispatch = useEncounterStore(s => s.dispatchCombat);
  const inspect = useUIStore(s => s.setViewportTool);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const active = draft?.revision === revision ? draft : null;
  function begin(budget: Pool) {
    inspect("inspect");
    setError("");
    setDraft({ revision, budget });
  }
  const preview = useMemo(() => {
    if (!active?.destination) return null;
    try {
      return movementPreview(encounter, WORKSPACE_CONTENT, active.destination, active.budget);
    } catch (cause) {
      return cause instanceof Error ? cause.message : "Cannot plot this route.";
    }
  }, [encounter, active]);
  const route = typeof preview === "string" ? null : preview;
  function commit() {
    const turn = encounter.combat.currentTurn;
    if (!turn || !active?.destination || !route?.fits) return;
    const receipt = dispatch(active.revision, { type: "move", turnId: turn.id, actorId: turn.combatantId,
      budget: active.budget, destination: active.destination });
    if (receipt.accepted) setDraft(null);
    else setError(receipt.message);
  }
  return {
    begin, active, route, commit, error: error || (typeof preview === "string" ? preview : ""),
    cancel: () => setDraft(null),
    choose: (destination: GridPosition) => {
      if (active) { setError(""); setDraft({ ...active, destination }); }
    },
  };
}

export type MovementPlan = ReturnType<typeof useMovementPlan>;
