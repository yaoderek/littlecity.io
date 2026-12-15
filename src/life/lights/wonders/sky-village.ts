// The Sky Village (World 03; docs/studio/FIRST-PRINCIPLES.md, the middle sea). Owner: World.
//
// The showcase's sky village (server/showcase-water.ts `skyVillage`) grown to the chart's scale: some fifty
// houses on slabs at the tops of tall pillars standing out of the sea, on a grid six squares apart, in three
// rings that climb toward the middle in tiers six levels apart. Along a tier every neighbour is joined to the
// next by an arch bridge; from tier to tier only along the four spokes, at the higher one's first floor (the
// house at each end rising a storey above its bridge, so the houses where a spoke climbs are tall and narrow).
// In the middle a small island, a stone stair tower with a stair winding up it to the hub the inner bridges
// meet at, and out of the hub the highest pillar of all, a slab on its top and the light on the slab.
//
// Every slab hangs from its one pillar by a cross of marble (a slab laid straight on the pillar grows a leg
// of its own under each corner), and no bridge spans more than three squares, so nothing grows a pier it was
// not built with.

import type { TownBuilder } from '@/scenario/builder';
import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 64;
/** The middle; the grid's spacing; how far out (in steps of the grid) the village reaches. */
const M = 32, STEP = 6, REACH = 4.25;
/** The hub's deck level; the highest pillar's slab. */
const HUB = 31, SPIRE = 47;
/** A platform's deck: the hub's tier round the middle, then a tier six lower for each ring out. */
const tierOf = (i: number, j: number): number => {
  const r = Math.hypot(i, j);
  return r < 1.6 ? HUB : r < 2.95 ? HUB - 6 : HUB - 12;
};
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeSkyVillage(): Wonder {
  return onOwnMap(ACROSS, build);
}

/** A platform: its place on the grid and the level of its deck (the top of its slab is `top - 1`). */
interface Plat {
  i: number;
  j: number;
  top: number;
}

