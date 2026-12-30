// Drumhill (World 26): Global Village's village football ground, its stands cut into the hills, as a port of the far sea. Owner: World.
//
// The post's pitch and its village stand as they were built, the river before them and the bridge over it. Round it the hills
// go up and over, terrace after terrace of paddies down to the sea, small villages of slate roofs among them, a drum
// tower in each. The river runs out to the sea both ways; on its south bank lies the harbour, a market under the lamps.
//
// Its colours, and no others: green terraces, tawny walls, slate roofs.

import type { NearPlace, NearThing } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../../wonders/kit';
import { CODES } from '../codes';
import { port } from '../heart';

const A = 96;
const OX = 24, OZ = 14;
/** The pitch (on the post's own ground): its corners, and how high it lies. */
export const PITCH = { x0: OX + 16, x1: OX + 32, z0: OZ + 20, z1: OZ + 30, y: 2 } as const;
const MID = { x: 48, z: 38 };
const MANOR = 4, TAWNY = 6, CREAM = 5;
const QUAY = 65;

type At = readonly [x: number, z: number];
/** The villages on the terraces, and how wide each is. */
const VILLAGES: readonly (readonly [x: number, z: number, r: number])[] = [[13, 36, 6.5], [84, 35, 6.5], [47, 8, 7], [21, 15, 6], [77, 14, 6], [27, 60, 5.5], [70, 60, 5.5]];

const shore = (a: number): number => 1 + 0.045 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 9) + 0.018 * Math.sin(a * 17 + 2);
/** 0 at the middle, 1 at the sea. */
const out = (x: number, z: number): number => {
  const dx = (x - MID.x) / 44, dz = (z - MID.z) / (z < MID.z ? 36 : 30);
  return Math.hypot(dx, dz) / shore(Math.atan2(dz, dx));
};
const river = (x: number, z: number): boolean => {
  if (x > OX + 7 && x < OX + 40) return false;
  const far = x < 48 ? OX + 8 - x : x - OX - 39;
  return Math.abs(z - (OZ + 34.5 + 0.09 * far + 1.2 * Math.sin(far * 0.22))) < 1.9 + far * 0.035;
};

function around(x: number, z: number): number {
  if (river(x, z)) return 0;
  if (x >= 32 && x <= 64 && z >= 56 && z <= QUAY) return 1;
  const e = out(x, z);
  if (e > 1 || z > QUAY + 1) return 0;
  const a = Math.atan2(z - MID.z, x - MID.x), north = Math.max(0, Math.min(1, 0.55 - 0.75 * Math.sin(a)));
  const peak = 2.6 + 9.6 * north * (0.82 + 0.2 * Math.sin(a * 6 + 0.8) + 0.1 * Math.sin(a * 11));
  // Broad steps: down to a beach at the sea.
  const down = Math.max(0, Math.min(1, (1 - e) / 0.4)), rough = 0.35 * Math.sin(x * 0.45 + z * 0.3) + 0.25 * Math.sin(z * 0.6 - x * 0.2);
  return Math.max(1, Math.min(peak, 0.8 + (peak - 0.8) * down * (2 - down) + rough));
}

