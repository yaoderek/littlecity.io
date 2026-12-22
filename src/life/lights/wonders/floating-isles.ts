// The Floating Isles (World 04; docs/studio/FIRST-PRINCIPLES.md, the far sea). Owner: World.
//
// Six islands hanging in the air over the sea at six heights, climbing round the slot to the highest in the
// middle. Each is a crag of stone turned point down, wide and ragged at the top and narrowing to a point, and
// from the point a chain of stone goes straight down into the sea: what holds it. On every top a village (a
// green, houses in a ring round a little square, trees along the edge, a windmill on the bigger ones), a brook
// running across the green to the edge and over it, falling all the way to the sea; rope bridges sagging from
// isle to isle; and on the highest, in the middle of its square, the lighthouse. On every rim a short stone gun
// tower, a cannon on its top, looking out to sea (World 05; two on the highest).
//
// How it stands: every isle is built of stone level by level from its point up, each level no more than a
// square wider all round than the one under it (a block may stand out a square from a neighbour that sits on
// something, the game draws a bracket), so nothing grows a post to the sea (arches would: a floor of them
// hanging out grows a pier wherever two of its runs meet); the chain stands on the sea floor under the point. The falls and the rope
// bridges are drawn, not built (floating-isles.show.ts): a bridge of blocks that long would grow piers, and
// the game has no falling water. Where they are is worked out here from the isles alone (`islesFalls`,
// `islesBridges`), so the drawing and the building agree.

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 56;

/** An isle: the middle of its top, the level of its green, its radius there, the turn of its raggedness. */
export interface Isle {
  x: number;
  z: number;
  top: number;
  r: number;
  phase: number;
}
/** Climbing round the slot, the highest in the middle (it carries the light). */
export const ISLES: readonly Isle[] = [
  { x: 13, z: 14, top: 22, r: 6.4, phase: 0.3 },
  { x: 11, z: 39, top: 28, r: 6.2, phase: 1.9 },
  { x: 30, z: 45, top: 34, r: 7.2, phase: 3.1 },
  { x: 45, z: 35, top: 40, r: 6.4, phase: 4.4 },
  { x: 41, z: 12, top: 46, r: 6.6, phase: 5.2 },
  { x: 27, z: 26, top: 52, r: 7.4, phase: 2.5 },
];
const HIGHEST = ISLES.length - 1;
/** How much narrower each level down (columns a level). */
const TAPER = 0.8;
/** The rock's two tones (stone ramp), the chain's. */
const ROCK = 6, ROCK_DARK = 7, CHAIN = 4;
/** (World 05) The storeys of the stone tower under each rim gun's cannon. */
const GUN_TOWER = 2;
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** How far out an isle reaches at a bearing, `down` levels under its green (0 at the top); its ragged edge. */
function reach(isle: Isle, a: number, down: number): number {
  const ragged = 1 + 0.13 * Math.sin(3 * a + isle.phase) + 0.08 * Math.sin(7 * a + 2 * isle.phase) + 0.05 * Math.sin(11 * a + isle.phase * 3);
  return (isle.r - down * TAPER) * ragged;
}
/** Is the column in the isle, `down` levels under its green? */
function inIsle(isle: Isle, x: number, z: number, down: number): boolean {
  const dx = x - isle.x, dz = z - isle.z;
  return Math.hypot(dx, dz) <= reach(isle, Math.atan2(dz, dx), down) || (dx === 0 && dz === 0);
}
/** How many levels the isle goes down from its green to its point. */
export const depthOf = (isle: Isle): number => Math.ceil(isle.r / TAPER);

/**
 * The isle's rock, level by level from its point (the chain's top) up to its green: the columns of each. A
 * level is no wider than a square all round than the one under it, so every square of it either sits on the
 * rock below or is bracketed out from a neighbour that does (the game draws a bracket).
 */
const crags = new Map<Isle, Set<string>[]>();
function crag(isle: Isle): Set<string>[] {
  const known = crags.get(isle);
  if (known) return known;
  const levels: Set<string>[] = [];
  let under = new Set<string>([`${isle.x},${isle.z}`]);
  const span = Math.ceil(isle.r * 1.3);
  for (let down = depthOf(isle); down >= 0; down--) {
    const here = new Set<string>();
    const want = (x: number, z: number): boolean => inIsle(isle, x, z, down);
    const sits = (x: number, z: number): boolean => under.has(`${x},${z}`) && want(x, z);
    for (let z = isle.z - span; z <= isle.z + span; z++)
      for (let x = isle.x - span; x <= isle.x + span; x++)
        if (want(x, z) && (sits(x, z) || DIRS.some(([dx, dz]) => sits(x + dx, z + dz)))) here.add(`${x},${z}`);
    levels.push(here);
    under = here;
  }
  crags.set(isle, levels);
  return levels;
}

