
import {
  Group,
  Circle,
  Rect,
  Text,
  Line,
} from "react-konva";

import { BASE_CELL_PIXELS } from "./camera";

import type {
  CombatantId,
} from "../../domain/models";

import type {
  TokenPresentation,
} from "./battlefield-presentation";

interface BattlefieldTokensProps {
  tokens: readonly TokenPresentation[];
  zoom: number;
  selectable: boolean;
  onSelect: (id: CombatantId) => void;
}

export function BattlefieldTokens({
  tokens,
  zoom,
  selectable,
  onSelect,
}: BattlefieldTokensProps) {
  const size = BASE_CELL_PIXELS;
  const center = size / 2;

  return (
    <Group listening={selectable}>
      {tokens.map((token) => {
        const hpRatio =
          token.maximumHP > 0
            ? Math.max(
                0,
                Math.min(
                  1,
                  token.currentHP / token.maximumHP,
                ),
              )
            : 0;

        return (
          <Group
            key={token.id}
            x={token.position.x * size}
            y={token.position.y * size}
            opacity={token.dead ? 0.5 : 1}
            onClick={(event) => {
              if (
                selectable &&
                event.evt.button === 0
              ) {
                onSelect(token.id);
              }
            }}
            onTap={() => {
              if (selectable) {
                onSelect(token.id);
              }
            }}
          >
            {token.active && (
              <Circle
                x={center}
                y={center}
                radius={19}
                stroke="#e8bd59"
                strokeWidth={2}
                strokeScaleEnabled={false}
                listening={false}
              />
            )}

            {token.selected && (
              <Rect
                x={1}
                y={1}
                width={size - 2}
                height={size - 2}
                stroke="#39c6d6"
                strokeWidth={1.5}
                strokeScaleEnabled={false}
                cornerRadius={3}
                listening={false}
              />
            )}

            <Circle
              x={center}
              y={center}
              radius={14}
              fill="#111923"
              stroke={token.color}
              strokeWidth={2}
              strokeScaleEnabled={false}
            />

            <Text
              x={0}
              y={center - 6}
              width={size}
              align="center"
              text={token.initials}
              fontSize={12}
              fontStyle="bold"
              fill={token.color}
              listening={false}
            />

            <Rect
              x={7}
              y={size - 6}
              width={size - 14}
              height={3}
              fill="#090d12"
              listening={false}
            />

            <Rect
              x={7}
              y={size - 6}
              width={(size - 14) * hpRatio}
              height={3}
              fill={
                hpRatio === 1
                  ? "#70c997"
                  : hpRatio > 0
                    ? "#e8bd59"
                    : "#e56b65"
              }
              listening={false}
            />

            {token.prone && (
              <Text
                x={0}
                y={1}
                width={size}
                align="center"
                text="PRONE"
                fontSize={7}
                fill="#e8bd59"
                listening={false}
              />
            )}

            {token.dead && (
              <>
                <Line
                  points={[9, 9, size - 9, size - 9]}
                  stroke="#e56b65"
                  strokeWidth={2}
                  listening={false}
                />

                <Line
                  points={[size - 9, 9, 9, size - 9]}
                  stroke="#e56b65"
                  strokeWidth={2}
                  listening={false}
                />
              </>
            )}

            {zoom >= 0.9 && (
              <Text
                x={-size / 2}
                y={size + 2}
                width={size * 2}
                align="center"
                text={token.name}
                fontSize={9}
                fill="#e5e9ef"
                listening={false}
              />
            )}
          </Group>
        );
      })}
    </Group>
  );
}
