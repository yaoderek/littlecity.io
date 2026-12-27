// The small lighthouses' islands (World 22), each a place she would sail to, by the hand that built Haverstock's
// (../../towns/haverstock/isles.ts): a landing, a stair, a light on its rock, its keeper's cottage and garden. Owner: World.
//
//   light-headland  Firstlight: high on the rock at the end of its green island, the cottage in its lee over a cove
//   light-fallen    the Fallen Tower: a stump in a meadow, its stones lying about, the keeper living on beside it
//   light-needle    Wreckers' Rock: a needle of bare rock, a stair cut up it, a shelf at its foot
//   light-pair      two on one reef, a tall and a short, a footbridge between
//   light-sandbank  squat on a long sandbank
//   light-steps     at the top of a small terraced garden
//
// and the islands in their view: a cove with its boathouse, a ring of standing stones, a chapel gone to ruin.
//
// Each is drawn with its front to the north, the side she lies off, and laid by src/world/big/near-lights.ts. A goal's own
// tower is no piece of it: ../towers.show.ts draws it on `middle`. What no block draws is in `things`
// (../../towns/dress/things.ts) and `home` (the washing, the keeper), for ./places.show.ts.

import type { TownBuilder } from '@/scenario/builder';
import type { LightIsle } from '@/world/big/near-lights';
import { broken, makePlace } from '../../places/lib';
import { attempt, each, styledAt } from '../../wonders/kit';

/** A keeper's things on a recipe's own map: points in columns (a column's middle at the half), ways in radians (0 south). */
export interface KeeperHome {
  /** The cottage's columns: dark till its light is lit. */
  cottage: readonly (readonly [number, number])[];
  /** Where the keeper stands by the door, and the way he goes to look at the sea (its first point is by the door). */
  walk: readonly (readonly [number, number])[];
  washing?: { x: number; z: number; yaw: number };
}
export interface KeptIsle extends LightIsle {
  home?: KeeperHome;
}

const PEACH = [6, 6], CREAM = [5, 3], BOARDS = [5, 1], THATCH = [6, 2];
const STONE = 3;
type Height = (x: number, z: number) => number;

/** How far inside an oval's uneven shore a column is: 1 in the middle, 0 at the shore. */
const soft = (cx: number, cz: number, rx: number, rz: number, k: number): Height => (x, z) => {
  const a = Math.atan2(z - cz, x - cx);
  return 1 - Math.hypot((x - cx) / rx, (z - cz) / rz) + 0.07 * Math.sin(a * 3 + k) + 0.045 * Math.sin(a * 7 + k * 2.3);
};
/** A beach all round, then up by even terraces to `top`. */
const steps = (d: number, top: number, wide = 0.16): number => (d <= 0 ? 0 : Math.min(top, 1 + Math.floor(d / wide)));
const off = (x: number, z: number, cx: number, cz: number): number => Math.hypot(x - cx, z - cz);
const max = (...h: number[]): number => Math.max(...h);

function kit(b: TownBuilder) {
  const free = (x: number, z: number): boolean => {
    const c = b.cell(x, b.ground(x, z), z);
    return b.ground(x, z) > 0 && !b.world.blocks.has(c) && !b.world.floors.has(c);
  };
  return {
    house: (x: number, z: number, [color, style]: readonly number[], floors = 1): void => {
      const y = b.ground(x, z);
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, style!, color!));
    },
    path: (...at: readonly (readonly [number, number])[]): void => at.forEach(([x, z]) => void attempt(() => b.path(x, z))),
    trees: (...at: readonly (readonly [number, number])[]): void => at.forEach(([x, z]) => void (free(x, z) && attempt(() => b.put('tree', x, z)))),
    dock: (x0: number, z0: number, x1: number, z1: number): void => each(x0, z0, x1, z1, (x, z) => void attempt(() => b.block('dock', x, 0, z))),
    garden: (x0: number, z0: number, x1: number, z1: number): void => each(x0, z0, x1, z1, (x, z) => void attempt(() => b.garden(x, z))),
    wall: (x: number, z: number, side: 'N' | 'E' | 'S' | 'W'): void => void attempt(() => b.wallEdge(x, z, side)),
    stone: (x: number, y: number, z: number): void => void attempt(() => b.block('marble', x, y, z, { color: STONE })),
    pillar: (x: number, z: number, h: number, hurt?: 1 | 2 | 3): void => {
      const y = b.ground(x, z);
      for (let k = 0; k < h; k++) attempt(() => b.block('pillar', x, y + k, z, { color: STONE }));
      if (hurt) broken(b, x, y + h - 1, z, hurt);
    },
  };
}

