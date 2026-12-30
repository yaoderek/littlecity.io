// Marmora (World 26): Global Village's colosseum, all of marble, with a town grown up round it, as a port of the far sea.
// Owner: World.
//
// The post's arena stands as it was built, on its own round of palms. Behind it the ground climbs in ledges like a second
// arena, orange roofs row over row, to a temple on the hill's crown. Before
// it a market street of columns runs to the harbour, held between two moles with a light at the end of one.
//
// Its colours, and no others: marble, cream walls, orange tiles.

import type { CellKey } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace, NearThing } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../../wonders/kit';
import { CODES } from '../codes';
import { port } from '../heart';

const A = 96;
const OX = 24, OZ = 15;
/** The arena's middle on this map. */
const MID = { x: 47.5, z: 38.5 };
const VILLA = 6, CREAM = 5, PEACH = 6;
const ORANGE = 2;
/** The street from the arena's south gate to the quay. */
const STREET = { x0: 46, x1: 49, z0: 58, z1: 71 };
const QUAY = 71;

const ease = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** The harbour's two moles. */
const mole = (x: number, z: number): boolean => {
  if (z <= QUAY || z > 85) return false;
  const w = 30 + ((z - QUAY) / 14) ** 2 * 6, e = 65 - ((z - QUAY) / 14) ** 2 * 6;
  return Math.abs(x - w) < 1.6 || Math.abs(x - e) < 1.6;
};

function around(x: number, z: number): number {
  if (mole(x, z) || (x >= 29 && x <= 66 && z >= 65 && z <= QUAY)) return 1;
  const dx = x - MID.x, dz = z - MID.z, a = Math.atan2(dz, dx), r = Math.hypot(dx / 1.12, dz);
  const shore = 32.5 + 1.8 * Math.sin(a * 3 + 1) + 1.1 * Math.sin(a * 7) + 0.6 * Math.sin(a * 13 + 2);
  if (r > shore || z > QUAY) return 0;
  // How far round to the north: the hill stands behind the arena and falls off to both sides.
  const north = ease((-Math.sin(a) + 0.55) / 1.45);
  const up = 1 + north * 8.2 * ease((r - 19) / 9.5);
  // Ledges two deep, a beach at the foot.
  return Math.max(1, Math.min(Math.floor(up + 0.3), 0.8 + (shore - r) * 1.5));
}

