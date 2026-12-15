// The Babel Spire (World 04; docs/studio/FIRST-PRINCIPLES.md, the far sea). Owner: World.
//
// The showcase's tower of Babel (server/showcase-fantasy.ts `babel`) grown to the chart's scale and finished: one
// round tower filling its island, six turns of a street winding up the outside from the harbour, every turn a
// tier of arcades eight levels high under a coping, a town on every terrace (houses in runs of one colour against
// the wall behind, a flight of steps wherever the street climbs, trees and stalls), and over the last turn the
// summit: a drum of arcades crowned with battlements, the lighthouse in the middle of its roof, the light at
// level 61. On three tiers the tower carries flat gallery ledges, two a tier on opposite sides, standing out
// over the turn below (`ledges`, handed over with the wonder), each with a short gun tower on it, a cannon on top.
//
// How it stands: every column of the tower has the level of its street (sea 0, shore 1, the street climbing
// RISE levels a turn). A column with a drop of two or more beside it is wall, built of arches from the foot of the
// drop; every other column is a floor of one arch, which hangs from the wall beside it (an arch may hang two
// squares out from anything solid, and no floor column is farther from a wall than that). The land under the
// tower is raised as high as its lowest wall's foot (to 16), out of sight, so the walls are no taller than they
// show. So nothing grows a post it was not built with.

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 56;
const C = (ACROSS - 1) / 2;
const TAU = Math.PI * 2;
const dist = (x: number, z: number): number => Math.hypot(x - C, z - C);
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The first turn's outer edge, a turn's width, the levels it climbs, the summit's radius (columns, levels). */
const R0 = 23, WIDE = 3, RISE = 8, CORE = 3.6;
/** The shore's edge. */
const SHORE = 26.2;
/** Where the street leaves the shore: north-west, toward home (radians, 0 east, a quarter south). */
const START = Math.PI * 1.25;
/** The summit: its drum's coping; the lighthouse stands on it. */
const DRUM = 57;
/** The arcades' stone, the coping's two tones. */
const STONE = 6, COPE = 3;
/** The tiers that carry gallery ledges (two each, on opposite sides). */
const GALLERY_TIERS = [1, 3, 4] as const;
/** (World 05) The storeys of the stone tower under each ledge's cannon. */
const GUN_TOWER = 2;

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeBabel(): Wonder {
  return onOwnMap(ACROSS, build);
}

/** How far out a column is, and how far round the turn from the foot of the street (0 to 1). */
function polar(x: number, z: number): [number, number] {
  return [dist(x, z), ((((Math.atan2(z - C, x - C) - START) % TAU) + TAU) % TAU) / TAU];
}
/** Which turn of the street a column is on (−1: outside the tower), and how far across it (0 at the outer edge). */
function turnOf(x: number, z: number): [number, number] {
  const [r, t] = polar(x, z);
  const s = (R0 - r) / WIDE - t;
  return [Math.floor(s), s - Math.floor(s)];
}
const inCore = (x: number, z: number): boolean => dist(x, z) < CORE;

/** The level of the top of every column: sea 0, shore 1, the street climbing RISE levels a turn; the summit's. */
function level(x: number, z: number): number {
  const [r, t] = polar(x, z);
  if (inCore(x, z)) return DRUM + 1;
  const [k] = turnOf(x, z);
  if (k < 0) return r < SHORE + 0.6 * Math.sin(Math.atan2(z - C, x - C) * 5) ? 1 : 0;
  return 1 + Math.floor(RISE * (k + t));
}
const lowest = (x: number, z: number): number => Math.min(level(x, z), ...DIRS.map(([dx, dz]) => level(x + dx, z + dz)));
/** A column with a drop of two or more beside it is wall: built of arches from the foot of the drop. */
const isWall = (x: number, z: number): boolean => level(x, z) - lowest(x, z) >= 2;

