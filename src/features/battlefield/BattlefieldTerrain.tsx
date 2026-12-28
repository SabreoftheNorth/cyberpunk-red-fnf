
import { Group, Rect } from "react-konva";

import { BASE_CELL_PIXELS } from "./camera";

import type {
  TerrainCellPresentation,
} from "./battlefield-presentation";

interface BattlefieldTerrainProps {
  cells: readonly TerrainCellPresentation[];
}

export function BattlefieldTerrain({
  cells,
}: BattlefieldTerrainProps) {
  return (
    <Group listening={false}>
      {cells.map((cell) => (
        <Rect
          key={`${cell.position.x},${cell.position.y}`}
          x={cell.position.x * BASE_CELL_PIXELS}
          y={cell.position.y * BASE_CELL_PIXELS}
          width={BASE_CELL_PIXELS}
          height={BASE_CELL_PIXELS}
          fill={cell.color}
        />
      ))}
    </Group>
  );
}