/** Firstlight's: a green island falling to a cove, the light on the rock at its seaward end. */
export function headland(): KeptIsle {
  const isle = soft(12, 15.5, 10.4, 7.4, 0.6), L = { x: 19, z: 7 };
  const height: Height = (x, z) => {
    const r = off(x, z, L.x, L.z);
    // The way up from the cottage: a step a column along the ridge.
    if (z === 10 && x >= 14 && x <= 16) return x - 12;
    const rock = r < 2.6 ? 5 : r < 3.4 && z > 5 ? (z > 7 ? 4 : 2) : 0;
    const ridge = x >= 16 && x <= 21 && z >= 9 && z <= 13 ? 4 - Math.max(0, z - 11) : 0;
    // The cove: sand, open to the north-west.
    if (off(x, z, 9, 7.5) < 3.2) return 0;
    if (off(x, z, 9, 7.5) < 4.4 && isle(x, z) > 0) return 1;
    return max(rock, ridge, steps(isle(x, z), 3, 0.17));
  };
  const p = makePlace('Firstlight’s headland', 25, 0xf125, height, (b, roll) => {
    const { house, path, trees, dock, garden, wall } = kit(b);
    house(12, 12, CREAM, 2);
    house(13, 12, CREAM);
    path([10, 11], [11, 11], [12, 11], [13, 11], [14, 11], [14, 10], [15, 10], [16, 10], [17, 10], [18, 10]);
    path([10, 12], [9, 12]);
    dock(13, 5, 13, 8);
    dock(12, 5, 12, 5);
    path([13, 9], [13, 10]);
    garden(11, 14, 14, 15);
    for (let x = 11; x <= 14; x++) wall(x, 15, 'S');
    for (const z of [14, 15]) { wall(11, z, 'W'); wall(14, z, 'E'); }
    trees([6, 15], [7, 17], [8, 19], [5, 13], [10, 18], [12, 19], [4, 16], [16, 18], [20, 12]);
    each(3, 12, 10, 21, (x, z) => { if (isle(x, z) > 0.2 && roll() < 0.16) trees([x, z]); });
    return [];
  }, (x, z, h) => h > 1 && off(x, z, L.x, L.z) < 3.4);
  return {
    ...p, middle: L, site: { x: 17, z: 17 },
    home: { cottage: [[12, 12], [13, 12]], walk: [[12.5, 11.5], [14.5, 11.5], [14.5, 10.5], [16.5, 10.5]], washing: { x: 8.4, z: 13.4, yaw: 0.35 } },
    things: [{ kind: 'boat', x: 6.6, z: 10.6, yaw: 2.6 }, { kind: 'lamp', x: 12.5, z: 8.4 }, { kind: 'lamp', x: 17.5, z: 11.3 }],
  };
}

/** The Fallen Tower's: a low meadow, its stump on a broad step in the middle of the front, room all round for what fell. */
export function fallen(): KeptIsle {
  const isle = soft(12, 11.5, 11, 9, 2.6), L = { x: 12, z: 6 };
  const height: Height = (x, z) => {
    const d = isle(x, z);
    if (d <= 0) return 0;
    if (off(x, z, L.x, L.z) < 2.9) return 2;
    if (z < 13) return d < 0.1 ? 1 : max(1, Math.min(2, steps(d, 2, 0.24)));
    return steps(d, 3, 0.17);
  };
  const p = makePlace('the Fallen Tower’s meadow', 25, 0xfa11, height, (b, roll) => {
    const { house, path, trees, dock, garden, wall, stone, pillar } = kit(b);
    house(12, 14, THATCH);
    house(13, 14, THATCH);
    path([12, 13], [12, 12], [12, 11], [13, 13], [11, 13], [10, 13], [9, 13], [8, 13]);
    garden(10, 15, 11, 16);
    garden(12, 16, 13, 16);
    for (const x of [10, 11, 12, 13]) wall(x, 16, 'S');
    for (const z of [15, 16]) wall(10, z, 'W');
    // The old way in: one arch still up, columns beside it whole, half and fallen.
    let x0 = 4;
    while (x0 > 0 && b.ground(x0, 13) > 0) x0--;
    dock(x0 - 1, 13, x0, 13);
    for (let x = x0 + 1; x < 8; x++) path([x, 13]);
    for (const z of [12, 14]) for (let k = 0; k < 2; k++) stone(6, b.ground(6, z) + k, z);
    attempt(() => b.block('arch', 6, max(b.ground(6, 12), b.ground(6, 14)) + 1, 13, { color: STONE }));
    pillar(8, 15, 3);
    pillar(8, 17, 1, 3);
    pillar(6, 16, 2, 2);
    trees([16, 14], [17, 16], [15, 18], [12, 19], [9, 18], [19, 13], [20, 11], [4, 10]);
    each(9, 17, 20, 21, (x, z) => { if (isle(x, z) > 0.18 && roll() < 0.2) trees([x, z]); });
    return [];
  });
  return {
    ...p, middle: L, site: { x: 18, z: 16 },
    home: { cottage: [[12, 14], [13, 14]], walk: [[12.5, 13.5], [12.5, 11.6]], washing: { x: 15.2, z: 13.2, yaw: -0.2 } },
    things: [{ kind: 'boat', x: 3.4, z: 15, yaw: 1.2 }, { kind: 'lamp', x: 7.4, z: 12.6 }, { kind: 'lamp', x: 11.4, z: 12.4 }],
  };
}