/** Where a column on an isle's green meets its edge going out at a bearing: the last column still on it. */
function edgeAt(isle: Isle, a: number): [number, number] {
  const green = crag(isle).at(-1)!;
  let last: [number, number] = [isle.x, isle.z];
  for (let r = 0; r < isle.r * 2; r += 0.25) {
    const x = Math.round(isle.x + Math.cos(a) * r), z = Math.round(isle.z + Math.sin(a) * r);
    if (!green.has(`${x},${z}`)) break;
    last = [x, z];
  }
  return last;
}

/** A waterfall: the column of the brook's last square at the edge (its water at level `y`), and which way it falls. */
export interface Fall {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
}
/** Where each isle's brook goes over the edge (own-map columns): outward, away from the middle. */
export function islesFalls(): Fall[] {
  return ISLES.map((isle, i) => {
    const a = i === HIGHEST ? Math.PI * 0.8 : Math.atan2(isle.z - ACROSS / 2, isle.x - ACROSS / 2) + 0.5;
    const [x, z] = edgeAt(isle, a);
    const ux = Math.cos(a), uz = Math.sin(a);
    const [dx, dz] = Math.abs(ux) > Math.abs(uz) ? [Math.sign(ux), 0] : [0, Math.sign(uz)];
    return { x, y: isle.top, z, dx, dz };
  });
}

