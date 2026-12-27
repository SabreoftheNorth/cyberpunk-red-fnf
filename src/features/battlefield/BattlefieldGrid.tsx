
import {
  Group,
  Line,
  Rect,
  Text,
} from "react-konva";

import type {
  GridDimensions,
  GridPosition,
} from "../../domain/models";

import {
  BASE_CELL_PIXELS,
  getBattlefieldPixelSize,
  gridToWorld,
} from "./camera";

export interface BattlefieldGridProps {
  dimensions: GridDimensions;

  hoveredCell: GridPosition | null;

  zoom: number;

  showGrid: boolean;

  showCoordinates: boolean;
}

const GRID_COLORS = {
  background: "#0d151d",

  line: "#293b48",

  majorLine: "#3c5361",

  boundary: "#8295a5",

  coordinate: "#8295a5",

  hoverFill: "rgba(57, 198, 214, 0.15)",

  hoverStroke: "#39c6d6",
};

export function BattlefieldGrid({
  dimensions,
  hoveredCell,
  zoom,
  showGrid,
  showCoordinates,
}: BattlefieldGridProps) {
  const { width, height } =
    getBattlefieldPixelSize(dimensions);

  const hoverOrigin =
    hoveredCell === null
      ? null
      : gridToWorld(hoveredCell);

  const renderCoordinates =
    showCoordinates && zoom >= 0.6;

  return (
    <Group listening={false}>
      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill={GRID_COLORS.background}
      />

      {showGrid &&
        Array.from(
          { length: dimensions.columns + 1 },
          (_, column) => {
            const x =
              column * BASE_CELL_PIXELS;

            const major = column % 5 === 0;

            return (
              <Line
                key={`column-${column}`}
                points={[x, 0, x, height]}
                stroke={
                  major
                    ? GRID_COLORS.majorLine
                    : GRID_COLORS.line
                }
                strokeWidth={major ? 1.2 : 0.6}
                strokeScaleEnabled={false}
              />
            );
          },
        )}

      {showGrid &&
        Array.from(
          { length: dimensions.rows + 1 },
          (_, row) => {
            const y =
              row * BASE_CELL_PIXELS;

            const major = row % 5 === 0;

            return (
              <Line
                key={`row-${row}`}
                points={[0, y, width, y]}
                stroke={
                  major
                    ? GRID_COLORS.majorLine
                    : GRID_COLORS.line
                }
                strokeWidth={major ? 1.2 : 0.6}
                strokeScaleEnabled={false}
              />
            );
          },
        )}

      {renderCoordinates &&
        Array.from(
          { length: dimensions.columns },
          (_, column) => (
            <Text
              key={`column-label-${column}`}
              x={column * BASE_CELL_PIXELS}
              y={-20}
              width={BASE_CELL_PIXELS}
              text={String(column)}
              align="center"
              fontSize={11}
              fontFamily="JetBrains Mono, monospace"
              fill={GRID_COLORS.coordinate}
            />
          ),
        )}

      {renderCoordinates &&
        Array.from(
          { length: dimensions.rows },
          (_, row) => (
            <Text
              key={`row-label-${row}`}
              x={-30}
              y={
                row * BASE_CELL_PIXELS +
                BASE_CELL_PIXELS / 2 -
                6
              }
              width={20}
              text={String(row)}
              align="right"
              fontSize={11}
              fontFamily="JetBrains Mono, monospace"
              fill={GRID_COLORS.coordinate}
            />
          ),
        )}

      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        stroke={GRID_COLORS.boundary}
        strokeWidth={1.2}
        strokeScaleEnabled={false}
      />

      {hoverOrigin !== null && (
        <Rect
          x={hoverOrigin.x}
          y={hoverOrigin.y}
          width={BASE_CELL_PIXELS}
          height={BASE_CELL_PIXELS}
          fill={GRID_COLORS.hoverFill}
          stroke={GRID_COLORS.hoverStroke}
          strokeWidth={1.5}
          strokeScaleEnabled={false}
        />
      )}
    </Group>
  );
}
