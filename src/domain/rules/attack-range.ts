// Core p. 173, single shots only. Inclusive whole m/yd bands.
export const RANGE_BANDS = [
  [0, 6], [7, 12], [13, 25], [26, 50], [51, 100], [101, 200], [201, 400], [401, 800],
] as const;

export function rangeDV(row: readonly (number | null)[], distance: number): number | null {
  if (!Number.isSafeInteger(distance) || distance < 0) {
    throw new RangeError("Use a nonnegative whole distance in m/yd.");
  }
  const band = RANGE_BANDS.findIndex(([, max]) => distance <= max);
  return band < 0 ? null : row[band];
}
