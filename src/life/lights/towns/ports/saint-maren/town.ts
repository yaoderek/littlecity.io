// Saint Maren (World 26): Global Village's Tidal Abbey, a mount of slate roofs under one spire, as a port of the far sea. Owner: World.
//
// The post's mount stands as it was built, with its causeway and the hamlet at the end of it. Round it the tide is out:
// banks of sand in long curves, ring outside ring. The hamlet has grown to a fishers' town along a low
// island of dunes, its quay to the south; a chapel stands on a rock before it. East of the mount one deep channel is
// left, up to the foot of the abbey's walls: there she rings its bell.
//
// Its colours, and no others: pale stone, slate roofs, wet sand.

import type { NearPlace, NearThing } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../../wonders/kit';
import { CODES } from '../codes';
import { port } from '../heart';

const A = 96;
const OX = 24, OZ = 8;
/** The mount's middle, and the foot of its spire (the abbey's bells hang there). */
export const MOUNT = { x: 48.5, z: 26 };
const MANOR = 4, TUDOR = 3, CREAM = 5, PALE = 6;
const QUAY = 63;

type At = readonly [x: number, z: number];
/** The fishers' island, end to end; the channel up to the abbey. */
const ISLAND: readonly At[] = [[17, 61], [28, 57], [40, 57], [56, 57], [69, 58], [80, 62]];
const CHANNEL: readonly At[] = [[78, 80], [84, 62], [80, 48], [70, 37], [70, 27]];

function along(line: readonly At[], x: number, z: number): { d: number; u: number } {
  let d = Infinity, u = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i]!, [bx, bz] = line[i + 1]!, dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (q < d) [d, u] = [q, (i + t) / (line.length - 1)];
  }
  return { d, u };
}
const CHAPEL = { x: 24, z: 74 };

function around(x: number, z: number): number {
  const rock = Math.hypot(x - CHAPEL.x, z - CHAPEL.z) + 0.5 * Math.sin(x * 1.3 + z * 0.9);
  if (rock < 5.4) return rock < 2.4 ? 3 : rock < 3.6 ? 2 : 1;
  if (x >= 32 && x <= 66 && z >= 57 && z <= QUAY) return 1;
  const s = along(ISLAND, x, z), wide = 6.4 * Math.sqrt(Math.max(0.05, 1 - (2 * s.u - 1) ** 4)) + 0.9 * Math.sin(x * 0.5) + 0.5 * Math.sin(x * 1.3 + z);
  if (s.d < wide) {
    // Dunes at both ends of the town, along its back.
    const dune = Math.max(0, Math.abs(s.u - 0.5) - 0.2) * 9 * (0.7 + 0.5 * Math.sin(x * 0.8 + z * 0.4));
    return Math.max(1, Math.min(1 + dune, 0.8 + (wide - s.d) * 0.9, 3.4));
  }
  if (along(CHANNEL, x, z).d < 5.6 || z > QUAY - 1) return 0;
  // The banks the tide leaves: rings about the mount, broken, thinner the further out.
  const dx = (x - MOUNT.x) * 0.92, dz = z - MOUNT.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  if (r > 43 || r < 19) return 0;
  const ring = Math.sin(r * 0.86 + 1.5 * Math.sin(a * 2 + 0.6) + 0.5 * Math.sin(a * 5)), gap = Math.sin(a * 3 + r * 0.16) + 0.6 * Math.sin(a * 7 - r * 0.3);
  return ring > 0.35 + (r - 19) * 0.016 && gap > -0.55 ? 1 : 0;
}

