// Core p. 173, single shots only. Inclusive whole m/yd bands.
export const RANGE_BANDS = [
  [0, 6], [7, 12], [13, 25], [26, 50], [51, 100], [101, 200], [201, 400], [401, 800],
] as const;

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
  if (!Number.isSafeInteger(distance) || distance < 0) {
    throw new RangeError("Use a nonnegative whole distance in m/yd.");
  }
  const band = RANGE_BANDS.findIndex(([, max]) => distance <= max);
  return band < 0 ? null : SINGLE_SHOT_DVS[table][band];
}
