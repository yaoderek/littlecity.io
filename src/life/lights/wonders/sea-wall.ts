// The Sea Wall (World 05; docs/studio/FIRST-PRINCIPLES.md, the far sea, guarded). Owner: World.
//
// A wall of stone shutting a strait between two cliffs. The strait runs east and west; the cliffs are the ends of
// two long green ridges either side of it, north and south, terraced and climbing to crags at their far ends, and
// the wall runs snaking along their crests, up and down with them, two blocks thick behind its battlements, a gun
// tower astride it at every rise. Across the strait it comes down off the cliffs onto a mole and runs straight
// over the water as a dam of stone twelve levels high, three thick, two rows of arches along its face, a bastion
// standing out from it either side, a cannon on each. It faces west, toward home: every gun within her gun's
// reach of open water. In the middle of the strait the gate: two great gate towers either side of a passage of
// open water four columns wide, the wall carried over it on a lintel of arches high above her masts, and the
// passage barred at the water by a boom of stone arches, too low for any hull. Blast the boom to rubble and the
// way through is open (rubble on the water is no bar: @/empire/voyage/solid). The north gate tower is the tallest
// thing in the strait, a stage on a stage, and carries the light. Behind the wall, on the ridges' east slopes,
// the garrison's town on terraces, a quay at the cliffs' foot inside the strait.
//
// How it stands: the wall, the towers and the bastions are marble on land (the mole is land, two levels high);
// the lintel over the passage is a run of arches no more than two columns from a gate tower, the boom the same at
// the water, so nothing grows a post it was not built with.

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 64;
/** The wall's line across the strait (x; it runs along z), the strait's water (z, S0 ≤ z ≤ S1) between the two ridges. */
const WX = 30, S0 = 17, S1 = 46;
/** The gate's passage (z, GZ - 1 ≤ z ≤ GZ + 2): open water four wide, the boom across it at WX. */
export const GZ = 31;
/** The walk over the ground on the ridges; the dam's walk across the strait; the lintel (arches) over the passage. */
const HIGH = 3, DAM = 14, LINTEL = 12;
/** The gate towers: the north one's body and its stage on it (the light on that), the south one's top. */
const NORTH_BODY = 25, NORTH_TOP = 34, SOUTH_TOP = 27;
/** The stone's tones (palette ramp `stone`): the wall, its coping and bands, the towers, the gate towers. */
const WALL = 6, COPE = 7, TOWER = 4, GATE = 0;
/** The ridges' gun towers: how far along the ridge from the strait's cliff (columns). */
const RIDGE_GUNS = [4, 11] as const;
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The gate's passage: open water from the sea west of the wall to the sea east of it (own-map columns). */
export function gateOf(): { x0: number; x1: number; z0: number; z1: number; boom: number } {
  return { x0: WX - 2, x1: WX + 2, z0: GZ - 1, z1: GZ + 2, boom: WX };
}

