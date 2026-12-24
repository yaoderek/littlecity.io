// (Slice 04; Sea 24) Where a shipyard fits near home, so the guide can lie its first part's squares on the ground as
// a pale ghost: the slip of four Docks, two by two, out from the shore, at a place where every tier it grows by
// fits too (src/empire/lights/sea/yard.ts `yardLayout`: the small house behind the slip, the slip run out to six,
// the dock along the shore beside its head, the tall house behind that), so that each tier can be built onto it
// where it stands. Pure: the ground comes in as functions, the plan goes out as columns. Owner: Sea.
//
// The slip runs straight out from a shore with open water past its end (room for the ship it launches to leave);
// no dock beside it, and nothing beside it past its first two rows. The plan nearest `from` wins, the more open
// water ahead first among near ones. The guide keeps a plan while she builds along it (./index.ts); a new plan
// never takes in a Dock already standing (her pier's would stop being a pier).
// Once a yard stands, its next tier's squares are the rules' (`Yard.grow`): ./index.ts.

import { PART_OF, YARD_PARTS, yardLayout, type YardPart } from '@/empire/lights/sea/yard';

export { PART_OF, YARD_PARTS, type YardPart };

export interface YardGround {
  /** Open water at the sea's level here. */
  water(x: number, z: number): boolean;
  /** The ground's level here (0: the sea's). */
  level(x: number, z: number): number;
  /** Nothing stands in this column. */
  free(x: number, z: number): boolean;
  /** A piece of this kind may be set here by her (in her light, her land, the game's own test). */
  may(x: number, z: number, kind: 'dock' | 'house'): boolean;
  /** A Dock of hers stands here (at the sea's level). */
  dock(x: number, z: number): boolean;
}

export interface YardPlan {
  /** Each part's columns, and the ground's level its houses stand on (0 for the docks). */
  parts: Record<YardPart, { cols: { x: number; z: number }[]; y: number }>;
  /** The slip's way out to sea. */
  dx: number;
  dz: number;
}

const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Open water past the long slip's end, rows, for her ship to leave by. */
const AHEAD = 4;
/** The long slip's length. */
const LONG = 6;

/** The nearest yard that fits within `reach` columns of `from`, or null. */
export function planYard(g: YardGround, from: { x: number; z: number }, reach = 22): YardPlan | null {
  let best: YardPlan | null = null, bestScore = Infinity;
  const fx = Math.floor(from.x), fz = Math.floor(from.z);
  const land = (x: number, z: number): boolean => !g.water(x, z);
  // (Free water she may build on: never her pier's Docks, which would stop being her pier.)
  const dockOk = (x: number, z: number): boolean => g.water(x, z) && g.free(x, z) && !g.dock(x, z) && g.may(x, z, 'dock');
  /** A 2 × 2 house on level, free land she may build on: its ground's level, or −1. */
  const houseAt = (cols: readonly { x: number; z: number }[]): number => {
    let y = -1;
    for (const c of cols) {
      const h = g.level(c.x, c.z);
      if (g.water(c.x, c.z) || !g.free(c.x, c.z) || !g.may(c.x, c.z, 'house') || (y >= 0 && h !== y)) return -1;
      y = h;
    }
    return y;
  };
  for (let z = fz - reach; z <= fz + reach; z++)
    for (let x = fx - reach; x <= fx + reach; x++) {
      if (!g.water(x, z)) continue;
      for (const [dx, dz] of DIRS)
        for (const across of [1, -1] as const) {
          // The slip: (x, z) its land end's first column, the second across it at (x + ax, z + az).
          const ax = -dz * across, az = dx * across;
          if (!land(x - dx, z - dz) || !land(x + ax - dx, z + az - dz)) continue;
          const at = (i: number, k: number) => ({ x: x + dx * i + ax * k, z: z + dz * i + az * k });
          for (const side of [1, -1] as const) {
            const l = yardLayout(x, z, dx, dz, ax, az, side);
            if (![...l.slip, ...l.long, ...l.quay].every((c) => dockOk(c.x, c.z))) continue;
            // Beside the slip: on its far side no dock at all, and only water past its first two rows; on the
            // quay's side only water past them (the quay touches its first two).
            const far = side > 0 ? -1 : 2, near = side > 0 ? 2 : -1;
            let ok = true;
            for (let i = 0; i < LONG && ok; i++) {
              const f = at(i, far), n = at(i, near);
              if (g.dock(f.x, f.z) || (i >= 2 && (!g.water(f.x, f.z) || !g.water(n.x, n.z) || g.dock(n.x, n.z)))) ok = false;
            }
            // Land behind the quay's every column.
            for (const k of side > 0 ? [2, 3, 4, 5] : [-1, -2, -3, -4]) if (ok && !land(at(-1, k).x, at(-1, k).z)) ok = false;
            if (!ok) continue;
            const shed = houseAt(l.shed), loft = houseAt(l.loft);
            if (shed < 0 || loft < 0) continue;
            let ahead = 0;
            for (let i = LONG; i < LONG + AHEAD + 4; i++) {
              if (![-1, 0, 1, 2].every((k) => g.water(at(i, k).x, at(i, k).z) && !g.dock(at(i, k).x, at(i, k).z))) break;
              ahead++;
            }
            if (ahead < AHEAD) continue;
            const mid = l.slip[0]!;
            const score = Math.hypot(mid.x - from.x, mid.z - from.z) - ahead * 0.5;
            if (score < bestScore) {
              bestScore = score;
              best = {
                parts: { slip: { cols: l.slip, y: 0 }, shed: { cols: l.shed, y: shed }, long: { cols: l.long, y: 0 }, quay: { cols: l.quay, y: 0 }, loft: { cols: l.loft, y: loft }, works: { cols: [], y: 0 } },
                dx,
                dz,
              };
            }
          }
        }
    }
  return best;
}

/** The first part of a plan not yet standing (`built(part, cols)`), or null: all are. */
export function nextPart(plan: YardPlan, built: (part: YardPart, cols: readonly { x: number; z: number }[]) => boolean): YardPart | null {
  return YARD_PARTS.find((p) => !built(p, plan.parts[p].cols)) ?? null;
}