const LAMPS: readonly (readonly [number, number])[] = [[45.4, 69.5], [50.6, 69.5], [40.5, 70.5], [55.5, 70.5], [45.4, 62.5], [50.6, 62.5], [36.5, 84.5]];
const THINGS: readonly NearThing[] = [
  { kind: 'goods', x: 42.5, z: 70.4, look: 0 },
  { kind: 'goods', x: 53.5, z: 70.4, look: 1 },
  { kind: 'goods', x: 57.5, z: 70.2, look: 0 },
  { kind: 'nets', x: 38.5, z: 70.4, yaw: 0, n: 2 },
  { kind: 'afloat', x: 41, z: 75, yaw: 0.4, look: 1 },
  { kind: 'afloat', x: 37.6, z: 77.5, yaw: 1.5, look: 3 },
  { kind: 'afloat', x: 57, z: 76, yaw: 2.4, look: 0 },
  { kind: 'afloat', x: 59, z: 73.6, yaw: 1.2, look: 5 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];

export function marmora(): NearPlace {
  const p = port({ name: 'Marmora', code: CODES.arena, across: A, ox: OX, oz: OZ, seed: 0x3a7b, around }, (b, roll, own) => {
    const free = (x: number, z: number): boolean => {
      const y = b.ground(x, z), c = b.cell(x, y, z);
      return y > 0 && !own(x, z) && !b.world.blocks.has(c) && !b.world.floors.has(c);
    };
    const path = (x: number, z: number): void => void (free(x, z) && attempt(() => b.path(x, z)));
    const plaza = (x: number, z: number): void => void (free(x, z) && attempt(() => b.plaza(x, z)));
    const isHouse = (x: number, z: number, y: number): boolean => b.ground(x, z) === y && b.world.blocks.get(b.cell(x, y, z))?.kind === 'house';
    const villa = (x: number, z: number, floors: number, color = CREAM): void => {
      if (!free(x, z)) return;
      const y = b.ground(x, z);
      for (const i of [-1, 1]) for (const k of [-1, 1]) if (isHouse(x + i, z, y) && isHouse(x, z + k, y) && isHouse(x + i, z + k, y)) return;
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, VILLA, color));
    };

    const roof = temple(b);
    // The quay and its square, a victory column on the axis; the street of columns up to the arena's gate.
    each(33, 69, 62, QUAY, plaza);
    for (const z of [59, 61, 63, 65, 67]) for (const x of [STREET.x0 - 1, STREET.x1 + 1]) if (free(x, z)) attempt(() => b.stack('pillar', x, z, { floors: 2 }));
    each(STREET.x0, STREET.z0 - 2, STREET.x1, STREET.z1, plaza);
    each(28, QUAY + 1, 67, 85, (x, z) => void (mole(x, z) && !(x === 36 && z === 85) && plaza(x, z)));
    for (const x of [42, 54]) attempt(() => b.stack('marble', x, 69, { floors: 4, color: 0 }));
    // Two piers; the light on the west mole.
    for (const x of [44, 52]) for (let z = QUAY + 1; z <= QUAY + 4; z++) attempt(() => b.block('dock', x, 0, z));
    attempt(() => b.stack('lighthouse', 36, 85, { floors: 3 }));
    // The market halls on both sides of the street, stalls before them.
    for (const [x0, x1] of [[40, 43], [52, 55]] as const) for (const z of [61, 65]) each(x0, z, x1, z + 1, (x, k) => void (k === z && villa(x, k, 2, x0 < 48 ? CREAM : PEACH)));
    for (const [x, z] of [[44, 60], [51, 60], [44, 64], [51, 64], [44, 67], [51, 67], [38, 69], [58, 69]] as const) if (free(x, z)) attempt(() => b.put('stall', x, z));

    // A ring street at the foot of the hill, three stairs of streets up it.
    for (let a = 0; a < 360; a += 1) {
      const t = (a * Math.PI) / 180;
      for (const r of [21.5, 27.4]) path(Math.round(MID.x + Math.cos(t) * r * 1.12), Math.round(MID.z + Math.sin(t) * r));
    }
    for (const a of [-150, -118, -90, -62, -30, 8, 172, 40, 140]) for (let r = 20; r < 32; r += 0.5) {
      const t = (a * Math.PI) / 180;
      path(Math.round(MID.x + Math.cos(t) * r * 1.12), Math.round(MID.z + Math.sin(t) * r));
    }
    // Orange roofs row over row along the ledges; gardens and cypresses at the edge of the town.
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) {
      if (!free(x, z) || mole(x, z) || z > 68) continue;
      const dx = (x - MID.x) / 1.12, dz = z - MID.z, r = Math.hypot(dx, dz);
      if (r < 19.5) continue;
      const south = z > 56, h = b.ground(x, z), row = Math.floor(r) % 3 !== 2;
      const want = r > 30.5 || h < 2 && r > 29 ? 0.05 : row ? (south ? 0.55 : 0.8) : 0.12;
      if (roll() < want) villa(x, z, roll() < 0.3 ? 2 : roll() < 0.12 ? 3 : 1, roll() < 0.3 ? PEACH : CREAM);
      else if (roll() < (r > 30 ? 0.3 : 0.12)) attempt(() => b.put('tree', x, z));
    }
    return [[roof, ORANGE]] as const;
  });
  return {
    ...p,
    middle: { x: 48, z: 62 },
    berth: { x: 48, z: 77 },
    trader: { x: 57.5, z: 80, heading: 300 },
    deed: { x: 48, z: 89 },
    banner: { x: 48, y: 1, z: 70 },
    lamp: { x: 36.5, y: 4, z: 85.5 },
    lit: [{ x: 48, z: 44, r: 46 }],
    things: THINGS,
    glow: { x: 48, y: 4, z: 40, reach: 22 },
    gleams: LAMPS.slice(0, 4).map(([x, z]) => ({ x, z: z + 1.4, long: 3.2, wide: 0.34, south: true as const })),
  };
}

/** The temple on the hill's crown: a marble podium, columns, one great roof. */
function temple(b: TownBuilder): CellKey {
  const x0 = 45, x1 = 50, z0 = 9, z1 = 12;
  let y = 0;
  each(x0 - 1, z0 - 1, x1 + 1, z1 + 1, (x, z) => void (y = Math.max(y, b.ground(x, z))));
  // (A podium up to one level, whatever the hill does under it.)
  each(x0 - 1, z0 - 1, x1 + 1, z1 + 1, (x, z) => {
    for (let k = b.ground(x, z); k <= y; k++) attempt(() => b.block('marble', x, k, z, { color: 0 }));
  });
  each(x0, z0, x1, z1, (x, z) => {
    for (let f = 1; f <= 2; f++) attempt(() => b.block('pillar', x, y + f, z));
  });
  each(x0, z0, x1, z1, (x, z) => void attempt(() => b.block('marble', x, y + 3, z, { color: 0 })));
  return b.cell(x0, y + 3, z0);
}
