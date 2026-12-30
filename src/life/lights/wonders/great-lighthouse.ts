// The Great Lighthouse's island and the last ring round it (World 04, 24; Lighthouses 11; docs/studio/areas/wonders/orders/
// 03-the-last-battle.md, the last goal). Owner: World.
//
// The ring, its gates, the drowned field and its outposts are numbers in ./great-lighthouse.plan.ts: what breaks of them is
// built here, the rest is drawn (./great-ring/great-ring.show.ts) over the land laid here.
//
// A mountain of rock in the sea: the island climbs in terraces from its beaches to a plateau sixteen levels up, a city of
// houses climbing the terraces all round, a harbour on the side toward home, where she comes up to it.
//
// The tower itself is drawn, not built (@/parts/lights/great/pharos, placed by ../lighthouses/towers.show.ts): it is taller
// than a world of blocks may be, and nothing breaks it. This recipe keeps its ground free, and says where its lamp is.
// What strikes it is asked of its drawn shape (../fighting/blast/solid.ts).
//
// Its light is the chain's Great one (World 04: @/world/big/lighthouses `wonderLights`), and it wakes once
// six wonders are lit (src/empire/lights/lighthouses, `lightsLit`).

import { CELL_H, columnIndex } from '@/core/grid';
import { DARK_STONE } from '@/core/whole';
import { PHAROS, PHAROS_FOOT } from '@/parts/lights/great/pharos';
import { slotOf } from '@/world/big/chart';
import type { Wonder } from '@/world/big/wonders';
import { ACROSS, BASTIONS, CITADELS, GATES, GENERATOR, INNER_BASTIONS, INNER, JAMB, ORIGIN, OUTER, OUTPOSTS, alongOf, basin, placeOf, ringLand, spotOf, WINCH, type Outpost, type Work } from './great-lighthouse.plan';
import { cornerLand } from './walled-city/plan';
import { walledCity } from './walled-city/walled-city';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

export { ACROSS };
const C = (ACROSS - 1) / 2;
const dist = (x: number, z: number): number => Math.hypot(x - C, z - C);
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The plateau's level (where the tower stands) and radius; the shore's. */
export const PLATEAU = 16;
const TOP_R = 10.5, SHORE = 29;
/** Toward home (north-west on the chart: the fire is toward the chart's middle): the harbour. */
const HOME = Math.PI * 1.25;

/** The island's edge at a bearing, a little ragged. */
const shoreAt = (a: number): number => SHORE + 1.2 * Math.sin(a * 5 + 0.7) + 0.7 * Math.sin(a * 9 + 2);
/** The land's level: sea, a beach, then terraces two levels a step up to the plateau. */
function levelOf(x: number, z: number): number {
  const d = dist(x, z), a = Math.atan2(z - C, x - C);
  if (d > SHORE + 2) return cornerLand(x, z, d);
  const edge = shoreAt(a);
  if (d > edge) return 0;
  if (d > edge - 1.6) return 1;
  if (d < TOP_R) return PLATEAU;
  const step = Math.floor((d - TOP_R) / ((edge - 1.6 - TOP_R) / 8));
  return Math.max(2, PLATEAU - 2 * (step + 1));
}

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 5;

/** The chart's columns its drawn tower stands on (no one builds there: src/app/lights.ts). */
export function pharosGround(): number[] {
  const { x, z } = slotOf('great-lighthouse')!, r = Math.ceil(PHAROS_FOOT), out: number[] = [];
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dz) < PHAROS_FOOT) out.push(columnIndex(x + dx, z + dz));
  return out;
}

/** `ring`: the last ring round the island too. */
export function makeGreatLighthouse(ring = true): Wonder {
  return onOwnMap(ACROSS, () => build(ring));
}

function build(ring: boolean): Wonder {
  const roll = dice(8048);
  // (Bare rock under the walls and where one fell in; low under them, so nothing shows where a wall is cut for her eye. An outpost's island
  // is no rock: its cliffs stood out of what is drawn over it.)
  const terrain = land(ACROSS, 8048, (x, z) => (ring || dist(x, z) <= SHORE + 2 ? levelOf(x, z) : 0), (x, z, h) => dist(x, z) <= SHORE + 2 && h >= 2 && DIRS.some(([dx, dz]) => levelOf(x + dx, z + dz) < h - 1));
  const b = builder(terrain, 'great-lighthouse');
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z));

  // The city climbing the terraces: houses packed in rings, a street round the front of every terrace, a flight
  // of steps up each riser on the way toward home and on the far side, gardens and trees here and there.
  const colors = [0, 5, 2, 6, 4, 1, 3, 7];
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    const h = b.ground(x, z);
    if (h < 2 || dist(x, z) > SHORE + 2 || dist(x, z) < PHAROS_FOOT || taken(x, h, z)) return;
    const a = Math.atan2(z - C, x - C);
    const front = DIRS.some(([dx, dz]) => b.ground(x + dx, z + dz) < h);
    const way = Math.abs(Math.sin((a - HOME) / 2)) < 0.035 || Math.abs(Math.cos((a - HOME) / 2)) < 0.035;
    if (way) {
      if (DIRS.some(([dx, dz]) => b.ground(x + dx, z + dz) === h + 1)) attempt(() => b.block('stairs', x, h, z));
      else attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, h, z), floor: 'path' }));
      return;
    }
    if (front) {
      attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, h, z), floor: 'path' }));
      return;
    }
    const pick = roll();
    if (pick < 0.08) return void attempt(() => b.block('tree', x, h, z));
    if (pick < 0.11) return void attempt(() => b.block('stall', x, h, z));
    if (pick < 0.14) return void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, h, z), floor: 'garden' }));
    // Higher up the hill, taller houses.
    const ring = Math.floor((dist(x, z) - TOP_R) / 3);
    const color = colors[(Math.floor(((a + Math.PI) / (Math.PI * 2)) * 24) * 3 + ring) % colors.length]!;
    const floors = 1 + (h >= 10 ? 1 : 0) + (roll() < 0.3 ? 1 : 0);
    for (let n = 0; n < floors; n++) attempt(() => styledAt(b, x, h + n, z, ring % 3 === 0 ? 3 : 6, color));
  });

  // The harbour toward home: landing stages out from the beach, palms along the shore.
  for (const side of [-0.1, 0.1]) {
    const a = HOME + side;
    for (let r = shoreAt(a) - 0.5; r < shoreAt(a) + 5; r += 0.7) {
      const x = Math.round(C + Math.cos(a) * r), z = Math.round(C + Math.sin(a) * r);
      if (b.ground(x, z) === 0) attempt(() => b.block('dock', x, 0, z));
    }
  }
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    if (b.ground(x, z) === 1 && dist(x, z) <= SHORE + 2 && !taken(x, 1, z) && roll() < 0.25) attempt(() => b.block('tree', x, 1, z));
  });
  if (ring) walledCity(b);
  // Its lamp and its top, as the drawn tower has them.
  const level = (y: number): number => Math.floor(PLATEAU + y / CELL_H), mid = Math.round(C);
  return { ...handOver(b, ACROSS, { x: mid, y: level(PHAROS.lamp), z: mid }), top: level(PHAROS.top) };
}

