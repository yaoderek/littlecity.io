// The walled city's blocks (World 25, Derek 2026-12-29: "native blocks so you can actually feel like you're destroying something"; "a
// city sprawling kind of like this with the red roofs"). Everything of it is the game's own pieces, as a player places them; where they
// stand is ./plan.ts. Owner: World.

import type { TownBuilder } from '@/scenario/builder';
import { attempt, dice, each, styledAt } from '../kit';
import { BASIN, BRIDGE, cornerLand, DOME, fromLine, inside, PORT, ROW, SQUARE, TOWERS, WALL } from './plan';

/** House styles by their roofs (src/style/houses.ts), each with walls it is red over; the harbour's are green, a few orange. */
const TUDOR = 3, MANOR = 4, FARM = 5, VILLA = 6;
type Look = readonly [style: number, wall: number];
const RED: readonly Look[] = [[TUDOR, 5], [VILLA, 6], [TUDOR, 6], [VILLA, 0], [TUDOR, 5], [TUDOR, 2], [VILLA, 6], [MANOR, 1]];
const ORANGE: readonly Look[] = [[VILLA, 5], [VILLA, 2]];
const GREEN: readonly Look[] = [[FARM, 5], [FARM, 6], [FARM, 0]];
/** The harbour's forts: timbered gables and boarded upper storeys under green. */
const TIMBER: Look = [FARM, 6];
/** Stone (palette ramp `stone`): the towers', the wall's stretches by turns, the quays'. */
const TOWER_STONE = 0, WALL_STONE = [6, 3] as const, QUAY_STONE = 3, WHITE = 5;

