import { createSpatialIndex, getSpatialCell, gridPositionKey, findMovementPath, type SpatialCatalog } from "../geometry";
import type { Encounter, GridPosition, MoveActionBudget } from "../models";
import { core, participant, requireValid, type CommandContext, type TurnCommand } from "./contracts";

export function remaining(budget: MoveActionBudget | null) {
  return budget && !budget.closed ? budget.grantedSquares - budget.spentSquares : 0;
}

// Core pp. 127, 168–169. Ordinary movement only. Require whole squares,
// respect the map's movement channel and keep the existing corner policy.
export function movementPreview(encounter: Encounter, catalog: SpatialCatalog,
  destination: GridPosition, budget: "standard" | "run") {
  const turn = encounter.combat.currentTurn;
  requireValid(encounter.status === "active" && turn, "Movement requires an active turn.");
  const actor = participant(encounter, turn.combatantId);
  requireValid(actor.posture === "standing", "Get Up before moving.");
  const allowance = remaining(turn.movement[budget]);
  requireValid(allowance > 0, "No movement remains in this allowance.");
  const route = movementRoute(encounter, catalog, actor.id, destination);
  return { ...route, allowance, fits: route.cost <= allowance };
}

// Also used by recovery on the battlefield as it stood before each segment.
export function movementRoute(encounter: Encounter, catalog: SpatialCatalog,
  actorId: string, destination: GridPosition) {
  const actor = participant(encounter,actorId);
  const origin = actor.position!;
  const index = createSpatialIndex(encounter, catalog);
  const elevation = getSpatialCell(index, origin)?.elevation;
  const hazards = new Set(encounter.battlefield.terrain.tiles.filter(t => t.additionalHazards?.length)
    .map(t => gridPositionKey(t.position)));
  const terrain = new Map(catalog.terrain.map(t => [t.id, t]));
  // Filter unsupported cells on this private index so a normal detour can
  // still be found. Special movement and hazards require future adjudication.
  for (const cell of index.cells.values()) {
    if (cell.movementType !== "normal" || cell.movementCost < 1 || !Number.isSafeInteger(cell.movementCost) ||
      cell.elevation !== elevation || hazards.has(gridPositionKey(cell.position)) || terrain.get(cell.terrainDefinitionId)?.hazards.length) {
      cell.blocking = { ...cell.blocking, blocksMovement: true };
    }
  }
  const result = findMovementPath(index, origin, destination, {
    ignoredCombatantId: actor.id, preventCornerCutting: true, blockOccupiedCells: true,
  });
  requireValid(result.found, "No supported route. Check obstacles, occupancy, terrain and grid bounds.");
  requireValid(result.steps > 0, "Choose a different square.");
  const cost = result.path.movementCost;
  requireValid(Number.isSafeInteger(cost) && cost > 0, "Unsupported movement cost.");
  return { origin, destination, result, cost };
}

export function move(ctx: CommandContext, command: Extract<TurnCommand, { type: "move" }>) {
  const { destination, actorId, budget } = command;
  // Never accept a client path, cost or remaining allowance.
  const plan = movementPreview(ctx.encounter, ctx.catalog, destination, budget);
  requireValid(plan.fits, "Route exceeds remaining " + budget + " movement.");
  const pool = ctx.encounter.combat.currentTurn!.movement[budget]!;
  pool.spentSquares += plan.cost;
  pool.started = true;
  pool.closed = pool.grantedSquares === pool.spentSquares;
  participant(ctx.encounter, actorId).position = destination;
  ctx.emit("movement.resolved", { result: {
    id: ctx.generateId(), combatantId: actorId, origin: plan.origin, destination, path: plan.result.path,
    movementBudget: budget, movementSpent: plan.cost, movementRemaining: remaining(pool),
    ruleReferences: core([127, 168, 169]),
  } }, [127, 168, 169], actorId, "player");
}