function build(): Wonder {
  const roll = dice(4804);
  const terrain = land(ACROSS, 4804, (x, z) => {
    const top = level(x, z);
    if (top <= 1) return top;
    // Inside the tower: as high as the lowest foot of its walls, out of sight under them.
    return Math.max(1, Math.min(16, top - 1, ...DIRS.map(([dx, dz]) => lowest(x + dx, z + dz))));
  });
  const b = builder(terrain, 'babel');

  // The arcades, tier on tier, under a coping of two tones; elsewhere a floor of one arch.
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const top = level(x, z);
    if (top <= b.ground(x, z)) return;
    if (isWall(x, z) || inCore(x, z)) {
      for (let y = b.ground(x, z); y < top - 1; y++) b.block('arch', x, y, z, { color: STONE });
      b.block('marble', x, top - 1, z, { color: (x + z) % 2 === 0 ? STONE : COPE });
    } else b.block('arch', x, top - 1, z, { color: STONE });
  });

  // The gallery ledges: on three tiers, two a tier on opposite sides, a flat deck three wide standing two squares
  // out from the tier's wall over the turn below, at the wall's top.
  const ledges: { x: number; y: number; z: number }[] = [];
  for (const k of GALLERY_TIERS) {
    // East and west on the first and the last, north and south between.
    for (const a of k === 3 ? [Math.PI / 2, Math.PI * 1.5] : [0, Math.PI]) {
      const ux = Math.cos(a), uz = Math.sin(a);
      // The tier's outer wall on that bearing: from outside in, the first wall column of turn k.
      let wall: [number, number] | null = null;
      for (let r = R0 + 1; r > CORE && !wall; r -= 0.25) {
        const x = Math.round(C + ux * r), z = Math.round(C + uz * r);
        if (turnOf(x, z)[0] === k && isWall(x, z)) wall = [x, z];
      }
      if (!wall) continue;
      const y = level(...wall) - 1;
      // Out along whichever of x or z the bearing leans, three wide across it.
      const [ox, oz] = Math.abs(ux) > Math.abs(uz) ? [Math.sign(ux), 0] : [0, Math.sign(uz)];
      const cells: [number, number][] = [];
      for (let out = 1; out <= 2; out++) for (let s = -1; s <= 1; s++) cells.push([wall[0] + ox * out + oz * s, wall[1] + oz * out + ox * s]);
      if (cells.some(([x, z]) => level(x, z) - 1 >= y)) continue;
      for (const [x, z] of cells) attempt(() => b.block('arch', x, y, z, { color: COPE }));
      ledges.push({ x: wall[0] + ox, y: y + 1, z: wall[1] + oz });
      // (World 05) Its gun: a short stone tower on the ledge's outer middle, a cannon on its top.
      const gx = wall[0] + ox * 2, gz = wall[1] + oz * 2;
      let up = 0;
      while (up < GUN_TOWER && attempt(() => b.block('tower', gx, y + 1 + up, gz, { color: COPE }))) up++;
      if (up === GUN_TOWER) attempt(() => b.block('cannon', gx, y + 1 + up, gz));
    }
  }

  // The street on the outer two thirds of every turn, a flight wherever it steps up; the town against the wall behind.
  const onStreet = (x: number, z: number): boolean => {
    const [k, f] = turnOf(x, z);
    return k >= 0 && !inCore(x, z) && f < 0.64;
  };
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z));
  const lay = (x: number, z: number): void => void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, level(x, z), z), floor: 'path' }));
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const [k, f] = turnOf(x, z);
    if (k < 0 || inCore(x, z)) return;
    const top = level(x, z);
    if (taken(x, top, z)) return;
    if (f < 0.64) {
      if (DIRS.some(([dx, dz]) => onStreet(x + dx, z + dz) && level(x + dx, z + dz) === top + 1)) attempt(() => b.block('stairs', x, top, z));
      else lay(x, z);
      return;
    }
    if (isWall(x, z)) return;
    // Houses in runs of one colour, a gap now and then for a tree or a stall.
    const [, t] = polar(x, z);
    const plot = Math.floor(t * (40 - 5 * k));
    const pick = (plot * 7 + k * 3) % 11;
    if (pick === 4) return void (roll() < 0.7 && attempt(() => b.block('tree', x, top, z)));
    if (pick === 9) return void (roll() < 0.5 && attempt(() => b.block('stall', x, top, z)));
    const color = [0, 6, 5, 2, 0, 5, 6, 0, 2, 1, 4][pick]!;
    const floors = 1 + ((plot * 5 + k) % 3 === 0 ? 1 : 0) + (roll() < 0.25 ? 1 : 0);
    for (let n = 0; n < floors; n++) if (!taken(x, top + n, z)) attempt(() => styledAt(b, x, top + n, z, 6, color));
  });

  // The summit: the drum's battlements (every other column of its rim a pillar's stump) and the lighthouse in
  // the middle of its roof.
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    if (inCore(x, z) && dist(x, z) >= CORE - 1.1 && (x + z) % 2 === 0) attempt(() => b.block('pillar', x, DRUM + 1, z));
  });
  const lx = Math.round(C), lz = Math.round(C);
  for (let y = DRUM + 1; y < DRUM + 5; y++) b.block('lighthouse', lx, y, lz);
  const light = { x: lx, y: DRUM + 4, z: lz };

  // The harbour where the street begins: landing stages out from the shore, stalls, palms round the island.
  const sx = C + Math.cos(START) * (SHORE - 1), sz = C + Math.sin(START) * (SHORE - 1);
  for (const side of [-3, 3]) {
    const a = START + side / SHORE;
    for (let r = SHORE - 0.5; r < SHORE + 4; r += 0.7) {
      const x = Math.round(C + Math.cos(a) * r), z = Math.round(C + Math.sin(a) * r);
      if (b.ground(x, z) === 0) attempt(() => b.block('dock', x, 0, z));
    }
  }
  for (const [dx, dz] of [[1, 0], [0, 1], [2, 1]] as const) attempt(() => b.block('stall', Math.round(sx) + dx, 1, Math.round(sz) + dz));
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    if (level(x, z) !== 1 || turnOf(x, z)[0] >= 0 || b.ground(x, z) !== 1 || taken(x, 1, z)) return;
    if (roll() < 0.3) attempt(() => b.block('tree', x, 1, z));
  });
  return { ...handOver(b, ACROSS, light), ledges };
}
