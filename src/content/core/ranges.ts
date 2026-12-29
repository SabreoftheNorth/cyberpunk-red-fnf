import { RANGE_BANDS, rangeDV } from "../../domain/rules/attack-range";
export { RANGE_BANDS };

// Core p. 173.
type RangeRow = readonly (number | null)[] & { length: typeof RANGE_BANDS.length };
export const SINGLE_SHOT_DVS = {
  pistol: [13, 15, 20, 25, 30, 30, null, null],
  smg: [15, 13, 15, 20, 25, 25, 30, null],
  "shotgun-slug": [13, 15, 20, 25, 30, 35, null, null],
  "assault-rifle": [17, 16, 15, 13, 15, 20, 25, 30],
  "sniper-rifle": [30, 25, 25, 20, 15, 16, 17, 20],
} as const satisfies Record<string, RangeRow>;

export type SingleShotTable = keyof typeof SINGLE_SHOT_DVS;

export function singleShotDV(table: SingleShotTable, distance: number): number | null {
  return rangeDV(SINGLE_SHOT_DVS[table], distance);
}