/** Wreckers' Rock's: a needle of bare rock, its stair cut up the side she sees, a shelf behind for the huts. */
export function needle(): KeptIsle {
  const L = { x: 7, z: 6 };
  const height: Height = (x, z) => {
    const r = off(x, z, L.x, L.z);
    if (r < 2.5) return 7;
    // The stair: a step a column, from the landing round to the back of the top.
    if (x === 10 && z >= 3 && z <= 8) return z - 2;
    if (r < 3.05) return z > 7 ? 6 : z < 5 ? 3 : 5;
    if (x === 11 && z >= 3 && z <= 8) return Math.max(1, z - 4);
    if (r < 3.7 && z > 4) return z > 6 ? 4 : 2;
    const shelf = Math.min(Math.hypot((x - 7) / 5.6, (z - 11) / 3.4), Math.hypot((x - 2.6) / 2.9, (z - 8.4) / 3.6)) + 0.06 * Math.sin(x * 2.1 + z);
    if (shelf < 1) return shelf < 0.72 ? 2 : 1;
    return r < 4.5 && z > 5 && (x * 3 + z * 5) % 4 !== 0 ? 1 : 0;
  };
  const p = makePlace('Wreckers’ Rock', 16, 0x0eed, height, (b) => {
    const { house, path, trees, dock } = kit(b);
    path([10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [10, 8]);
    dock(10, 1, 10, 2);
    dock(11, 1, 11, 1);
    house(2, 8, BOARDS);
    house(2, 9, BOARDS);
    path([3, 9], [3, 10], [4, 11], [3, 11], [5, 11], [6, 12], [5, 12], [7, 12]);
    trees([3, 12], [9, 12]);
    return [];
  }, (x, z, h) => h > 2 || off(x, z, L.x, L.z) < 4.6);
  return { ...p, middle: L, home: { cottage: [[2, 8], [2, 9]], walk: [[3.5, 9.5], [3.5, 11.5], [5.5, 11.5]], washing: { x: 6.6, z: 11.4, yaw: 0.2 } },
    things: [{ kind: 'lamp', x: 10.2, z: 1.5 }, { kind: 'lamp', x: 3.6, z: 8.4 }] };
}

/** Two on one reef: the tall light on the seaward rock, the short one behind, a footbridge from one to the other. */
export function pair(): KeptIsle {
  const height: Height = (x, z) => {
    const a = off(x, z, 5, 6), c = off(x, z, 12.4, 9.4);
    if (a < 1.2) return 3;
    if (a < 2.2) return x > 5 ? 2 : 1;
    if (a < 3 && (x + z) % 3) return 1;
    if (c < 1.8) return 2;
    if (c < 3.2) return 1;
    return off(x, z, 3, 11) < 1.1 || off(x, z, 14, 3.6) < 0.8 || off(x, z, 8, 13) < 0.7 ? 1 : 0;
  };
  const p = makePlace('the two lights', 17, 0x22ab, height, (b) => {
    const { house, path, trees, dock } = kit(b);
    attempt(() => b.stack('lighthouse', 5, 6, { floors: 5 }));
    attempt(() => b.stack('lighthouse', 13, 9, { floors: 2 }));
    house(12, 10, PEACH);
    house(11, 10, PEACH);
    path([12, 9], [11, 9], [10, 9]);
    for (let x = 8; x <= 9; x++) if (!b.ground(x, 8)) attempt(() => b.block('arch', x, 0, 8, { color: STONE }));
    path([7, 8], [6, 7], [7, 7], [10, 8]);
    dock(12, 4, 12, 6);
    trees([13, 11]);
    return [];
  }, (x, z, h) => h > 1 || x < 9);
  return { ...p, middle: { x: 5, z: 6 }, home: { cottage: [], walk: [[11.5, 9.5], [10.5, 9.5]] },
    things: [{ kind: 'boat', x: 14.4, z: 8.2, yaw: 2.4 }, { kind: 'lamp', x: 12.5, z: 6.4 }] };
}

/** Squat on a sandbank: a long bent spit of sand, the light in the crook of it, a boarded hut, the boat drawn up. */
export function sandbank(): KeptIsle {
  const height: Height = (x, z) => {
    // The spit's middle line: a bow, thin at both ends.
    const mid = 11 - 4.6 * Math.cos((x - 10) / 6.2), wide = 2.5 * Math.sqrt(Math.max(0, 1 - ((x - 10) / 9.2) ** 2));
    const d = Math.abs(z - mid);
    if (off(x, z, 10, 7) < 1.6) return 2;
    return d < wide * (0.75 + 0.12 * Math.sin(x * 1.9)) ? 1 : 0;
  };
  const p = makePlace('the sandbank light', 21, 0x5a4d, height, (b) => {
    const { house, path, trees, dock } = kit(b);
    attempt(() => b.stack('lighthouse', 10, 7, { floors: 2 }));
    house(12, 7, BOARDS);
    house(13, 7, BOARDS);
    path([11, 7], [12, 8], [11, 8]);
    dock(8, 3, 8, 5);
    trees([14, 8], [6, 8]);
    for (const x of [6, 7, 8]) attempt(() => b.fenceEdge(x, 8, 'S'));
    return [];
  });
  return { ...p, middle: { x: 10, z: 7 }, home: { cottage: [], walk: [[12.5, 8.5], [10.8, 8.6]], washing: { x: 15.4, z: 8.8, yaw: 0.8 } },
    things: [{ kind: 'boat', x: 4.4, z: 8.6, yaw: 1.9 }, { kind: 'lamp', x: 8.5, z: 5.4 }] };
}

/** At the top of a garden: three terraces walled in stone, a path straight up them, the light over all. */
export function garden(): KeptIsle {
  const isle = soft(9, 9.5, 7.8, 7, 3.3);
  const height: Height = (x, z) => {
    const d = isle(x, z);
    if (d <= 0) return 0;
    if (x === 9 && z <= 9) return Math.max(1, Math.min(4, z - 4));
    return steps(d, 4, 0.19);
  };
  const p = makePlace('the garden light', 19, 0x6a2d, height, (b, roll) => {
    const { house, path, trees, dock, garden: beds } = kit(b);
    attempt(() => b.stack('lighthouse', 10, 10, { floors: 3 }));
    house(8, 10, PEACH);
    house(7, 10, PEACH);
    let z0 = 6;
    while (z0 > 0 && b.ground(9, z0) > 0) z0--;
    dock(9, z0 - 2, 9, z0);
    for (let z = z0 + 1; z <= 9; z++) path([9, z]);
    path([8, 9], [10, 9]);
    beds(11, 7, 12, 8);
    beds(6, 7, 7, 8);
    trees([13, 10], [13, 12], [11, 13], [5, 10], [6, 12], [8, 13]);
    each(4, 11, 14, 16, (x, z) => { if (isle(x, z) > 0.15 && roll() < 0.25) trees([x, z]); });
    return [];
  });
  return { ...p, middle: { x: 10, z: 10 }, home: { cottage: [], walk: [[8.5, 9.5], [10.5, 9.5]] },
    things: [{ kind: 'boat', x: 12.6, z: 4.6, yaw: 2.4 }, { kind: 'lamp', x: 9.5, z: 4.4 }] };
}

/** A cove: a horseshoe of sand round still water, a boathouse on it, a path up to the trees on the head. */
export function cove(): KeptIsle {
  const isle = soft(10.5, 11, 9.4, 8.4, 5.2);
  const height: Height = (x, z) => {
    const c = Math.hypot((x - 10.5) / 1.15, z - 6);
    if (c < 3.6 || (z < 5 && Math.abs(x - 10.5) < 3)) return 0;
    const d = isle(x, z);
    return c < 5 ? (d > 0 ? 1 : 0) : steps(d, 3, 0.18);
  };
  const p = makePlace('the cove', 21, 0xc07e, height, (b, roll) => {
    const { house, path, trees, dock } = kit(b);
    house(8, 11, BOARDS);
    dock(10, 8, 10, 9);
    path([10, 10], [9, 10], [10, 11], [10, 12], [10, 13], [11, 13], [12, 13], [13, 13], [14, 13]);
    trees([15, 12], [16, 10], [5, 12], [4, 10], [15, 14], [6, 14]);
    each(2, 12, 19, 19, (x, z) => { if (isle(x, z) > 0.16 && roll() < 0.3) trees([x, z]); });
    return [];
  });
  return { ...p, middle: { x: 10, z: 11 }, home: { cottage: [], walk: [] },
    things: [{ kind: 'boat', x: 13.6, z: 9.8, yaw: 2.7 }] };
}

/** Three pines on a rock, a scrap of beach with an old boat on it, a sea stack beside. */
export function pines(): KeptIsle {
  const p = makePlace('the three pines', 16, 0x3b1e, (x, z) => (off(x, z, 6, 7) < 1.9 ? 3 : off(x, z, 6.4, 7.4) < 2.9 ? 2 : off(x, z, 7.2, 7.8) < 4.1 + 0.3 * Math.sin(x * 2 + z) ? 1 : off(x, z, 13, 5) < 1.1 ? 3 : 0), (b) => {
    kit(b).trees([6, 7], [5, 6], [7, 6], [8, 8], [13, 5]);
    return [];
  }, (x, _z, h) => h > 1 && x > 11);
  return { ...p, middle: { x: 7, z: 7 }, home: { cottage: [], walk: [] },
    things: [{ kind: 'boat', x: 10, z: 9.2, yaw: 1.1 }] };
}

/** Standing stones: a grassy down, a path up from the beach into a ring of them, one fallen. */
export function stones(): KeptIsle {
  const isle = soft(8.5, 9, 7.4, 6.4, 1.9);
  const p = makePlace('the standing stones', 18, 0x57a4, (x, z) => (off(x, z, 8.5, 9.5) < 3 && isle(x, z) > 0 ? 3 : steps(isle(x, z), 2, 0.2)), (b) => {
    const { path, trees, pillar } = kit(b);
    const ring: [number, number, number, (1 | 2 | 3)?][] = [[7, 7, 2], [10, 7, 2], [11, 9, 1, 2], [10, 11, 2], [8, 12, 2], [6, 11, 1, 3], [6, 9, 2]];
    for (const [x, z, h, hurt] of ring) pillar(x, z, h, hurt);
    path([8, 4], [8, 5], [8, 6], [8, 7], [8, 8], [8, 9]);
    trees([13, 10], [4, 11], [13, 7]);
    return [];
  });
  return { ...p, middle: { x: 8, z: 9 } };
}

/** A chapel gone to ruin on its knoll: the great east arch still up, the nave's pillars falling away from it, the door's arch. */
export function chapel(): KeptIsle {
  const isle = soft(8.5, 9, 7.4, 6.6, 3.9);
  const p = makePlace('the old chapel', 18, 0xc4a9, (x, z) => (x >= 6 && x <= 10 && z >= 6 && z <= 12 && isle(x, z) > 0 ? 3 : steps(isle(x, z), 2, 0.18)), (b) => {
    const { path, trees, wall, pillar, stone } = kit(b);
    // (An arch needs stone on both hands; between pillars it comes down to the ground.)
    const arch = (z: number, h: number): void => {
      for (const x of [7, 9]) for (let y = 3; y < 3 + h; y++) stone(x, y, z);
      attempt(() => b.block('arch', 8, 2 + h, z, { color: STONE }));
    };
    arch(12, 4);
    arch(6, 2);
    pillar(7, 10, 3);
    pillar(9, 10, 3, 1);
    pillar(7, 8, 1, 3);
    pillar(9, 8, 2, 2);
    path([8, 4], [8, 5], [8, 6], [8, 7], [8, 8], [8, 9], [8, 10], [8, 11]);
    for (const x of [4, 5, 11, 12]) wall(x, 6, 'N');
    for (const z of [9, 10, 11]) wall(6, z, 'W');
    trees([12, 8], [4, 9], [13, 10], [5, 13], [11, 14]);
    return [];
  });
  return { ...p, middle: { x: 8, z: 9 } };
}
