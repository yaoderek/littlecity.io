// Longwatch (World 26): Global Village's Great Wall, run on over a continent's ridge, as a port of the far sea. Owner: World.
//
// The post's wall stands as it was built: up from its gate and little harbour, round its hills, tower to tower. From both its
// ends it goes on: west over the hills inland, north along the spine of the coast till it is lost to sight, and down
// the eastern shore to the cape she sails in by. On every tower a beacon waits (`beacons`, lit by ./longwatch.film.ts). Pines on the slopes, a farm or two
// in the lee of the wall.

import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace, NearThing } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../../wonders/kit';
import { CODES } from '../codes';
import { port } from '../heart';

const A = 96;
const OX = 27, OZ = 42;
const MANOR = 4, WALLS = 6, STONE = 6;

type At = readonly [x: number, z: number];
/** The ridge from each end of the post's wall. */
const WEST: readonly At[] = [[33, 72], [31, 63], [25, 55], [17, 50], [11, 40], [4, 34], [1, 26]];
const NORTH: readonly At[] = [[69, 57], [75, 50], [82, 40], [80, 28], [84, 17], [82, 4]];

/** And from the northern one's foot down the eastern shore to the cape beside the way in. */
const CAPE: readonly At[] = [[70, 57], [79, 61], [84, 70], [83, 80], [88, 90], [92, 95]];

/** How far (x, z) is from a ridge, and how far along it that is (0 to 1). */
function onRidge(line: readonly At[], x: number, z: number): { d: number; u: number } {
  let d = Infinity, u = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i]!, [bx, bz] = line[i + 1]!, dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (q < d) [d, u] = [q, (i + t) / (line.length - 1)];
  }
  return { d, u };
}
/** The crest along each: hills and saddles; the northern one goes down to its cape. */
const crestW = (u: number): number => 6.4 + 2 * Math.sin(u * 9 + 0.6) + 1.2 * u;
const crestN = (u: number): number => 7 + 2.2 * Math.sin(u * 10.5 - 0.6) - 1.4 * Math.max(0, u - 0.75) * 4;

const crestC = (u: number): number => 7.4 + 1.6 * Math.sin(u * 11 + 1) - 3.4 * u;

function around(x: number, z: number): number {
  const c = onRidge(CAPE, x, z), w = onRidge(WEST, x, z), n = onRidge(NORTH, x, z), rough = 0.7 * Math.sin(x * 0.7 + z * 0.23) + 0.5 * Math.sin(z * 0.9 - x * 0.31);
  const of = (top: number, d: number, wide: number): number => (d > wide + rough * 1.4 ? 0 : Math.max(1, top - Math.max(0, d - 1.2) * (top / wide) + rough * Math.min(1, d / 3) * 0.6));
  return Math.max(of(crestW(w.u), w.d, 9.5), of(crestN(n.u), n.d, 9.5), of(crestC(c.u), c.d, 8));
}