const LAMPS: readonly At[] = [[38.5, 63.4], [45.4, 63.4], [51.6, 63.4], [59.5, 63.4], [47.4, 53.5], [23.5, 77.4]];
const THINGS: readonly NearThing[] = [
  { kind: 'nets', x: 41.5, z: 63.2, yaw: 0, n: 3 },
  { kind: 'rack', x: 56.5, z: 63.2, yaw: 0, n: 2 },
  { kind: 'goods', x: 44.2, z: 63.2, look: 0 },
  { kind: 'goods', x: 53.4, z: 63.2, look: 1 },
  { kind: 'boat', x: 35.5, z: 62.5, yaw: 0.5, look: 1 },
  { kind: 'boat', x: 63.5, z: 62.4, yaw: 2.6, look: 3 },
  { kind: 'afloat', x: 39, z: 67, yaw: 0.4, look: 1 },
  { kind: 'afloat', x: 42, z: 69, yaw: 1.7, look: 3 },
  { kind: 'afloat', x: 56, z: 67.4, yaw: 2.4, look: 0 },
  { kind: 'afloat', x: 61, z: 66.4, yaw: 1.2, look: 5 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];

export function saintMaren(): NearPlace {
  const p = port({ name: 'Saint Maren', code: CODES['tidal-abbey'], across: A, ox: OX, oz: OZ, seed: 0x5a17, around, sand: (_x, z) => z < 52 }, (b, roll, own) => {
    const free = (x: number, z: number): boolean => {
      const y = b.ground(x, z), c = b.cell(x, y, z);
      return y > 0 && !own(x, z) && !b.world.blocks.has(c) && !b.world.floors.has(c);
    };
    const path = (x: number, z: number): void => void (free(x, z) && attempt(() => b.path(x, z)));
    const isHouse = (x: number, z: number, y: number): boolean => b.ground(x, z) === y && b.world.blocks.get(b.cell(x, y, z))?.kind === 'house';
    const home = (x: number, z: number, floors: number, style = MANOR, color = CREAM): void => {
      if (!free(x, z)) return;
      const y = b.ground(x, z);
      for (const i of [-1, 1]) for (const k of [-1, 1]) if (isHouse(x + i, z, y) && isHouse(x, z + k, y) && isHouse(x + i, z + k, y)) return;
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, style, color));
    };
    // The quay, two piers, a lane through the town to the causeway, one along the island.
    each(34, QUAY - 1, 64, QUAY, (x, z) => void (free(x, z) && attempt(() => b.plaza(x, z))));
    for (const x of [44, 52]) for (let z = QUAY + 1; z <= QUAY + 5; z++) attempt(() => b.block('dock', x, 0, z));
    each(47, 50, 48, QUAY - 2, path);
    for (let x = 20; x <= 77; x++) path(x, x < 34 || x > 64 ? Math.round(57 + (Math.abs(x - 48.5) - 15) * 0.17) : 57);
    // The market cross on the lane; stalls on the quay.
    for (const [x, z] of [[46, 61], [49, 61]] as const) if (free(x, z)) attempt(() => b.put('stall', x, z));
    // The parish church: a low nave and its slate spire.
    each(57, 54, 58, 55, (x, z) => {
      if (free(x, z)) for (let f = 0; f < 2; f++) attempt(() => styledAt(b, x, b.ground(x, z) + f, z, MANOR, PALE));
    });
    if (free(59, 55)) attempt(() => b.tower(59, 55, { floors: 4, color: CREAM }));
    // Rows of slate roofs along the lanes, tallest by the quay.
    for (const [z, want] of [[60, 0.92], [58, 0.75], [56, 0.8], [54, 0.6], [59, 0.2], [53, 0.3]] as const) for (let x = 29; x <= 69; x++) {
      const near = 1 - Math.abs(x - 48.5) / 26;
      if (roll() < want * (0.45 + near)) home(x, z, z === 60 ? (roll() < 0.5 ? 3 : 2) : roll() < 0.4 ? 2 : 1, roll() < 0.14 ? TUDOR : MANOR, roll() < 0.35 ? PALE : CREAM);
    }
    // Cots and gardens among the dunes, a mill at each end.
    for (const [x, z] of [[24, 58], [73, 59]] as const) if (free(x, z)) attempt(() => b.stack('windmill', x, z, { floors: 2 }));
    for (const [x, z] of [[21, 59], [27, 59], [30, 55], [67, 56], [71, 61], [76, 61]] as const) home(x, z, 1, MANOR, PALE);
    for (const [x0, z0] of [[25, 60], [66, 60]] as const) each(x0, z0, x0 + 4, z0 + 1, (x, z) => void (free(x, z) && attempt(() => b.garden(x, z))));
    // The chapel on its rock.
    home(CHAPEL.x, CHAPEL.z, 1, MANOR, CREAM);
    if (free(CHAPEL.x - 1, CHAPEL.z)) attempt(() => b.tower(CHAPEL.x - 1, CHAPEL.z, { floors: 3, color: CREAM }));
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) if (z > 50 && free(x, z) && roll() < (b.ground(x, z) > 1 ? 0.16 : 0.03)) attempt(() => b.put('tree', x, z));
  });
  return {
    ...p,
    middle: { x: 48, z: 60 },
    berth: { x: 48, z: 67 },
    trader: { x: 57, z: 71, heading: 300 },
    deed: { x: 70, z: 30 },
    banner: { x: 48, y: 1, z: 62 },
    lamp: { x: 48, y: 4, z: 60 },
    lit: [{ x: 48, z: 42, r: 46 }],
    things: THINGS,
    glow: { x: 48, y: 5, z: 40, reach: 22 },
    gleams: LAMPS.slice(0, 4).map(([x, z]) => ({ x, z: z + 1, long: 3.2, wide: 0.34, south: true as const })),
  };
}