/** Columns along a ridge from the strait's cliff (0 at the cliff), or -1 in the strait. */
const along = (z: number): number => (z < S0 ? S0 - 1 - z : z > S1 ? z - S1 - 1 : -1);
/** The wall's line on a ridge (x of its west block): it snakes, straight where it meets the strait. */
const lineAt = (z: number): number => {
  const t = along(z);
  return t < 0 ? WX - 1 : WX - 1 + Math.round(4.5 * Math.sin(t * 0.36 + (z < S0 ? 0.2 : 2.6)) * Math.min(1, t / 4));
};
/** A ridge's crest: high at the strait's cliff, down to a saddle, up again to a crag at its far end. */
const crestAt = (t: number): number => 10 + 4.5 * Math.cos(t * 0.42);
/** The land's level: the ridges climb in terraces from the sea to a crest under the wall; the mole across the strait; sea. */
function levelOf(x: number, z: number): number {
  const t = along(z);
  if (t < 0) {
    // The mole under the dam and its bastions, but the gate's passage.
    if (z >= GZ - 1 && z <= GZ + 2) return 0;
    const bastion = [S0 + 4, S1 - 4].some((cz) => Math.abs(z - cz) <= 1) && x >= WX - 5;
    return (x >= WX - 2 || bastion) && x <= WX + 1 ? 2 : 0;
  }
  if (t > 15) return 0;
  const d = x - lineAt(z) - 0.5;
  // Narrow and steeper on the west (the sea face: her guns must reach), wide on the east (the garrison's town).
  const west = 8 - (t > 12 ? (t - 12) * 2 : 0), east = 15 - (t > 11 ? (t - 11) * 3 : 0) + 1.5 * Math.sin(z * 0.6);
  const reach = d < 0 ? west : east;
  if (Math.abs(d) > reach) return 0;
  const crest = crestAt(t);
  const h = crest * (1 - Math.pow(Math.abs(d) / reach, 1.6)) + 0.5 * Math.sin(x * 0.7 + z * 1.3);
  return Math.max(1, Math.min(16, 2 * Math.round(h / 2)));
}

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeSeaWall(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const roll = dice(4519);
  const terrain = land(ACROSS, 4519, levelOf, (x, z, h) => h >= 3 && DIRS.some(([dx, dz]) => levelOf(x + dx, z + dz) < h - 3));
  const b = builder(terrain, 'sea-wall');
  const stone = (x: number, y: number, z: number, color: number): boolean => attempt(() => b.block('marble', x, y, z, { color }));
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z));
  const merlon = (x: number, y: number, z: number, color: number): boolean => stone(x, y, z, color);

  // A tower: a box of banded stone to `top`, merlons round its rim, a ring of arch windows under its top if asked.
  const tower = (x0: number, z0: number, x1: number, z1: number, top: number, color: number, windows: boolean): void => {
    each(x0, z0, x1, z1, (x, z) => {
      const rim = x === x0 || x === x1 || z === z0 || z === z1;
      for (let y = b.ground(x, z); y < top; y++) {
        if (windows && rim && y >= top - 4 && y < top - 2 && (x + z) % 2 === 0) attempt(() => b.block('arch', x, y, z, { color }));
        else stone(x, y, z, y === top - 1 || (top - y) % 6 === 0 ? COPE : color);
      }
      if (rim && (x + z) % 2 === 0) merlon(x, top, z, color);
    });
  };

  // The gate towers, either side of the passage, five square. The north one: a body, a stage on it, the light.
  tower(WX - 2, GZ - 6, WX + 2, GZ - 2, NORTH_BODY, GATE, true);
  each(WX - 1, GZ - 5, WX + 1, GZ - 3, (x, z) => {
    for (let y = NORTH_BODY; y < NORTH_TOP; y++) {
      const rim = x !== WX || z !== GZ - 4;
      if (rim && y >= NORTH_TOP - 4 && y < NORTH_TOP - 1 && (x + z) % 2 === 1) attempt(() => b.block('arch', x, y, z, { color: GATE }));
      else stone(x, y, z, y === NORTH_TOP - 1 ? COPE : GATE);
    }
    if ((x + z) % 2 === 0 && (x !== WX || z !== GZ - 4)) merlon(x, NORTH_TOP, z, GATE);
  });
  tower(WX - 2, GZ + 3, WX + 2, GZ + 7, SOUTH_TOP, GATE, true);

  // The dam across the strait: three thick on the mole, two rows of arches along its west face.
  for (let z = S0; z <= S1; z++) {
    if (z >= GZ - 6 && z <= GZ + 7) continue;
    for (let x = WX - 1; x <= WX + 1; x++) {
      for (let y = b.ground(x, z); y < DAM; y++) {
        const face = x === WX - 1 && z % 2 === 0 && (y === 5 || y === 10);
        if (face) attempt(() => b.block('arch', x, y, z, { color: WALL }));
        else stone(x, y, z, y === DAM - 1 || y === 4 || y === 9 ? COPE : WALL);
      }
    }
    if (z % 2 === 0) for (const x of [WX - 1, WX + 1]) merlon(x, DAM, z, WALL);
  }

  // The wall along the ridges' crests, two thick, snaking and climbing with them.
  const walkAt = (z: number): number => Math.max(b.ground(lineAt(z), z), b.ground(lineAt(z) + 1, z)) + HIGH;
  for (let z = 0; z < ACROSS; z++) {
    if (along(z) < 0) continue;
    const x0 = lineAt(z);
    if (b.ground(x0, z) === 0 || b.ground(x0 + 1, z) === 0) continue;
    const walk = walkAt(z);
    // Where the line steps sideways, the wall fills the corner so it never breaks.
    const prev = z < S0 ? z + 1 : z - 1;
    const xs = new Set([x0, x0 + 1]);
    if (along(prev) >= 0) for (let x = Math.min(x0, lineAt(prev)); x <= Math.max(x0 + 1, lineAt(prev) + 1); x++) xs.add(x);
    for (const x of xs) {
      for (let y = b.ground(x, z); y < walk; y++) stone(x, y, z, y === walk - 1 ? COPE : WALL);
    }
    if (z % 2 === 0) for (const x of [Math.min(...xs), Math.max(...xs)]) merlon(x, walk, z, WALL);
  }

  // The lintel over the passage: arches hung from the gate towers at LINTEL, stone over them up to the dam's walk.
  for (let z = GZ - 1; z <= GZ + 2; z++)
    for (let x = WX - 1; x <= WX + 1; x++) {
      attempt(() => b.block('arch', x, LINTEL, z, { color: GATE }));
      for (let y = LINTEL + 1; y < DAM; y++) stone(x, y, z, y === DAM - 1 ? COPE : GATE);
      if (z % 2 === 0 && x !== WX) merlon(x, DAM, z, GATE);
    }
  // The boom: a run of arches on the water across the passage, too low for any hull.
  for (let z = GZ - 1; z <= GZ + 2; z++) b.block('arch', WX, 0, z, { color: TOWER });

  // The light on the north gate tower's stage.
  const lx = WX, lz = GZ - 4;
  for (let y = NORTH_TOP; y < NORTH_TOP + 4; y++) b.block('lighthouse', lx, y, lz);
  const light = { x: lx, y: NORTH_TOP + 3, z: lz };

  // The guns. A cannon on the north gate tower's body (its west corner, by the stage) and on the south one's top.
  attempt(() => b.block('cannon', WX - 2, NORTH_BODY, GZ - 4 + 1));
  attempt(() => b.block('cannon', WX - 1, SOUTH_TOP, GZ + 5));
  // A bastion either side of the gate, out from the dam's face, a cannon on each.
  for (const cz of [S0 + 4, S1 - 4]) {
    tower(WX - 5, cz - 1, WX - 2, cz + 1, DAM + 2, TOWER, false);
    attempt(() => b.block('cannon', WX - 4, DAM + 2, cz));
  }
  // A gun tower astride the ridges' wall at each rise.
  for (const t of RIDGE_GUNS)
    for (const z of [S0 - 1 - t, S1 + 1 + t]) {
      const x0 = lineAt(z);
      const top = Math.max(walkAt(z - 1), walkAt(z), walkAt(z + 1)) + 2;
      tower(x0 - 1, z - 1, x0 + 2, z + 1, top, TOWER, false);
      attempt(() => b.block('cannon', x0, top, z));
    }

  // The garrison's town on the terraces east of the wall: houses in runs of one colour, a street along the front
  // of every terrace, pines on the west face.
  const colors = [0, 5, 2, 6, 4, 1];
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    const h = b.ground(x, z);
    if (h === 0 || taken(x, h, z)) return;
    const t = along(z);
    if (t < 0) return;
    const d = x - lineAt(z);
    if (d >= -2 && d <= 3) return;
    if (d < 0 || h <= 2) {
      if (roll() < (d < 0 ? 0.32 : 0.4)) attempt(() => b.block('tree', x, h, z));
      return;
    }
    const front = DIRS.some(([dx, dz]) => b.ground(x + dx, z + dz) < h);
    if (front) return void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, h, z), floor: 'path' }));
    const pick = roll();
    if (pick < 0.12) return void attempt(() => b.block('tree', x, h, z));
    if (pick < 0.15) return void attempt(() => b.block('stall', x, h, z));
    const color = colors[(Math.floor(z / 3) + h) % colors.length]!;
    const floors = 1 + (roll() < 0.4 ? 1 : 0);
    for (let n = 0; n < floors; n++) attempt(() => styledAt(b, x, h + n, z, 3, color));
  });

  // The quay at the cliffs' feet inside the strait, east of the dam, and landing stages out from it.
  for (const z of [S0, S1]) {
    const out = z === S0 ? 1 : -1;
    for (let x = WX + 5; x <= WX + 16; x++) if (b.ground(x, z) === 0) attempt(() => b.block('dock', x, 0, z));
    for (const x of [WX + 8, WX + 13]) for (let k = 1; k <= 3; k++) if (b.ground(x, z + out * k) === 0) attempt(() => b.block('dock', x, 0, z + out * k));
  }
  return handOver(b, ACROSS, light);
}