/** What breaks of the last ring (./great-lighthouse.plan.ts), in blocks: the gates, the batteries and bastions, the outposts, the generator. */
function theRing(b: ReturnType<typeof builder>): void {
  const GREY = DARK_STONE;
  const put = (kind: Parameters<typeof b.block>[0], x: number, y: number, z: number, color?: number): boolean => attempt(() => b.block(kind, x, y, z, color === undefined ? {} : { color }));
  /** Every column whose middle is within `rad` of a place of the plan, with its distance from it. */
  const round = (s: { bearing: number; r: number }, rad: number, f: (x: number, z: number, d: number) => void): void => {
    const p = placeOf(s), px = p.x - ORIGIN.x - 0.5, pz = p.z - ORIGIN.z - 0.5;
    each(Math.ceil(px - rad), Math.ceil(pz - rad), Math.floor(px + rad), Math.floor(pz + rad), (x, z) => {
      const d = Math.hypot(x - px, z - pz);
      if (d <= rad) f(x, z, d);
    });
  };
  const column = (x: number, z: number, to: number, color: number): void => {
    for (let y = b.ground(x, z); y < to; y++) put('marble', x, y, z, color);
  };
  const cell = (s: { bearing: number; r: number }): [number, number] => {
    const p = placeOf(s);
    return [Math.floor(p.x - ORIGIN.x), Math.floor(p.z - ORIGIN.z)];
  };
  const gun = (s: { bearing: number; r: number }, level: number): void => {
    const [x, z] = cell(s);
    // (Its colour said: left out it takes the dark stone's under it, which no gun has, and a save drops it.)
    put('cannon', x, level, z, 0);
  };
  const work = (w: Work): void => {
    round(w, w.rad, (x, z) => column(x, z, w.top, GREY));
    for (const g of w.guns) gun(g, w.top);
  };
  for (const g of GATES) {
    each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
      const s = spotOf(ORIGIN.x + x + 0.5, ORIGIN.z + z + 0.5), along = Math.abs(alongOf(s, g.bearing));
      if (s.r < g.leaf[0] || s.r >= g.leaf[1] || along > g.half + JAMB || b.ground(x, z) !== 0) return;
      column(x, z, g.top, GREY);
      if (g.ring === 'outer' && along <= WINCH.half) for (let y = g.top; y < g.top + WINCH.levels; y++) attempt(() => styledAt(b, x, y, z, 3, 2));
    });
  }
  for (const w of [...CITADELS, ...BASTIONS, ...INNER_BASTIONS]) work(w);
  for (const o of OUTPOSTS) outpost(o);
  round(GENERATOR, GENERATOR.rad, (x, z) => column(x, z, GENERATOR.top, GREY));

  function outpost(o: Outpost): void {
    const wall = (rad: number, to: number, hollow = 0): void => round(o, rad, (x, z, d) => {
      if (d >= hollow && b.ground(x, z) > 0) column(x, z, to, GREY);
    });
    if (o.kind === 'mirror') wall(2.5, o.top);
    else if (o.kind === 'flak') {
      wall(4.3, o.gunLevel);
      wall(1.6, o.top);
    } else if (o.kind === 'mortar') wall(6, o.top, 4.6);
    else {
      // The docks: works round three sides of the slip.
      const slip = (x: number, z: number): boolean => basin(o, ORIGIN.x + x + 0.5, ORIGIN.z + z + 0.5);
      round(o, o.island - 1.4, (x, z, d) => {
        if (b.ground(x, z) === 0 || (o.kind === 'prison' && d < o.island - 3.4 && !around(x, z))) return;
        column(x, z, o.top, GREY);
      });
      function around(x: number, z: number): boolean {
        return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => slip(x + dx!, z + dz!));
      }
    }
    if (o.kind === 'mortar') round(o, 3.6, (x, z) => column(x, z, o.gunLevel, GREY));
    for (const g of o.guns) gun(g, o.gunLevel);
  }
}