const LAMPS: readonly At[] = [[36.5, 65.4], [44.4, 65.4], [51.6, 65.4], [59.5, 65.4]];
const THINGS: readonly NearThing[] = [
  { kind: 'goods', x: 41, z: 65.2, look: 0 },
  { kind: 'goods', x: 55, z: 65.2, look: 1 },
  { kind: 'nets', x: 33.8, z: 65, yaw: 0, n: 2 },
  { kind: 'hay', x: 62.5, z: 64.5, look: 0 },
  { kind: 'afloat', x: 40, z: 69, yaw: 0.4, look: 1 },
  { kind: 'afloat', x: 56, z: 69.5, yaw: 2.4, look: 0 },
  { kind: 'afloat', x: 61, z: 68.4, yaw: 1.2, look: 4 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];

export function drumhill(): NearPlace {
  const p = port({ name: 'Drumhill', code: CODES.cunchao, across: A, ox: OX, oz: OZ, seed: 0xd2a7, around }, (b, roll, own) => {
    const free = (x: number, z: number): boolean => {
      const y = b.ground(x, z), c = b.cell(x, y, z);
      return y > 0 && !own(x, z) && !b.world.blocks.has(c) && !b.world.floors.has(c);
    };
    const path = (x: number, z: number): void => void (free(x, z) && attempt(() => b.path(x, z)));
    const isHouse = (x: number, z: number, y: number): boolean => b.ground(x, z) === y && b.world.blocks.get(b.cell(x, y, z))?.kind === 'house';
    const home = (x: number, z: number, floors: number, color = TAWNY): void => {
      if (!free(x, z)) return;
      const y = b.ground(x, z);
      for (const i of [-1, 1]) for (const k of [-1, 1]) if (isHouse(x + i, z, y) && isHouse(x, z + k, y) && isHouse(x + i, z + k, y)) return;
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, MANOR, color));
    };
    /** A drum tower: a tall slate-roofed house standing over its village. */
    const drum = (x: number, z: number): void => {
      if (free(x, z)) for (let f = 0; f < 6; f++) attempt(() => styledAt(b, x, b.ground(x, z) + f, z, MANOR, TAWNY));
    };
    // The harbour: its quay and piers, a road up to the bridge, market stalls along it.
    each(34, QUAY - 1, 62, QUAY, (x, z) => void (free(x, z) && attempt(() => b.plaza(x, z))));
    for (const x of [44, 52]) for (let z = QUAY + 1; z <= QUAY + 4; z++) if (b.ground(x, z) === 0) attempt(() => b.block('dock', x, 0, z));
    each(47, 53, 48, QUAY - 2, path);
    for (const z of [58, 60, 62]) for (const x of [45, 50]) if (free(x, z)) attempt(() => b.put('stall', x, z));
    for (const [z, want] of [[63, 0.8], [61, 0.75], [59, 0.6], [57, 0.5]] as const) for (let x = 33; x <= 63; x++) if (Math.abs(x - 47.5) > 3 && roll() < want) home(x, z, roll() < 0.35 ? 3 : 2, roll() < 0.2 ? CREAM : TAWNY);
    // The villages: roofs step over step round a drum tower.
    for (const [cx, cz, r] of VILLAGES) {
      drum(cx, cz);
      each(cx - 8, cz - 8, cx + 8, cz + 8, (x, z) => {
        const d = Math.hypot(x - cx, z - cz);
        if (d > r || d < 1.5 || !free(x, z)) return;
        if (roll() < 0.7 - (d / r) * 0.3) home(x, z, roll() < 0.35 ? 2 : 1, roll() < 0.2 ? CREAM : TAWNY);
      });
    }
    // Paddies on every step, trees along the lips of some and on the crests.
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) {
      if (!free(x, z)) continue;
      const y = b.ground(x, z), e = out(x, z), wood = Math.sin(x * 0.3 + 2) * Math.sin(z * 0.27 + 1);
      const lip = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, k]) => x + i! >= 0 && z + k! >= 0 && x + i! < A && z + k! < A && b.ground(x + i!, z + k!) < y);
      if (y < 2 || e > 0.97) {
        if (roll() < 0.06) attempt(() => b.put('tree', x, z));
      } else if (wood > 0.45) {
        if (roll() < 0.5) attempt(() => b.put('tree', x, z));
      } else if (!lip && roll() < 0.8) attempt(() => b.garden(x, z));
      else if (roll() < 0.05) attempt(() => b.put('tree', x, z));
    }
  });
  return {
    ...p,
    middle: { x: 48, z: 60 },
    berth: { x: 48, z: 69 },
    trader: { x: 57, z: 73, heading: 300 },
    deed: { x: 41, z: 74 },
    banner: { x: 48, y: 1, z: 64 },
    lamp: { x: 48, y: 4, z: 62 },
    lit: [{ x: 48, z: 38, r: 46 }],
    things: THINGS,
    glow: { x: 48, y: 5, z: 38, reach: 24 },
    gleams: LAMPS.map(([x, z]) => ({ x, z: z + 1, long: 3.2, wide: 0.34, south: true as const })),
  };
}
