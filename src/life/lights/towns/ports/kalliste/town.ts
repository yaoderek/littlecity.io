// Kalliste (World 26): Global Village's Santorini, a white town on the rim of a drowned crater, as a port of the far sea. Owner: World.
//
// The post's own town stands as it was built: white cubes ledge over ledge above the quay, three blue domes, the stair
// zigzagging up. Round it the crater's rim goes on, both arms reaching round to the south till only one gap is left: the
// way in. On the western arm a lower harbour, its own small town and dome above it; on the eastern one a row of windmills
// along the crest and farms behind them. She sails in through the gap and the whole white cliff stands before her.
//
// Its colours, and no others: white walls, blue domes, bare dark rock.

import type { CellKey } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace, NearThing } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../../wonders/kit';
import { CODES } from '../codes';
import { port } from '../heart';

const A = 72;
/** Where the post's map lies on this one, and the middle of the whole bay. */
const OX = 12, OZ = 2;
const BAY = { x: 36, z: 40 };
const WHITE = 5, CREAM = 6, PLAIN = 1, BLUE = 1;
const TAU = Math.PI * 2;

/** The two arms: from the post's own horns (their angle round the bay) to the gap in the south. */
const WEST = { from: 211, to: 118 }, EAST = { from: -33, to: 58 };
interface At {
  /** 0 at the post's horn, 1 at the arm's tip. */
  u: number;
  /** Columns outward from the arm's middle line, and half its width there. */
  out: number;
  half: number;
  west: boolean;
}
function armAt(x: number, z: number): At | null {
  const dx = x - BAY.x, dz = z - BAY.z, r = Math.hypot(dx, dz);
  let a = (Math.atan2(dz, dx) / TAU) * 360;
  if (a < -90) a += 360;
  const west = a > 90, arm = west ? WEST : EAST, u = (a - arm.from) / (arm.to - arm.from);
  if (u < -0.12 || u > 1) return null;
  const mid = 17.6 + 3.2 * Math.max(0, u) + 0.6 * Math.sin(a * 0.11) + 0.3 * Math.sin(a * 0.31);
  const half = (west ? 5.4 : 5) * Math.sqrt(Math.max(0, 1 - Math.max(0, u) ** 4)) * (0.82 + 0.18 * Math.sin(a * 0.07 + 1)) + 0.5;
  return { u, out: r - mid, half, west };
}
/** The crest of an arm along it: high by the old town, a saddle, a hill, and down to the tip. */
const crest = (q: At): number => (q.west ? 4.6 + 2.6 * Math.sin(Math.max(0, q.u) * 4.4 + 0.2) : 4.8 + 2.2 * Math.sin(Math.max(0, q.u) * 3.4)) * (1 - 0.75 * Math.max(0, q.u - 0.72) / 0.28);

/** The lower harbour's quay: a level shelf cut into the western arm's inner side, and its pier. */
const LOW = { x0: 19, x1: 22, z0: 42, z1: 50 };
const PIER = { x: 23, z: 46, n: 4 };

function around(x: number, z: number): number {
  // The rocks before the gap: a chapel's, and a bare one.
  const chapel = Math.hypot(x - 55, z - 64);
  if (chapel < 3.2) return chapel < 1.6 ? 3 : chapel < 2.4 ? 2 : 1;
  const crag = Math.hypot(x - 20.5, z - 65) + 0.4 * Math.sin(x * 1.7 + z);
  if (crag < 2.3) return crag < 1 ? 5 : 1 + ((x * 7 + z * 3) % 3);
  const q = armAt(x, z);
  if (!q || Math.abs(q.out) > q.half) return 0;
  if (x >= LOW.x0 && x <= LOW.x1 && z >= LOW.z0 && z <= LOW.z1) return 1;
  // The crater's side falls sheer into the bay; the outer one slopes to a beach.
  const sheer = 2 + (q.half + q.out) * 3, slope = 0.7 + (q.half - q.out) * 1.15;
  return Math.max(1, Math.round(Math.min(crest(q), sheer, slope)));
}

