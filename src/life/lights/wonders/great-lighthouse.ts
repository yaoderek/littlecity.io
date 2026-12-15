// The Great Lighthouse (World 04; docs/studio/FIRST-PRINCIPLES.md, the last goal). Owner: World.
//
// A tower the size of a mountain on a mountain of rock: the island climbs in terraces from its beaches to a
// plateau sixteen levels up, a city of houses climbing the terraces all round; and out of the plateau the tower
// rises in four drums, each narrower than the one under it, every drum walled in arcades under a coping, with a
// walk round its top behind battlements, and on the last the lantern: the lighthouse itself, its light at the very top of the sky (level 63), above everything else in the world. A harbour on the side
// toward home, where she comes up to it.
//
// Its light is the chain's Great one (World 04: @/world/big/lighthouses `wonderLights`), and it lights last of
// all: not before every other light of the chain, the wonders' too, burns (the rules' `lighthouseRefuses`).
//
// How it stands: the drums are solid (stone through, an arcade round the outside), each standing on the one
// under it; the city stands on the land.

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 80;
const C = (ACROSS - 1) / 2;
const dist = (x: number, z: number): number => Math.hypot(x - C, z - C);
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The plateau's level and radius; the shore's. */
const PLATEAU = 16, TOP_R = 10.5, SHORE = 29;
/** The four drums: radius, first level, the level of the walk on top. The lantern from the last walk up. */
const DRUMS: readonly { r: number; from: number; walk: number }[] = [
  { r: 9.4, from: PLATEAU, walk: 31 },
  { r: 6.6, from: 31, walk: 46 },
  { r: 4.4, from: 46, walk: 55 },
  { r: 2.5, from: 55, walk: 60 },
];
const LANTERN = 60, LIGHT = 63;
/** The arcades' stone, the coping's, the city's colours. */
const STONE = 6, COPE = 3, BAND = 0;
/** Toward home (north-west on the chart: the fire is toward the chart's middle): the harbour. */
const HOME = Math.PI * 1.25;

/** The island's edge at a bearing, a little ragged. */
const shoreAt = (a: number): number => SHORE + 1.2 * Math.sin(a * 5 + 0.7) + 0.7 * Math.sin(a * 9 + 2);
/** The land's level: sea, a beach, then terraces two levels a step up to the plateau. */
function levelOf(x: number, z: number): number {
  const d = dist(x, z), a = Math.atan2(z - C, x - C);
  const edge = shoreAt(a);
  if (d > edge) return 0;
  if (d > edge - 1.6) return 1;
  if (d < TOP_R) return PLATEAU;
  const step = Math.floor((d - TOP_R) / ((edge - 1.6 - TOP_R) / 8));
  return Math.max(2, PLATEAU - 2 * (step + 1));
}

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeGreatLighthouse(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const roll = dice(8048);
  const terrain = land(ACROSS, 8048, levelOf, (x, z, h) => h >= 2 && DIRS.some(([dx, dz]) => levelOf(x + dx, z + dz) < h - 1));
  const b = builder(terrain, 'great-lighthouse');
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z));

  // The drums, one on another: stone through, the outside an arcade, a coping under the walk, battlements on its edge.
  DRUMS.forEach(({ r, from, walk }, k) => {
    const inner = k + 1 < DRUMS.length ? DRUMS[k + 1]!.r : 0;
    each(Math.floor(C - r - 1), Math.floor(C - r - 1), Math.ceil(C + r + 1), Math.ceil(C + r + 1), (x, z) => {
      const d = dist(x, z);
      if (d > r) return;
      const outside = d > r - 1.2;
      for (let y = Math.max(from, b.ground(x, z)); y < walk; y++) {
        if (y === walk - 1) b.block('marble', x, y, z, { color: (x + z) % 2 === 0 ? COPE : STONE });
        else if (outside) b.block('arch', x, y, z, { color: (y - from) % 5 === 4 ? BAND : STONE });
        else b.block('marble', x, y, z, { color: STONE });
      }
      // The walk round the top, beyond the next drum: battlements on its edge.
      if (outside && d > inner + 0.8 && (x + z) % 2 === 0) attempt(() => b.block('pillar', x, walk, z));
    });
  });

  // The lantern: the lighthouse itself, standing on the last walk, its light at the top of the sky.
  const lx = Math.round(C), lz = Math.round(C);
  for (let y = LANTERN; y <= LIGHT; y++) b.block('lighthouse', lx, y, lz);
  const light = { x: lx, y: LIGHT, z: lz };

  // The city climbing the terraces: houses packed in rings, a street round the front of every terrace, a flight
  // of steps up each riser on the way toward home and on the far side, gardens and trees here and there.
  const colors = [0, 5, 2, 6, 4, 1, 3, 7];
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    const h = b.ground(x, z);
    if (h < 2 || dist(x, z) < DRUMS[0]!.r + 0.6 || taken(x, h, z)) return;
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
    if (b.ground(x, z) === 1 && !taken(x, 1, z) && roll() < 0.25) attempt(() => b.block('tree', x, 1, z));
  });
  return handOver(b, ACROSS, light);
}
