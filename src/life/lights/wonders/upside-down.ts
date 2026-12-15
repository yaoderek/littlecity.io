// The Upside-Down City (World 03; docs/studio/FIRST-PRINCIPLES.md, the middle sea). Owner: World.
//
// The showcase's upside-down town (server/showcase-fantasy.ts `upsideDown`) grown wilder: a crag of rock out of
// the sea, a stone stalk standing on it with a stair winding up round it, and balanced on the stalk's tip a
// whole city on a pyramid stood on its point: ten tiers of arcades widening upward, forty squares across at
// the top, a town of white houses and blue roofs on it, a church, a clock tower, windmills at its corners,
// fields round its edge and fishers' huts bracketed out over the drop letting their ladders down to the sea.
// And out of the town's square the stalk goes on up: a second, smaller city on its own upturned pyramid
// balanced on the first, and over that, at the stalk's top, the light.
//
// Every tier is built as the showcase builds it, a full floor of arches and a rim over it, each tier two
// squares wider all round than the one under it, so every arch hangs at most two squares out from what carries
// it and nothing grows a pier to the sea.

import type { TownBuilder } from '@/scenario/builder';
import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 64;
/** The stalk's column. */
const M = 32;
/** The crag's top, the lower pyramid's point, its tiers; the town's level follows. */
const CRAG = 6, LOW = 18, TIERS = 10;
const TOWN = LOW + TIERS * 2;
/** The upper city: its stalk from the town, its pyramid's point, its tiers. */
const HIGH = TOWN + 6, HIGH_TIERS = 4;
const HIGH_TOWN = HIGH + HIGH_TIERS * 2;

/** How many squares a column is from the stalk, counted along the grid: the tiers are squares set cornerwise. */
const around = (x: number, z: number): number => Math.abs(x - M) + Math.abs(z - M);
const far = (x: number, z: number): number => Math.max(Math.abs(x - M), Math.abs(z - M));
const dist = (x: number, z: number): number => Math.hypot(x - M, z - M);

const ARCH = 5, STONE = 0;

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeUpsideDown(): Wonder {
  return onOwnMap(ACROSS, build);
}

/**
 * An upturned pyramid: tier k (1 to `tiers`) a floor of arches at `y0 + 2(k - 1)` out to 2k squares from the
 * stalk and a rim over it; the last tier's top a floor for the town, a block of house under every house the town
 * will stand (a house straight on arches is taken for a shop on a bridge).
 */
function pyramid(b: TownBuilder, y0: number, tiers: number, home: (x: number, z: number) => boolean): void {
  const out = tiers * 2;
  for (let k = 1; k <= tiers; k++) {
    const y = y0 + 2 * (k - 1);
    each(M - out, M - out, M + out, M + out, (x, z) => {
      const a = around(x, z);
      if (a > 2 * k) return;
      if (y >= b.ground(x, z) && !b.world.blocks.has(b.cell(x, y, z))) b.block('arch', x, y, z, { color: ARCH });
      if (k < tiers && a < 2 * k - 1) return;
      if (b.world.blocks.has(b.cell(x, y + 1, z))) return;
      if (k === tiers && home(x, z)) styledAt(b, x, y + 1, z, 0, 7);
      else b.block('arch', x, y + 1, z, { color: ARCH });
    });
  }
}