const LAMPS: readonly (readonly [number, number])[] = [[35.5, 24.6], [39.5, 24.6], [42.5, 24.6], [37.5, 28.5], [22.6, 43.5], [22.6, 48.5], [26.5, 46.5]];
const THINGS: readonly NearThing[] = [
  { kind: 'afloat', x: 34, z: 26.6, yaw: 0.3, look: 1 },
  { kind: 'afloat', x: 41.6, z: 26, yaw: 1.4, look: 4 },
  { kind: 'afloat', x: 44, z: 27.4, yaw: 2.6, look: 0 },
  { kind: 'afloat', x: 24.6, z: 43.6, yaw: 0.2, look: 2 },
  { kind: 'afloat', x: 24.8, z: 49, yaw: 2.9, look: 5 },
  { kind: 'goods', x: 41.4, z: 24.2, look: 0 },
  { kind: 'nets', x: 20.5, z: 49.5, yaw: Math.PI / 2, n: 2 },
  { kind: 'goods', x: 21.5, z: 44.5, look: 1 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];

export function kalliste(): NearPlace {
  const p = port({ name: 'Kalliste', code: CODES.santorini, across: A, ox: OX, oz: OZ, seed: 0x4a11, around, rock: (x, z, h) => rocky(x, z, h) }, (b, roll, own) => {
    const roofs: [CellKey, number][] = [];
    const free = (x: number, z: number): boolean => {
      const y = b.ground(x, z), c = b.cell(x, y, z);
      return y > 0 && !own(x, z) && !b.world.blocks.has(c) && !b.world.floors.has(c);
    };
    const path = (x: number, z: number): void => void (free(x, z) && attempt(() => b.path(x, z)));
    const house = (x: number, z: number, y: number): boolean => b.ground(x, z) === y && b.world.blocks.get(b.cell(x, y, z))?.kind === 'house';
    const cube = (x: number, z: number, floors: number, color = WHITE): void => {
      if (!free(x, z)) return;
      const y = b.ground(x, z);
      // (Rows and corners, never a solid square of them: that is one great box under one roof.)
      for (const i of [-1, 1]) for (const k of [-1, 1]) if (house(x + i, z, y) && house(x, z + k, y) && house(x + i, z + k, y)) return;
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, PLAIN, color));
    };
    /** A blue dome on four pillars, a white nave and a bell tower beside it. */
    const church = (x: number, z: number, side: 1 | -1): void => {
      each(x, z, x + 1, z + 1, (i, k) => void attempt(() => b.stack('pillar', i, k, { floors: 2 })));
      roofs.push([b.cell(x, b.onTerrain(x, z), z), BLUE]);
      each(x, z, x + 1, z + 1, (i, k) => void attempt(() => b.put('marble', i, k, { color: 0 })));
      const nx = side > 0 ? x + 2 : x - 1;
      cube(nx, z, 1);
      const y = b.ground(nx, z + 1);
      attempt(() => b.tower(nx, z + 1, { floors: 3, color: WHITE }));
      roofs.push([b.cell(nx, y, z + 1), BLUE]);
    };

    // The lower harbour: its quay, its pier, a row of boathouses, the church over them.
    each(LOW.x0 + 1, LOW.z0, LOW.x1, LOW.z1, path);
    for (let i = 0; i < PIER.n; i++) attempt(() => b.block('dock', PIER.x + i, 0, PIER.z));
    for (const z of [43, 44, 46, 47, 49]) cube(LOW.x0, z, 1, z % 2 ? WHITE : CREAM);
    church(16, 45, -1);
    // The eastern arm: windmills along its crest.
    for (const d of [2, 17, 32]) {
      const at = onCrest(d, false);
      if (free(at.x, at.z)) attempt(() => b.stack('windmill', at.x, at.z, { floors: 2 }));
    }
    // The chapel on its rock.
    cube(55, 64, 1);
    attempt(() => b.tower(54, 64, { floors: 2, color: WHITE }));
    roofs.push([b.cell(54, b.ground(54, 64), 64), BLUE]);
    // A lane along each crest, from the old town to the tip.
    for (const west of [true, false]) for (let d = 0; d <= 84; d++) {
      const at = onCrest(d, west);
      path(at.x, at.z);
    }
    // Vineyards on the eastern arm's level top, a farm among them.
    each(49, 42, 56, 50, (x, z) => void (free(x, z) && b.ground(x, z) >= 6 && x % 3 !== 0 && attempt(() => b.garden(x, z))));
    for (const [x, z] of [[54, 43], [54, 47], [51, 49]] as const) cube(x, z, 1);
    // White cubes ledge over ledge: thickest over the lower harbour and by the old town's own horns, a farm or two beyond.
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) {
      const q = armAt(x, z);
      if (!q || !free(x, z) || b.ground(x, z) < 2) continue;
      const inner = q.out < q.half * 0.35, near = q.west ? 1 - Math.min(1, Math.hypot(x - 18, z - 46) / 13) : 1 - Math.min(1, q.u / 0.55);
      const want = Math.max(near * 1.1, 0.42 * (1 - q.u * 2.5)) * (inner ? 1 : 0.35);
      if (roll() < want) cube(x, z, b.ground(x, z) < 6 && roll() < 0.3 ? 2 : 1, roll() < 0.14 ? CREAM : WHITE);
      else if (roll() < 0.05 && !inner) attempt(() => b.put('tree', x, z));
    }
    trees(b, roll, free);
    return roofs;
  });
  return {
    ...p,
    middle: { x: 37, z: 23 },
    berth: { x: 40, z: 27 },
    trader: { x: 45.5, z: 29.5, heading: 200 },
    deed: { x: 31, z: 30 },
    banner: { x: 36, y: 1, z: 24 },
    lamp: { x: OX + 37.5, y: 5, z: OZ + 29.5 },
    lit: [{ x: 36, z: 37, r: 35 }],
    things: THINGS,
    glow: { x: 38, y: 5, z: 24, reach: 18 },
    gleams: [
      ...LAMPS.filter(([, z]) => z < 30).map(([x, z]) => ({ x, z: z + 0.6, long: 3.4, wide: 0.34, south: true as const })),
      { x: 37, z: 25.4, long: 6, wide: 2.6, south: true },
    ],
  };
}

