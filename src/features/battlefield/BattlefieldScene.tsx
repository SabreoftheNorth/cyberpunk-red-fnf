
import { useMemo } from "react";
import { Group } from "react-konva";

import type {
  Encounter,
  GridPosition,
} from "../../domain/models";

import type {
  FactionPresentationMap,
} from "../combatants/presentation";

import { useUIStore } from "../../stores/ui-store";

import {
  getTerrainCells,
  getObjectCells,
  getCombatantTokens,
} from "./battlefield-presentation";

import type {
  BattlefieldCatalog,
} from "./battlefield-presentation";

import { BattlefieldTerrain } from "./BattlefieldTerrain";
import { BattlefieldObjects } from "./BattlefieldObjects";
import { BattlefieldTokens } from "./BattlefieldTokens";
import { BattlefieldGrid } from "./BattlefieldGrid";
import { useEncounterStore } from "../../stores/encounter-store";
import { useEditorStore } from "../../stores/editor-store";

interface BattlefieldSceneProps {
  moving?: boolean;
  encounter: Encounter;
  catalog: BattlefieldCatalog;
  factions: FactionPresentationMap;
  hoveredCell: GridPosition | null;
}

export function BattlefieldScene({
  moving,
  encounter,
  catalog,
  factions,
  hoveredCell,
}: BattlefieldSceneProps) {
  const camera = useUIStore(
    (state) => state.battlefield.camera,
  );

  const showGrid = useUIStore(
    (state) => state.battlefield.showGrid,
  );

  const showCoordinates = useUIStore(
    (state) => state.battlefield.showCoordinates,
  );

  const tool = useUIStore(
    (state) => state.battlefield.viewportTool,
  );

  const selectedCombatantId = useUIStore(
    (state) => state.selection.selectedCombatantId,
  );

  const selectCombatant = useUIStore(
    (state) => state.selectCombatant,
  );

  const battlefield = encounter.battlefield;

  const activeCombatantId =
    encounter.combat.initiative.activeCombatantId;

  const terrainCells = useMemo(
    () => getTerrainCells(battlefield, catalog),
    [battlefield, catalog],
  );

  const objectCells = useMemo(
    () => getObjectCells(battlefield, catalog),
    [battlefield, catalog],
  );

  const tokens = useMemo(
    () =>
      getCombatantTokens(
        encounter.combatants,
        factions,
        selectedCombatantId,
        activeCombatantId,
      ),
    [
      encounter.combatants,
      factions,
      selectedCombatantId,
      activeCombatantId,
    ],
  );

  const workspaceMode = useEncounterStore(
  (state) => state.mode,
  );

  const editorTool = useEditorStore(
    (state) => state.tool,
  );

  return (
    <Group
      x={camera.x}
      y={camera.y}
      scaleX={camera.zoom}
      scaleY={camera.zoom}
    >
      <BattlefieldTerrain cells={terrainCells} />

      <BattlefieldGrid
        dimensions={battlefield.grid.dimensions}
        hoveredCell={hoveredCell}
        zoom={camera.zoom}
        showGrid={showGrid}
        showCoordinates={showCoordinates}
      />

      <BattlefieldObjects
        cells={objectCells}
        zoom={camera.zoom}
      />

      <BattlefieldTokens
        tokens={tokens}
        zoom={camera.zoom}
        selectable={
          !moving && tool === "inspect" &&
          (
            workspaceMode === "combat" ||
            editorTool === "inspect"
          )
        }
        onSelect={selectCombatant}
      />
    </Group>
  );
}