export function walledCity(b: TownBuilder): void {
  const roll = dice(2525);
  const put = (kind: Parameters<typeof b.block>[0], x: number, y: number, z: number, color?: number): boolean => attempt(() => b.block(kind, x, y, z, color === undefined ? {} : { color }));
  const house = (x: number, y: number, z: number, [style, wall]: Look): boolean => attempt(() => styledAt(b, x, y, z, style, wall));
  const floor = (x: number, z: number, kind: 'path' | 'plaza' | 'garden', y = b.ground(x, z)): void => void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor: kind }));
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z)) || b.world.floors.has(b.cell(x, y, z));

  // ── the towers, then the wall between them ──
  for (const t of TOWERS) {
    each(t.x - 1, t.z - 1, t.x + 1, t.z + 1, (x, z) => {
      for (let y = 0; y < WALL.gun; y++) put('marble', x, y, z, TOWER_STONE);
      if (x !== t.x && z !== t.z) for (let y = WALL.gun; y < WALL.gun + WALL.open; y++) put('pillar', x, y, z, TOWER_STONE);
    });
    put('cannon', t.x, WALL.gun, t.z, 0);
    each(t.x - 1, t.z - 1, t.x + 1, t.z + 1, (x, z) => {
      for (let y = 0; y < WALL.cap; y++) house(x, WALL.gun + WALL.open + y, z, [VILLA, 6]);
    });
  }
  each(20, 14, 92, 76, (x, z) => {
    if (fromLine(x, z) >= WALL.half) return;
    const near = TOWERS.reduce((a, t, i) => (Math.hypot(t.x - x, t.z - z) < Math.hypot(TOWERS[a]!.x - x, TOWERS[a]!.z - z) ? i : a), 0);
    for (let y = 0; y < WALL.top; y++) put('marble', x, y, z, WALL_STONE[near % 2]!);
  });

  // ── quays on the water with houses on them: the headland, behind the cove, along the west wall, the harbour's west side ──
  const quay = (x: number, z: number): boolean => {
    if (!inside(x, z) || b.ground(x, z) > 0) return false;
    const d = fromLine(x, z);
    if (d < WALL.half) return false;
    // (The harbour's own quay, set well back; else a row against the wall: round the headland, behind the cove, along the west.)
    if (x >= PORT) return z > BASIN.z1 && z < 45 && x < 88;
    return d < ROW && x < BASIN.x0 - 3 && z < 66;
  };
  const quays: [number, number][] = [];
  each(20, 14, 92, 92, (x, z) => {
    if (quay(x, z) && put('marble', x, 0, z, QUAY_STONE)) quays.push([x, z]);
  });
  const isQuay = new Set(quays.map(([x, z]) => x * 1000 + z));

  // ── the bridge over the canal ──
  for (let x = BRIDGE.x0; x <= BRIDGE.x1; x++) for (let z = BRIDGE.z0; z < 64 && (b.ground(BRIDGE.x0, z) === 0 || b.ground(BRIDGE.x1, z) === 0); z++) if (b.ground(x, z) === 0 && !isQuay.has(x * 1000 + z)) put('arch', x, 1, z, QUAY_STONE);

  // ── the grand dome: a colonnade under green roofs, a smaller on it, and so to a lantern ──
  const disc = (r: number, f: (x: number, z: number, d: number) => void): void => each(Math.floor(DOME.x - r), Math.floor(DOME.z - r), Math.ceil(DOME.x + r), Math.ceil(DOME.z + r), (x, z) => {
    const d = Math.hypot(x - DOME.x, z - DOME.z);
    if (d <= r) f(x, z, d);
  });
  let y = DOME.land;
  disc(DOME.r, (x, z) => void put('marble', x, y, z, WHITE));
  y++;
  for (const [r, posts] of [[7.3, 2], [5.9, 1], [4.5, 2], [3.2, 1], [2.3, 1]] as const) {
    disc(r, (x, z, d) => {
      for (let q = 0; q < posts; q++) put(d > r - 1.05 && (x + z) % 2 === 0 ? 'pillar' : 'marble', x, y + q, z, d > r - 1.05 ? 0 : WHITE);
    });
    y += posts;
    disc(r, (x, z) => void house(x, y, z, [FARM, 5]));
    y++;
  }
  // (A lantern of houses: under a tower the roof would be a chapel's, blue.)
  for (let q = 0; q < 2; q++) house(DOME.x, y + q, DOME.z, [FARM, 5]);
  put('flag', DOME.x, y + 2, DOME.z);

  // ── the white square ──
  each(SQUARE.x0, SQUARE.z0, SQUARE.x1, SQUARE.z1, (x, z) => floor(x, z, 'plaza'));
  put('fountain', Math.round((SQUARE.x0 + SQUARE.x1) / 2), SQUARE.land, Math.round((SQUARE.z0 + SQUARE.z1) / 2));
  for (let q = 0; q < 7; q++) put('tower', SQUARE.x0 - 1, b.ground(SQUARE.x0 - 1, SQUARE.z0) + q, SQUARE.z0, WHITE);

  // ── the timber forts of the harbour, and its piers ──
  for (const [fx, fz] of [[70, 40], [78, 41], [86, 40]] as const) each(fx - 1, fz - 1, fx + 1, fz + 1, (x, z) => {
    for (let q = 1; q < 6; q++) house(x, q, z, TIMBER);
    if (x === fx && z === fz) for (let q = 6; q < 8; q++) house(x, q, z, TIMBER);
  });
  for (const px of [69, 79]) each(px, BASIN.z1 - 8, px + 1, BASIN.z1, (x, z) => void put('dock', x, 0, z));

  // ── the houses: small ones without number, wall to wall and at all angles, lanes and trees between them ──
  const used = new Set<number>();
  const level = (x: number, z: number): number => (isQuay.has(x * 1000 + z) ? 1 : b.ground(x, z));
  const free = (x: number, z: number): boolean => {
    const h = level(x, z);
    return h > 0 && (inside(x, z) || h > 1) && !used.has(x * 1000 + z) && !taken(x, h, z);
  };
  const SHAPES: readonly (readonly (readonly [number, number])[])[] = [
    [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 0], [1, 1], [0, 2], [1, 2]],
  ];
  each(28, 24, 90, 90, (x, z) => {
    if (!free(x, z) || !inside(x, z)) return;
    // A street along every quay's and terrace's edge, and the ways to the bridge and the square.
    const h = level(x, z);
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => fromLine(x + dx!, z + dz!) >= WALL.half && level(x + dx!, z + dz!) < h);
    const way = (x === BRIDGE.x0 || x === BRIDGE.x1) && z > 42;
    if (!edge && !way) return;
    used.add(x * 1000 + z);
    if (h > 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => level(x + dx!, z + dz!) === h - 1) && roll() < 0.12) put('stairs', x, h - 1, z);
    if (roll() < 0.14 && !way) put(roll() < 0.75 ? 'tree' : 'stall', x, h, z);
    else floor(x, z, 'path', h);
  });
  let last = -1;
  each(28, 24, 90, 90, (x, z) => {
    if (!free(x, z)) return;
    const h = level(x, z), green = z > BASIN.z1 && z < 49 && x >= PORT;
    if (roll() < 0.13) return void put('tree', x, h, z);
    const shape = SHAPES[Math.floor(roll() * SHAPES.length)]!, cells = shape.map(([dx, dz]) => [x + dx, z + dz] as const).filter(([cx, cz]) => free(cx, cz) && level(cx, cz) === h);
    const looks = green ? GREEN : roll() < 0.1 ? ORANGE : RED;
    let k = Math.floor(roll() * looks.length);
    if (k === last) k = (k + 1) % looks.length;
    last = k;
    const floors = 1 + (roll() < 0.45 ? 1 : 0) + (cells.length > 3 && roll() < 0.35 ? 1 : 0);
    for (const [cx, cz] of cells) {
      used.add(cx * 1000 + cz);
      for (let q = 0; q < floors; q++) house(cx, h + q, cz, looks[k]!);
    }
    // A gap beside it: a lane, a garden, a tree.
    const ends = new Set(cells.map(([cx, cz]) => cx * 1000 + cz));
    for (const [cx, cz] of cells) for (const [dx, dz] of [[1, 0], [0, 1]] as const) {
      const gx = cx + dx, gz = cz + dz;
      if (ends.has(gx * 1000 + gz) || !free(gx, gz) || roll() < 0.35) continue;
      used.add(gx * 1000 + gz);
      const pick = roll();
      if (pick < 0.3) put('tree', gx, level(gx, gz), gz);
      else floor(gx, gz, pick < 0.42 ? 'garden' : 'path', level(gx, gz));
    }
  });

  // ── trees on the bars of sand ──
  each(14, 8, 92, 92, (x, z) => {
    if (inside(x, z) || fromLine(x, z) < 3 || cornerLand(x, z, 60) !== 1 || b.ground(x, z) !== 1) return;
    if (roll() < 0.34) put('tree', x, 1, z);
  });
}