/** The column of an arm's crest, `d` degrees on from the post's horn. */
function onCrest(d: number, west: boolean): { x: number; z: number } {
  const a = west ? WEST.from - d : EAST.from + d;
  for (let r = 26; r > 12; r -= 0.25) {
    const x = Math.round(BAY.x + r * Math.cos((a / 360) * TAU)), z = Math.round(BAY.z + r * Math.sin((a / 360) * TAU)), q = armAt(x, z);
    if (q && q.out <= 0.6) return { x, z };
  }
  return { x: 0, z: 0 };
}
/** Bare rock: the crags, and the crater's own side where nothing is built. */
function rocky(x: number, z: number, h: number): boolean {
  const q = armAt(x, z);
  if (z > 60 && (x < 24 || h > 2)) return true;
  return h >= 2 && !!q && q.out < -q.half * 0.35;
}
function trees(b: TownBuilder, roll: () => number, free: (x: number, z: number) => boolean): void {
  // Cypresses in twos and threes behind the farms.
  for (let k = 0; k < 9; k++) {
    const a = roll() < 0.5 ? 150 + roll() * 55 : -25 + roll() * 60, r = 20 + roll() * 3;
    const x = Math.round(BAY.x + r * Math.cos((a / 360) * TAU)), z = Math.round(BAY.z + r * Math.sin((a / 360) * TAU));
    for (const [i, j] of [[0, 0], [1, 0], [0, 1]] as const) if (free(x + i, z + j) && b.ground(x + i, z + j) >= 2 && roll() < 0.7) attempt(() => b.put('tree', x + i, z + j));
  }
}