/** A rope bridge: from the edge of one isle's green to the edge of another's (own-map columns, the decks' levels). */
export interface RopeBridge {
  a: { x: number; y: number; z: number };
  b: { x: number; y: number; z: number };
}
/** Round the ring from the lowest isle up, each to the next, and from the last across to the middle. */
export const SPANS: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
export function islesBridges(): RopeBridge[] {
  return SPANS.map(([i, j]) => {
    const p = ISLES[i]!, q = ISLES[j]!;
    const a = Math.atan2(q.z - p.z, q.x - p.x);
    const [ax, az] = edgeAt(p, a);
    const [bx, bz] = edgeAt(q, a + Math.PI);
    return { a: { x: ax, y: p.top, z: az }, b: { x: bx, y: q.top, z: bz } };
  });
}

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeFloatingIsles(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const roll = dice(5606);
  // Open sea under them, but a skerry where each chain goes in.
  const terrain = land(
    ACROSS,
    5606,
    (x, z) => (ISLES.some((isle) => Math.hypot(x - isle.x, z - isle.z) < 1.6) ? 1 : 0),
    (x, z, h) => h >= 1,
  );
  const b = builder(terrain, 'floating-isles');
  const floor = (x: number, y: number, z: number, kind: 'path' | 'plaza' | 'garden' | 'field'): void =>
    void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor: kind }));
  const falls = islesFalls();
  const bridges = islesBridges();
  let light = { x: 0, y: 0, z: 0 };

  ISLES.forEach((isle, i) => {
    const deep = depthOf(isle);
    const point = isle.top - 1 - deep;
    // The chain, from the sea floor to the point: a link of darker stone every third level.
    for (let y = b.ground(isle.x, isle.z); y < point; y++) {
      if (y % 3 === 2) b.block('marble', isle.x, y, isle.z, { color: CHAIN });
      else b.block('pillar', isle.x, y, isle.z, { color: CHAIN });
    }
    // The crag, from its point up, of stone, banded darker every few levels as rock lies in beds.
    // Its top level is laid with the village (a house's ground storey is sunk into it).
    crag(isle).slice(0, -1).forEach((level, n) => {
      const y = isle.top - 1 - deep + n;
      for (const c of level) {
        const [x, z] = c.split(',').map(Number) as [number, number];
        b.block('marble', x, y, z, { color: (y + Math.floor((x + z) / 5)) % 4 === 0 ? ROCK_DARK : ROCK });
      }
    });

    // The village on the green: a square in the middle, a ring of houses round it, trees along the edge.
    const T = isle.top;
    const green = (x: number, z: number): boolean => crag(isle).at(-1)!.has(`${x},${z}`);
    const fall = falls[i]!;
    const landing = bridges.flatMap((br) => [br.a, br.b]).filter((e) => e.y === T && inIsle(isle, e.x, e.z, 0));
    // The brook: from a pool near the middle straight out to the edge where it falls.
    const brook = new Set<string>();
    for (let s = 0; s <= isle.r + 2; s++) {
      const x = fall.x - fall.dx * s, z = fall.z - fall.dz * s;
      if (Math.hypot(x - isle.x, z - isle.z) < 2.2) break;
      brook.add(`${x},${z}`);
    }
    // The way from every landing in to the square.
    const way = new Set<string>();
    for (const e of landing) {
      const n = Math.max(Math.abs(e.x - isle.x), Math.abs(e.z - isle.z));
      for (let s = 0; s <= n; s++) way.add(`${Math.round(e.x + ((isle.x - e.x) * s) / n)},${Math.round(e.z + ((isle.z - e.z) * s) / n)}`);
    }
    // (World 05) Its guns: a short stone tower on the rim, a cannon on its top, facing out to the open sea (the
    // highest isle, in the middle, two, on opposite sides), clear of the brook's fall and the bridges' landings.
    const guns = new Set<string>();
    for (const a0 of i === HIGHEST ? [Math.PI * 0.25, Math.PI * 1.25] : [Math.atan2(isle.z - ACROSS / 2, isle.x - ACROSS / 2)]) {
      for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
        const [gx, gz] = edgeAt(isle, a0 + turn);
        const at = `${gx},${gz}`;
        const clear = (x: number, z: number): boolean => !brook.has(`${x},${z}`) && !way.has(`${x},${z}`);
        if (!clear(gx, gz) || DIRS.some(([dx, dz]) => !clear(gx + dx, gz + dz)) || (gx === isle.x && gz === isle.z)) continue;
        guns.add(at);
        break;
      }
    }
    const colors = [0, 2, 4, 3, 1, 6, 5, 7];
    // A house's ground storey is sunk into the rock (in the green's level of stone), so its walls at
    // the foot touch stone all round: else, standing over the open sea, it would be taken for a fisher's hut on
    // stilts and let a ladder down all the way to the water.
    const home = (x: number, z: number, style: number, color: number, floors: number): void => {
      if (!attempt(() => styledAt(b, x, T - 1, z, style, color))) b.block('marble', x, T - 1, z, { color: ROCK });
      for (let n = 0; n < floors; n++) attempt(() => styledAt(b, x, T + n, z, style, color));
    };
    // A windmill on the green of the bigger ones, across from the brook.
    const ma = Math.atan2(fall.dz, fall.dx) + Math.PI * 0.9;
    const mx = Math.round(isle.x + Math.cos(ma) * (isle.r - 2.2)), mz = Math.round(isle.z + Math.sin(ma) * (isle.r - 2.2));
    const mill = isle.r >= 6.3 && i !== HIGHEST && green(mx, mz) && !way.has(`${mx},${mz}`) ? ([mx, mz] as const) : null;
    each(Math.floor(isle.x - isle.r * 1.3), Math.floor(isle.z - isle.r * 1.3), Math.ceil(isle.x + isle.r * 1.3), Math.ceil(isle.z + isle.r * 1.3), (x, z) => {
      if (!green(x, z)) return;
      const d = Math.hypot(x - isle.x, z - isle.z);
      const here = `${x},${z}`;
      const edge = DIRS.some(([dx, dz]) => !green(x + dx, z + dz));
      const atMill = !!mill && x === mill[0] && z === mill[1];
      const what = guns.has(here)
        ? 'gun'
        : atMill
        ? 'mill'
        : brook.has(here)
          ? 'brook'
          : d < 2.2
            ? 'square'
            : way.has(here)
              ? 'way'
              : edge
                ? 'edge'
                : (d < 4.6 && i !== HIGHEST) || (i === HIGHEST && d < 5.2 && roll() < 0.5)
                  ? 'house'
                  : 'green';
      if (what === 'house') {
        // The ring of houses: in runs of one colour, a storey or two over the one sunk in the rock.
        const a = Math.atan2(z - isle.z, x - isle.x);
        const run = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 7);
        const color = i === HIGHEST ? colors[(x * 3 + z) % colors.length]! : colors[(run * 3 + i) % colors.length]!;
        return home(x, z, i !== HIGHEST && (i + run) % 3 === 0 ? 2 : 6, color, i === HIGHEST ? 1 : 1 + (roll() < 0.35 ? 1 : 0));
      }
      b.block('marble', x, T - 1, z, { color: ROCK });
      if (what === 'brook') return void attempt(() => b.block('fountain', x, T, z));
      if (what === 'square') return floor(x, T, z, 'plaza');
      if (what === 'way') return floor(x, T, z, 'path');
      if (what === 'edge') {
        if (roll() < 0.55) attempt(() => b.block('tree', x, T, z));
        else floor(x, T, z, 'garden');
        return;
      }
      if (what === 'mill') return;
      if (what === 'gun') {
        let up = 0;
        while (up < GUN_TOWER && attempt(() => b.block('tower', x, T + up, z, { color: ROCK_DARK }))) up++;
        if (up === GUN_TOWER) attempt(() => b.block('cannon', x, T + up, z));
        return;
      }
      if (roll() < 0.12) return void attempt(() => b.block('tree', x, T, z));
      floor(x, T, z, roll() < 0.3 ? 'field' : 'garden');
    });
    if (mill) attempt(() => b.block('windmill', mill[0], T, mill[1]));
    for (const [dx, dz] of [[1, 1], [-1, -1]] as const) if (i !== HIGHEST) attempt(() => b.block('stall', isle.x + dx, T, isle.z + dz));
    if (i === HIGHEST) {
      for (let y = T; y < T + 4; y++) b.block('lighthouse', isle.x, y, isle.z);
      light = { x: isle.x, y: T + 3, z: isle.z };
    }
  });
  return handOver(b, ACROSS, light);
}
