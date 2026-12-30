// The Great Lighthouse's island and the walled city round it (World 04, 25; Lighthouses 11; docs/studio/areas/wonders/orders/
// 04-the-walled-city.md). Owner: World.
//
// The city is all blocks: ./walled-city.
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
import { PHAROS, PHAROS_FOOT } from '@/parts/lights/great/pharos';
import { slotOf } from '@/world/big/chart';
import type { Wonder } from '@/world/big/wonders';
import { ACROSS } from './great-lighthouse.plan';
import { cityLand, fromWall, GREATEST } from './walled-city/whole';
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
const ragged = (a: number): number => SHORE + 1.2 * Math.sin(a * 5 + 0.7) + 0.7 * Math.sin(a * 9 + 2);
/** (Fighting 56) Water kept between the island and the inner wall's line, and the greatest dome's rock (its radius with it): her largest ship sails all the way round. */
const CLEAR = { wall: 11, dome: 19.5 } as const;
const BEARINGS = 360;
let shores: Float32Array | null = null;
/** The island's edge in the walled city: drawn in where the wall or the dome's rock lies close. */
function shoreAt(a: number): number {
  shores ??= Float32Array.from({ length: BEARINGS }, (_, i) => {
    const b = (i / BEARINGS) * Math.PI * 2, most = ragged(b);
    for (let r = PLATEAU + 2; r < most; r += 0.25) {
      const x = C + Math.cos(b) * r, z = C + Math.sin(b) * r;
      if (fromWall('inner', Math.round(x), Math.round(z)) < CLEAR.wall || Math.hypot(x - GREATEST.x, z - GREATEST.z) < CLEAR.dome) return r;
    }
    return most;
  });
  return shores[((Math.round((a / (Math.PI * 2)) * BEARINGS) % BEARINGS) + BEARINGS) % BEARINGS]!;
}
/** The land's level: sea, a beach, then terraces two levels a step up to the plateau. */
function levelOf(x: number, z: number, ring = true): number {
  const d = dist(x, z), a = Math.atan2(z - C, x - C);
  if (d > SHORE + 2) return cityLand(x, z, d);
  const edge = ring ? shoreAt(a) : ragged(a);
  if (d > edge) return 0;
  if (d > edge - 1.6) return 1;
  if (d < TOP_R) return PLATEAU;
  const step = Math.floor((d - TOP_R) / ((edge - 1.6 - TOP_R) / 8));
  return Math.max(2, PLATEAU - 2 * (step + 1));
}

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 8;

/** The chart's columns its drawn tower stands on (no one builds there: src/app/lights.ts). */
export function pharosGround(): number[] {
  const { x, z } = slotOf('great-lighthouse')!, r = Math.ceil(PHAROS_FOOT), out: number[] = [];
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dz) < PHAROS_FOOT) out.push(columnIndex(x + dx, z + dz));
  return out;
}

/** `ring`: the walled city round the island too. */
export function makeGreatLighthouse(ring = true): Wonder {
  return onOwnMap(ACROSS, () => build(ring));
}

function build(ring: boolean): Wonder {
  const roll = dice(8048);
  const terrain = land(ACROSS, 8048, (x, z) => (ring || dist(x, z) <= SHORE + 2 ? levelOf(x, z, ring) : 0), (x, z, h) => dist(x, z) <= SHORE + 2 && h >= 2 && DIRS.some(([dx, dz]) => levelOf(x + dx, z + dz, ring) < h - 1));
  const b = builder(terrain, 'great-lighthouse');
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z));

  // The old town climbing the terraces: houses packed in rings, a street round the front of every terrace, a flight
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
    const shore = ring ? shoreAt(a) : ragged(a);
    for (let r = shore - 0.5; r < shore + (ring ? 2 : 5); r += 0.7) {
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