function build(): Wonder {
  const roll = dice(4402);
  const at = (i: number): number => M + STEP * i;
  const terrain = land(
    ACROSS,
    4402,
    (x, z) => {
      const d = Math.hypot(x - M, z - M) + 0.8 * Math.sin(Math.atan2(z - M, x - M) * 3 + 0.4);
      return d < 3.6 ? 3 : d < 5.4 ? 2 : d < 8.4 ? 1 : 0;
    },
    (x, z, h) => h >= 3 && Math.max(Math.abs(x - M), Math.abs(z - M)) <= 2,
  );
  const b = builder(terrain, 'sky-village');

  // The platforms: every place of the grid within REACH of the middle (but the far corners), the hub in the
  // middle, in three rings, each a tier six levels under the one inside it.
  const plats: Plat[] = [];
  for (let j = -4; j <= 4; j++) {
    for (let i = -4; i <= 4; i++) {
      const r = Math.hypot(i, j);
      if (r > REACH || (r > 4.05 && i !== 0 && j !== 0)) continue;
      plats.push({ i, j, top: tierOf(i, j) });
    }
  }
  const find = (i: number, j: number): number => plats.findIndex((p) => p.i === i && p.j === j);

  // The stair tower: stone, three square, from the island to the hub, a stair winding up round it.
  const ground = b.ground(M, M);
  for (let y = ground; y < HUB - 1; y++) each(M - 1, M - 1, M + 1, M + 1, (x, z) => b.block('marble', x, y, z, { color: 0 }));
  const ring: [number, number][] = [];
  for (let x = M - 2; x <= M + 2; x++) ring.push([x, M + 2]);
  for (let z = M + 1; z >= M - 2; z--) ring.push([M + 2, z]);
  for (let x = M + 1; x >= M - 2; x--) ring.push([x, M - 2]);
  for (let z = M - 1; z <= M + 1; z++) ring.push([M - 2, z]);
  for (let i = 0; i < HUB - 2 - b.ground(M - 2, M + 2); i++) {
    const [sx, sz] = ring[i % ring.length]!;
    const y = b.ground(M - 2, M + 2) + i;
    if (y < b.ground(sx, sz)) continue;
    attempt(() => b.block('marble', sx, y, sz, { color: 0 }));
    attempt(() => b.block('stairs', sx, y + 1, sz));
  }

  // The pillars and their slabs.
  for (const { i, j, top } of plats) {
    const px = at(i), pz = at(j);
    if (i !== 0 || j !== 0) for (let y = b.ground(px, pz); y < top - 2; y++) b.block('pillar', px, y, pz);
    slab(b, px, top - 2, pz);
  }

  // A bridge joins each pair of neighbours, at the first floor of the higher one: the house at each end rises a
  // storey above it.
  const arms = plats.map(() => new Map<string, number>());
  const links: [number, number, number, number, number][] = [];
  plats.forEach(({ i, j, top }, n) => {
    for (const [di, dj] of [[1, 0], [0, 1]] as const) {
      const m = find(i + di, j + dj);
      // Along a tier, every neighbour; from tier to tier, only along the four spokes.
      if (m < 0 || (plats[m]!.top !== top && i + di !== 0 && j + dj !== 0)) continue;
      const y = Math.max(top, plats[m]!.top);
      arms[n]!.set(`${di},${dj}`, y + 2 - top);
      arms[m]!.set(`${-di},${-dj}`, y + 2 - plats[m]!.top);
      links.push([at(i) + di * 2, at(j) + dj * 2, di, dj, y]);
    }
  });
  const colors = [2, 4, 0, 3, 6, 1, 5, 7];
  plats.forEach(({ i, j, top }, n) => {
    const px = at(i), pz = at(j);
    const color = colors[(n * 3) % colors.length]!;
    let tallest = 1;
    for (const [dir, floors] of arms[n]!) {
      const [di, dj] = dir.split(',').map(Number) as [number, number];
      for (let f = 0; f < floors; f++) styledAt(b, px + di, top + f, pz + dj, 0, color);
      tallest = Math.max(tallest, floors);
    }
    if (i === 0 && j === 0) return;
    const floors = tallest + (roll() < 0.5 ? 1 : 0);
    for (let f = 0; f < floors; f++) styledAt(b, px, top + f, pz, 0, color);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) if (roll() < 0.5) attempt(() => b.block('tree', px + cx, top, pz + cz));
  });
  for (const [x0, z0, di, dj, y] of links) for (let s = 0; s < 3; s++) b.block('arch', x0 + di * s, y, z0 + dj * s);

  // The highest pillar: out of the hub, a slab on its top and the light on the slab.
  for (let y = HUB; y < SPIRE - 2; y++) b.block('pillar', M, y, M);
  slab(b, M, SPIRE - 2, M);
  for (let y = SPIRE; y < SPIRE + 4; y++) b.block('lighthouse', M, y, M);
  const light = { x: M, y: SPIRE + 3, z: M };
  for (const [cx, cz] of [[-1, -1], [1, 1]] as const) attempt(() => b.block('tree', M + cx, SPIRE, M + cz));

  // Below: a landing stage, a path to the foot of the stair, palms and a cottage or two on the island.
  let shore = M + 3;
  while (b.ground(M, shore) > 0) shore++;
  for (let z = shore; z < shore + 5; z++) attempt(() => b.block('dock', M, 0, z));
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    const h = b.ground(x, z);
    if (h === 0 || Math.max(Math.abs(x - M), Math.abs(z - M)) <= 2 || b.world.blocks.has(b.cell(x, h, z))) return;
    if (roll() < 0.18) attempt(() => b.block('tree', x, h, z));
  });
  return handOver(b, ACROSS, light);
}

/** A slab at `y` (a cross of marble) and `y + 1` (three square) round (x, z), carried by what is under its middle. */
function slab(b: TownBuilder, x: number, y: number, z: number): void {
  attempt(() => b.block('marble', x, y, z, { color: 0 }));
  for (const [dx, dz] of DIRS) attempt(() => b.block('marble', x + dx, y, z + dz, { color: 0 }));
  each(x - 1, z - 1, x + 1, z + 1, (mx, mz) => void attempt(() => b.block('marble', mx, y + 1, mz, { color: 0 })));
}
