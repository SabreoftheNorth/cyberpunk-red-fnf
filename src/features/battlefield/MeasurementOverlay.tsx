
import { Group, Line, Rect, Circle } from "react-konva";

import type { GridPosition } from "../../domain/models";

import type { MeasurementResult } from "./measurement";

import {
  BASE_CELL_PIXELS,
  gridToWorld,
  gridToWorldCenter,
} from "./camera";

interface MeasurementOverlayProps {
  origin: GridPosition | null;
  destination: GridPosition | null;
  result: MeasurementResult | null;
  locked: boolean;
}

export function MeasurementOverlay({
  origin,
  destination,
  result,
  locked,
}: MeasurementOverlayProps) {
  if (!origin) return null;

  const start = gridToWorldCenter(origin);
  const end = destination
    ? gridToWorldCenter(destination)
    : null;

  const route =
    result?.type === "path" && result.result.found
      ? result.result.path.positions
      : null;

  const blocked =
    result?.type === "line-of-sight"
      ? result.visibility.blocked || result.attack.blocked
      : result?.type === "path"
        ? !result.result.found
        : false;

  const color = blocked
    ? "#e56b65"
    : result?.type === "distance"
      ? "#e8bd59"
      : result?.type === "line-of-sight"
        ? "#70c997"
        : "#39c6d6";

  const points = route
    ? route.flatMap((position) => {
        const point = gridToWorldCenter(position);
        return [point.x, point.y];
      })
    : end
      ? [start.x, start.y, end.x, end.y]
      : [];

  const obstructionElements =
    result?.type === "line-of-sight"
      ? [
          ...result.visibility.hits,
          ...result.attack.hits,
        ].map((hit) => hit.element)
      : [];

  return (
    <Group listening={false}>
      {route?.map((position, index) => {
        const point = gridToWorld(position);

        return (
          <Rect
            key={`route-${index}`}
            x={point.x + 1}
            y={point.y + 1}
            width={BASE_CELL_PIXELS - 2}
            height={BASE_CELL_PIXELS - 2}
            fill="#39c6d6"
            opacity={0.18}
            stroke="#39c6d6"
            strokeWidth={1}
          />
        );
      })}

      {obstructionElements.map((element, index) => {
        if (element.type === "cell") {
          const point = gridToWorld(element.position);

          return (
            <Rect
              key={`hit-${index}`}
              x={point.x + 2}
              y={point.y + 2}
              width={BASE_CELL_PIXELS - 4}
              height={BASE_CELL_PIXELS - 4}
              stroke="#e56b65"
              strokeWidth={2}
              fill="#e56b65"
              opacity={0.45}
            />
          );
        }

        const from = gridToWorldCenter(element.edge.from);
        const to = gridToWorldCenter(element.edge.to);

        const middleX = (from.x + to.x) / 2;
        const middleY = (from.y + to.y) / 2;
        const half = BASE_CELL_PIXELS / 2;

        const edgePoints =
          from.x !== to.x
            ? [middleX, middleY - half, middleX, middleY + half]
            : [middleX - half, middleY, middleX + half, middleY];

        return (
          <Line
            key={`hit-${index}`}
            points={edgePoints}
            stroke="#e56b65"
            strokeWidth={4}
          />
        );
      })}

      {points.length >= 4 && (
        <Line
          points={points}
          stroke={color}
          strokeWidth={2.5}
          dash={locked ? [] : [7, 5]}
          lineCap="round"
          lineJoin="round"
        />
      )}

      <Circle
        x={start.x}
        y={start.y}
        radius={BASE_CELL_PIXELS * 0.35}
        stroke="#39c6d6"
        strokeWidth={2}
      />

      {end && (
        <Circle
          x={end.x}
          y={end.y}
          radius={BASE_CELL_PIXELS * 0.35}
          stroke={color}
          strokeWidth={locked ? 3 : 1.5}
        />
      )}
    </Group>
  );
}
