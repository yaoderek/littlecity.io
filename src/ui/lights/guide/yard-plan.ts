// (Slice 04) Where a four-part shipyard fits near home, so the guide can lie each part's squares on the ground as a
// pale ghost, one part at a time: the long dock out into the water (the slip, 2 × 6), the dock along the shore
// beside its land end (the quay, 2 × 4), and behind that the small house and the tall one (2 × 2 each), all
// touching, as the rules recognise a yard (src/empire/lights/sea/yard.ts `findPieceYards`). Pure: the ground comes
// in as functions, the plan goes out as columns. Owner: Slice.
//
// The slip runs straight out from a shore with open water past its end (room for the ship it launches to leave);
// nothing else stands beside it past its first two rows. The plan nearest `from` wins, the more open water ahead
// first among near ones. Parts already standing where a plan wants them count as built (`built`).

export type YardPart = 'slip' | 'quay' | 'shed' | 'loft';
export const YARD_PARTS: readonly YardPart[] = ['slip', 'quay', 'shed', 'loft'];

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
/** Open water past the slip's end, rows, for her ship to leave by. */
const AHEAD = 4;

/** The nearest yard that fits within `reach` columns of `from`, or null. */
export function planYard(g: YardGround, from: { x: number; z: number }, reach = 22): YardPlan | null {
  let best: YardPlan | null = null, bestScore = Infinity;
  const fx = Math.floor(from.x), fz = Math.floor(from.z);
  const land = (x: number, z: number): boolean => !g.water(x, z);
  const dockOk = (x: number, z: number): boolean => g.water(x, z) && ((g.free(x, z) && g.may(x, z, 'dock')) || g.dock(x, z));
  /** No dock of hers (other than this plan's) touches these columns. */
  for (let z = fz - reach; z <= fz + reach; z++)
    for (let x = fx - reach; x <= fx + reach; x++) {
      if (!g.water(x, z)) continue;
      for (const [dx, dz] of DIRS)
        for (const side of [1, -1] as const) {
          // The slip: (x, z) its land end's first column, the second across it at (x + ax, z + az).
          const ax = -dz * side, az = dx * side;
          if (!land(x - dx, z - dz) || !land(x + ax - dx, z + az - dz)) continue;
          const slip: { x: number; z: number }[] = [];
          let ok = true;
          for (let i = 0; i < 6 && ok; i++)
            for (let k = 0; k < 2 && ok; k++) {
              const cx = x + ax * k + dx * i, cz = z + az * k + dz * i;
              if (!dockOk(cx, cz)) ok = false;
              else slip.push({ x: cx, z: cz });
            }
          if (!ok) continue;
          // Nothing beside it past its first two rows (no land, no dock); open water ahead.
          for (let i = 2; i < 6 && ok; i++)
            for (const k of [-1, 2]) {
              const cx = x + ax * k + dx * i, cz = z + az * k + dz * i;
              if (!g.water(cx, cz) || g.dock(cx, cz)) ok = false;
            }
          let ahead = 0;
          for (let i = 6; i < 6 + AHEAD + 4 && ok; i++) {
            if (![-1, 0, 1, 2].every((k) => g.water(x + ax * k + dx * i, z + az * k + dz * i) && !g.dock(x + ax * k + dx * i, z + az * k + dz * i))) break;
            ahead++;
          }
          if (!ok || ahead < AHEAD) continue;
          // The quay: along the shore on one side of the slip's land end, its landward row against the land.
          for (const qs of [-1, 1] as const) {
            const quay: { x: number; z: number }[] = [];
            let qok = true;
            for (let j = 1; j <= 4 && qok; j++) {
              const o = qs < 0 ? -j : 1 + j;
              const bx = x + ax * o, bz = z + az * o;
              if (!land(bx - dx, bz - dz)) qok = false;
              for (let k = 0; k < 2 && qok; k++) {
                const cx = bx + dx * k, cz = bz + dz * k;
                if (!dockOk(cx, cz)) qok = false;
                else quay.push({ x: cx, z: cz });
              }
            }
            if (!qok) continue;
            // Past the quay's far end and on its water side beyond row 1: no other dock to join it.
            // The houses: two 2 × 2 on flat land behind the quay, the small one nearer the slip.
            const house = (j0: number): { cols: { x: number; z: number }[]; y: number } | null => {
              const cols: { x: number; z: number }[] = [];
              let y = -1;
              for (let j = j0; j < j0 + 2; j++)
                for (let k = 1; k <= 2; k++) {
                  const o = qs < 0 ? -j : 1 + j;
                  const cx = x + ax * o - dx * k, cz = z + az * o - dz * k;
                  const h = g.level(cx, cz);
                  if (g.water(cx, cz) || !g.free(cx, cz) || !g.may(cx, cz, 'house') || (y >= 0 && h !== y)) return null;
                  y = h;
                  cols.push({ x: cx, z: cz });
                }
              return { cols, y };
            };
            const shed = house(1), loft = house(3);
            if (!shed || !loft) continue;
            const mid = slip[0]!;
            const score = Math.hypot(mid.x - from.x, mid.z - from.z) - ahead * 0.5;
            if (score < bestScore) {
              bestScore = score;
              best = { parts: { slip: { cols: slip, y: 0 }, quay: { cols: quay, y: 0 }, shed, loft }, dx, dz };
            }
          }
        }
    }
  return best;
}

/** The first part of a plan not yet standing (`built(part, cols)`), or null: all four are. */
export function nextPart(plan: YardPlan, built: (part: YardPart, cols: readonly { x: number; z: number }[]) => boolean): YardPart | null {
  return YARD_PARTS.find((p) => !built(p, plan.parts[p].cols)) ?? null;
}