const LAMPS: readonly At[] = [[57.4, 81.4], [60.6, 81.4], [58.4, 86.4]];
const THINGS: readonly NearThing[] = [
  { kind: 'goods', x: 61.5, z: 79.4, look: 0 },
  { kind: 'goods', x: 60.5, z: 80.6, look: 1 },
  { kind: 'afloat', x: 61.4, z: 85, yaw: 0.5, look: 1 },
  { kind: 'afloat', x: 53, z: 86, yaw: 1.4, look: 3 },
  { kind: 'afloat', x: 64, z: 83.4, yaw: 2.3, look: 0 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];

/** The top of every tower of the wall, in the order a fire is seen from one to the next: from the gate's, both ways at once. */
export function beacons(p: Pick<NearPlace, 'blocks'>): { x: number; y: number; z: number; from: number }[] {
  const high = new Map<string, number>(), low = new Map<string, number>();
  for (const [c, b] of p.blocks) {
    if (b.kind !== 'marble') continue;
    const at = `${keyX(c)},${keyZ(c)}`;
    high.set(at, Math.max(high.get(at) ?? 0, keyY(c)));
    low.set(at, Math.min(low.get(at) ?? 99, keyY(c)));
  }
  const tall = (x: number, z: number): number | null => {
    const h = high.get(`${x},${z}`);
    return h !== undefined && h - low.get(`${x},${z}`)! >= 3 ? h : null;
  };
  const out: { x: number; y: number; z: number; from: number }[] = [];
  for (const at of high.keys()) {
    // (Never on the roof of the hall over the gate.)
    const [x, z] = at.split(',').map(Number) as [number, number], hs = [tall(x, z), tall(x + 1, z), tall(x, z + 1), tall(x + 1, z + 1)];
    if (hs.some((h) => h === null) || (x > 56 && x < 62 && z > 72 && z < 79) || out.some((o) => Math.hypot(o.x - x - 1, o.z - z - 1) < 4)) continue;
    out.push({ x: x + 1, y: Math.max(...(hs as number[])) + 1, z: z + 1, from: 0 });
  }
  // Each is lit by the nearest one lit before it.
  const lit: typeof out = [], left = [...out];
  const first = left.sort((a, b) => Math.hypot(a.x - 63, a.z - 75) - Math.hypot(b.x - 63, b.z - 75)).shift();
  if (first) lit.push(first);
  while (left.length) {
    let best = 0, d = Infinity;
    left.forEach((q, i) => lit.forEach((l) => {
      const e = l.from + Math.hypot(q.x - l.x, q.z - l.z);
      if (e < d) [best, d] = [i, e];
    }));
    const q = left.splice(best, 1)[0]!;
    q.from = d;
    lit.push(q);
  }
  return lit;
}

export function longwatch(): NearPlace {
  const p = port({ name: 'Longwatch', code: CODES['great-wall'], across: A, ox: OX, oz: OZ, seed: 0x10e6, around }, (b, roll, own) => {
    const free = (x: number, z: number): boolean => {
      const y = b.ground(x, z), c = b.cell(x, y, z);
      return y > 0 && !own(x, z) && !b.world.blocks.has(c) && !b.world.floors.has(c);
    };
    for (const [line, first] of [[WEST, 9], [NORTH, 8], [CAPE, 3]] as const) wall(b, line, first, free);
    // A farm or two in the lee of the wall, terraces round them.
    for (const [x, z] of [[24, 62], [14, 54], [70, 47], [73, 33]] as const) {
      each(x - 2, z - 1, x + 3, z + 3, (i, k) => {
        if (!free(i, k)) return;
        const y = b.ground(i, k);
        if (i >= x && i <= x + 1 && k === z) for (let f = 0; f < 1 + (i - x); f++) attempt(() => styledAt(b, i, y + f, k, MANOR, WALLS));
        else if (k > z + 1 && (i + k) % 5) attempt(() => b.garden(i, k));
      });
    }
    // Pines, in woods and alone, none against the wall.
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) {
      if (!free(x, z)) continue;
      const d = Math.min(onRidge(WEST, x, z).d, onRidge(NORTH, x, z).d, onRidge(CAPE, x, z).d), wood = Math.sin(x * 0.42 + 1) * Math.sin(z * 0.37) > 0.15;
      if (d > 3.4 && b.ground(x, z) > 1 && roll() < (wood ? 0.3 : 0.03)) attempt(() => b.put('tree', x, z));
    }
    return [] as (readonly [CellKey, number])[];
  });
  return {
    ...p,
    middle: { x: 59, z: 78 },
    berth: { x: 60, z: 88 },
    trader: { x: 66, z: 88.5, heading: 300 },
    deed: { x: 52, z: 91 },
    banner: { x: 60, y: 2, z: 79 },
    lamp: { x: 58.5, y: 2, z: 84.5 },
    lit: [{ x: 56, z: 66, r: 40 }],
    things: THINGS,
    glow: { x: 60, y: 4, z: 76, reach: 14 },
    gleams: LAMPS.slice(0, 2).map(([x, z]) => ({ x, z: z + 1.4, long: 3, wide: 0.34, south: true as const })),
  };
}

/** The wall along a ridge: two high, a step at a time, a tower of four every so far. */
function wall(b: TownBuilder, line: readonly At[], first: number, free: (x: number, z: number) => boolean): void {
  const cells: [number, number][] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    let [x, z] = line[i]!;
    const [tx, tz] = line[i + 1]!;
    while (x !== tx || z !== tz) {
      cells.push([x, z]);
      if (Math.abs(tx - x) >= Math.abs(tz - z)) x += Math.sign(tx - x);
      else z += Math.sign(tz - z);
      // (Joined side to side, never at a corner alone.)
      const [px, pz] = cells[cells.length - 1]!;
      if (px !== x && pz !== z) cells.push([px, z]);
    }
  }
  const top = (x: number, z: number, n: number): void => {
    if (free(x, z)) attempt(() => b.stack('marble', x, z, { floors: n, color: STONE }));
  };
  let since = 11 - first;
  cells.forEach(([x, z], i) => {
    if (since++ >= 11 || i === cells.length - 1) {
      since = 0;
      // (Its four columns end level, whatever the hill does under them.)
      let y = 0;
      each(x, z, x + 1, z + 1, (a, c) => void (y = Math.max(y, b.ground(a, c))));
      each(x, z, x + 1, z + 1, (a, c) => top(a, c, y - b.ground(a, c) + 4));
    }
  });
  for (const [x, z] of cells) top(x, z, 2);
}
