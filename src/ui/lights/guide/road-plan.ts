// (Home 39) The mission's road: the fewest squares of Path that join a house to a building of hers that sells. Pure. Owner: Home.
import type { Col } from './earner-plan';

const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** The longest road the mission asks for (squares to lay). */
export const LONGEST = 11;

export interface RoadGround {
  level(x: number, z: number): number;
  /** She walks here on a road already. */
  road(x: number, z: number): boolean;
  /** A Path may be laid here: bare, hers, the game's own test. */
  may(x: number, z: number): boolean;
}
export interface Stands {
  cols: readonly Col[];
  y: number;
}

/** From beside any of `sellers` to beside any of `houses`, on one level: the squares still to lay, in order from the seller. Null: too far, or no way. */
export function planRoad(g: RoadGround, sellers: readonly Stands[], houses: readonly Stands[]): { cols: Col[]; y: number } | null {
  let best: { cols: Col[]; y: number } | null = null;
  const id = (x: number, z: number): string => `${x},${z}`;
  for (const s of sellers) {
    const doors = new Set(houses.filter((h) => h.y === s.y).flatMap((h) => h.cols.flatMap((c) => SIDES.map(([dx, dz]) => id(c.x + dx, c.z + dz)))));
    if (!doors.size) continue;
    // Squares by how many have to be laid to reach them (a road that lies there already costs nothing).
    const from = new Map<string, Col | null>(), rows: Col[][] = Array.from({ length: LONGEST + 2 }, () => []);
    const meet = (c: Col, by: Col | null, n: number): void => {
      if (from.has(id(c.x, c.z)) || g.level(c.x, c.z) !== s.y) return;
      const lies = g.road(c.x, c.z);
      if (!lies && !g.may(c.x, c.z)) return;
      const cost = n + (lies ? 0 : 1);
      if (cost > LONGEST || (best && cost >= best.cols.length)) return;
      from.set(id(c.x, c.z), by);
      rows[cost]!.push(c);
    };
    for (const c of s.cols) for (const [dx, dz] of SIDES) meet({ x: c.x + dx, z: c.z + dz }, null, 0);
    let end: Col | null = null;
    for (let n = 0; n < rows.length && !end; n++)
      for (let i = 0; i < rows[n]!.length && !end; i++) {
        const c = rows[n]![i]!;
        if (doors.has(id(c.x, c.z))) end = c;
        else for (const [dx, dz] of SIDES) meet({ x: c.x + dx, z: c.z + dz }, c, n);
      }
    if (!end) continue;
    const cols: Col[] = [];
    for (let c: Col | null = end; c; c = from.get(id(c.x, c.z)) ?? null) if (!g.road(c.x, c.z)) cols.unshift(c);
    if (cols.length && (!best || cols.length < best.cols.length)) best = { cols, y: s.y };
  }
  return best;
}
