// (Home 46) A container ship's trip as a place on the water. The rules count the gold made of it, 0 to 1 (`realm.trip`), and she is
// where that share of the trip has brought her: at the quay under the cranes as it ends, away to the far lands and back between.
// Nothing here keeps time, so her drawing and her pay cannot part. Owner: Home. Pure.

/** Shares of a trip: she casts off by `off`, is alongside again by `in`, and the cranes work till near its end. */
export const TRIP = { off: 0.04, in: 0.71, lastLift: 0.93, reload: 0.4 } as const;
/** The share of her way she takes to gather way, and to lose it. */
const EASE = 0.1;
/** Waiting for her turn (below 0): how far short of the quay she lies, and when she comes in. */
const WAIT = { short: 30, from: 0.16, by: 0.03 } as const;

/** Along a way of `length`, how far she is at `k` of her trip. */
export function alongAt(k: number, length: number): number {
  if (k < 0) {
    const u = Math.max(0, Math.min(1, (k + WAIT.from) / (WAIT.from - WAIT.by)));
    return length - Math.min(WAIT.short, length / 3) * (1 - u * u * (3 - 2 * u));
  }
  const u = (k - TRIP.off) / (TRIP.in - TRIP.off);
  if (u <= 0) return 0;
  if (u >= 1) return length;
  const a = EASE, whole = 1 - a;
  const d = u < a ? (u * u) / (2 * a) : u > 1 - a ? whole - ((1 - u) * (1 - u)) / (2 * a) : u - a / 2;
  return (d / whole) * length;
}

/** She lies at the quay, still. */
export const alongside = (k: number): boolean => k >= TRIP.in || (k >= 0 && k <= TRIP.off) || (k < 0 && k > -WAIT.by);