function build(): Wonder {
  const roll = dice(4803);
  // The crag: a rock out of the sea, the stalk's foot on its top; a beach round it and a few rocks offshore.
  const terrain = land(
    ACROSS,
    4803,
    (x, z) => {
      const d = dist(x, z) + 0.9 * Math.sin(Math.atan2(z - M, x - M) * 3 + 1) + 0.5 * Math.sin(Math.atan2(z - M, x - M) * 5);
      if (far(x, z) <= 1) return CRAG;
      if (far(x, z) === 2) return CRAG - 1;
      return d < 4.2 ? 4 : d < 5.6 ? 3 : d < 7.6 ? 2 : d < 10.2 ? 1 : Math.hypot(x - 50, z - 15) < 2.2 || Math.hypot(x - 12, z - 47) < 1.8 ? 1 : 0;
    },
    (x, z, h) => h >= 3,
  );
  const b = builder(terrain, 'upside-down');

  // The stalk: stone, three square, from the crag to the lower pyramid's point (and on up through the town).
  for (let y = CRAG; y < LOW; y++) each(M - 1, M - 1, M + 1, M + 1, (x, z) => b.block('marble', x, y, z, { color: STONE }));
  // The stair round it: a step on every square of the ring round the stalk, one up each, from the crag to the point.
  const ring: [number, number][] = [];
  for (let x = M - 2; x <= M + 2; x++) ring.push([x, M + 2]);
  for (let z = M + 1; z >= M - 2; z--) ring.push([M + 2, z]);
  for (let x = M + 1; x >= M - 2; x--) ring.push([x, M - 2]);
  for (let z = M - 1; z <= M + 1; z++) ring.push([M - 2, z]);
  for (let i = 0; i < LOW - CRAG; i++) {
    const [sx, sz] = ring[i % ring.length]!;
    const y = CRAG - 1 + i;
    attempt(() => b.block('marble', sx, y, sz, { color: STONE }));
    attempt(() => b.block('stairs', sx, y + 1, sz));
  }

  // The lower city's plan, decided before its floor is laid: a square round the stalk, avenues to the four
  // corners and two roads round, houses in the blocks between, fields along the edge.
  const OUT = TIERS * 2;
  const use = (x: number, z: number): 'plaza' | 'path' | 'house' | 'garden' => {
    const a = around(x, z), f = far(x, z);
    if (f <= 3) return 'plaza';
    if (a >= OUT - 2) return 'garden';
    if (x === M || z === M || f === 7 || f === 13) return 'path';
    return 'house';
  };
  const at = (x: number, z: number): number => x + z * ACROSS;
  // What is not an ordinary house: the church and its spire, the clock tower, a windmill at each corner, the
  // huts over the edge.
  const CHURCH = [[M - 5, M + 5], [M - 6, M + 5], [M - 5, M + 6], [M - 6, M + 6]] as const;
  const SPIRE = [M - 4, M + 5] as const, CLOCK = [M + 5, M - 5] as const;
  const MILLS = [[M + OUT - 4, M], [M - OUT + 4, M], [M, M + OUT - 4], [M, M - OUT + 4]] as const;
  const LADDERS = [[M + 10, M + 10], [M - 10, M + 10]] as const;
  const kept = new Set([...CHURCH, SPIRE, CLOCK, ...MILLS, ...LADDERS].map(([x, z]) => at(x, z)));
  const homes = new Map<number, number>(); // column → storeys
  each(M - OUT, M - OUT, M + OUT, M + OUT, (x, z) => {
    if (around(x, z) > OUT || use(x, z) !== 'house' || kept.has(at(x, z))) return;
    const inner = far(x, z) < 7;
    if (roll() < (inner ? 0.85 : 0.65)) homes.set(at(x, z), 1 + (roll() < (inner ? 0.7 : 0.35) ? 1 : 0) + (inner && roll() < 0.35 ? 1 : 0));
  });
  for (const [x, z] of CHURCH) homes.set(at(x, z), 2);
  pyramid(b, LOW, TIERS, (x, z) => homes.has(at(x, z)));
  const church = new Set(CHURCH.map(([x, z]) => at(x, z)));
  town(b, roll, TOWN, OUT, use, homes, (x, z) => kept.has(at(x, z)) && !church.has(at(x, z)), at);
  for (let n = 0; n < 9; n++) attempt(() => b.block('tower', CLOCK[0], TOWN + n, CLOCK[1], { color: 0 }));
  for (let n = 0; n < 6; n++) attempt(() => b.block('tower', SPIRE[0], TOWN + n, SPIRE[1], { color: 5 }));
  for (const [x, z] of MILLS) for (let n = 0; n < 2; n++) attempt(() => b.block('windmill', x, TOWN + n, z));
  // The way up: a hut bracketed out from the edge with nothing under it but the sea is a fisher's hut on stilts,
  // and lets its ladder down all the way to the water.
  for (const [lx, lz] of LADDERS) {
    const sx = Math.sign(lx - M), sz = Math.sign(lz - M);
    for (let n = 0; n < 2; n++) attempt(() => styledAt(b, lx, TOWN + n, lz, 1, 5));
    attempt(() => styledAt(b, lx + (Math.abs(lx - M) > Math.abs(lz - M) ? sx : 0), TOWN, lz + (Math.abs(lx - M) > Math.abs(lz - M) ? 0 : sz), 2, 2));
  }

  // The upper city: the stalk on up out of the square, its own pyramid, a hamlet on it, and the light on top.
  for (let y = TOWN; y < HIGH; y++) each(M - 1, M - 1, M + 1, M + 1, (x, z) => b.block('marble', x, y, z, { color: STONE }));
  const HOUT = HIGH_TIERS * 2;
  const highHome = (x: number, z: number): boolean => {
    const a = around(x, z);
    return a >= 3 && a <= HOUT - 2 && (x + 2 * z) % 3 !== 0;
  };
  pyramid(b, HIGH, HIGH_TIERS, highHome);
  each(M - HOUT, M - HOUT, M + HOUT, M + HOUT, (x, z) => {
    const a = around(x, z);
    if (a > HOUT) return;
    if (a <= 1) return;
    if (highHome(x, z)) {
      const floors = a <= 4 ? 2 : 1 + (roll() < 0.4 ? 1 : 0);
      for (let n = 0; n < floors; n++) attempt(() => styledAt(b, x, HIGH_TOWN + n, z, 1, [5, 0, 2, 5][(x + z) % 4]!));
    } else if (a === HOUT) {
      attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, HIGH_TOWN, z), floor: 'garden' }));
      if (roll() < 0.5) attempt(() => b.block('tree', x, HIGH_TOWN, z));
    } else attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, HIGH_TOWN, z), floor: 'plaza' }));
  });
  // The light, at the stalk's top: a stone foot and the lantern.
  each(M - 1, M - 1, M + 1, M + 1, (x, z) => void (around(x, z) <= 1 && attempt(() => b.block('marble', x, HIGH_TOWN, z, { color: STONE }))));
  for (let y = HIGH_TOWN + 1; y <= HIGH_TOWN + 4; y++) b.block('lighthouse', M, y, M);
  const light = { x: M, y: HIGH_TOWN + 4, z: M };

  // The crag: palms on the beach, a landing stage, a raft under each ladder.
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    const h = b.ground(x, z);
    if (h >= 1 && h <= 3 && far(x, z) > 2 && roll() < 0.3) attempt(() => b.block('tree', x, h, z));
  });
  let shore = M + 3;
  while (b.ground(M, shore) > 0) shore++;
  for (let z = shore; z < shore + 5; z++) attempt(() => b.block('dock', M, 0, z));
  return handOver(b, ACROSS, light);
}

