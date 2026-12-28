
import {
  Group,
  Rect,
  Line,
  Text,
} from "react-konva";

import { BASE_CELL_PIXELS } from "./camera";

import type {
  ObjectCellPresentation,
} from "./battlefield-presentation";

interface BattlefieldObjectsProps {
  cells: readonly ObjectCellPresentation[];
  zoom: number;
}

export function BattlefieldObjects({
  cells,
  zoom,
}: BattlefieldObjectsProps) {
  const size = BASE_CELL_PIXELS;

  return (
    <Group listening={false}>
      {cells.map((cell) => {
        const isWall = cell.category === "wall";
        const isContainer =
          cell.category === "container";

        const inset = isWall ? 0 : 3;

        const hpRatio =
          cell.currentHP !== null &&
          cell.maximumHP !== null &&
          cell.maximumHP > 0
            ? Math.max(
                0,
                Math.min(
                  1,
                  cell.currentHP / cell.maximumHP,
                ),
              )
            : null;

        return (
          <Group
            key={cell.id}
            x={cell.position.x * size}
            y={cell.position.y * size}
            opacity={cell.destroyed ? 0.25 : 1}
          >
            <Rect
              x={inset}
              y={inset}
              width={size - inset * 2}
              height={size - inset * 2}
              fill={cell.color}
              stroke="#94a3b8"
              strokeWidth={1}
              strokeScaleEnabled={false}
              cornerRadius={isWall ? 0 : 2}
              dash={cell.destroyed ? [4, 3] : undefined}
            />

            {isWall && (
              <>
                <Line
                  points={[
                    0, size / 2,
                    size, size / 2,
                  ]}
                  stroke="#0d151d"
                  opacity={0.45}
                />

                <Line
                  points={[
                    size / 2, 0,
                    size / 2, size / 2,
                  ]}
                  stroke="#0d151d"
                  opacity={0.45}
                />
              </>
            )}

            {isContainer && (
              <>
                <Line
                  points={[
                    6, 6,
                    size - 6, size - 6,
                  ]}
                  stroke="#c4a275"
                  opacity={0.65}
                />

                <Line
                  points={[
                    size - 6, 6,
                    6, size - 6,
                  ]}
                  stroke="#c4a275"
                  opacity={0.65}
                />
              </>
            )}

            {hpRatio !== null && (
              <>
                <Rect
                  x={4}
                  y={size - 7}
                  width={size - 8}
                  height={3}
                  fill="#090d12"
                />

                <Rect
                  x={4}
                  y={size - 7}
                  width={(size - 8) * hpRatio}
                  height={3}
                  fill={
                    hpRatio > 0.5
                      ? "#70c997"
                      : "#e56b65"
                  }
                />
              </>
            )}

            {zoom >= 0.85 &&
              cell.currentHP !== null && (
                <Text
                  x={0}
                  y={size / 2 - 5}
                  width={size}
                  align="center"
                  text={String(cell.currentHP)}
                  fontSize={10}
                  fontStyle="bold"
                  fill="#ffffff"
                />
              )}
          </Group>
        );
      })}
    </Group>
  );
}