/** The lower city on its pyramid's top (the showcase's town, grown). */
function town(
  b: TownBuilder,
  roll: () => number,
  y: number,
  out: number,
  use: (x: number, z: number) => 'plaza' | 'path' | 'house' | 'garden',
  homes: Map<number, number>,
  skip: (x: number, z: number) => boolean,
  at: (x: number, z: number) => number,
): void {
  const lay = (floor: 'plaza' | 'path' | 'garden', x: number, z: number): void => void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor }));
  each(M - out, M - out, M + out, M + out, (x, z) => {
    if (around(x, z) > out || far(x, z) <= 1 || skip(x, z)) return;
    const what = use(x, z);
    const floors = homes.get(at(x, z));
    if (floors !== undefined) {
      // White and pale walls under blue roofs; one colour to a little block of the plan, so neighbours join.
      const color = [5, 0, 5, 2, 5, 3, 1][(Math.floor(x / 2) * 3 + Math.floor(z / 2) * 5) % 7]!;
      for (let n = 0; n < floors; n++) attempt(() => styledAt(b, x, y + n, z, 1, color));
    } else if (what === 'garden') {
      lay('garden', x, z);
      if (roll() < 0.45) attempt(() => b.block('tree', x, y, z));
    } else if (what === 'house') {
      lay('path', x, z);
      if (roll() < 0.3) attempt(() => b.block('tree', x, y, z));
    } else lay(what, x, z);
  });
  // The square round the stalk: fountains and stalls.
  for (const [dx, dz] of [[3, 3], [-3, -3], [3, -3], [-3, 3]] as const) attempt(() => b.block('fountain', M + dx, y, M + dz));
  for (const [dx, dz] of [[2, 3], [-3, 2], [3, -2], [-2, -3], [0, 3], [3, 0]] as const) attempt(() => b.block('stall', M + dx, y, M + dz));
}
