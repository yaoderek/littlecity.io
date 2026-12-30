// The walled city's blocks (World 25, Derek 2026-12-29: "native blocks so you can actually feel like you're destroying something"; "a
// city sprawling kind of like this with the red roofs"). Everything of it is the game's own pieces, as a player places them; where they
// stand is ./plan.ts. Owner: World.

import type { TownBuilder } from '@/scenario/builder';
import { attempt, dice, each, styledAt } from '../kit';
import { BASIN, BRIDGE, CORNER_TOWERS, cornerLand, DOME, fromLine, inside, onRow, PORT, SQUARE, WALL } from './plan';
import { ALL_TOWERS, C, ARCADE, fromWall, GREATEST, HALL, inGarden, INNER_TOWERS, type Post, POSTS, RINGS, rowAt, sideOf, SOUTH_DOME, TOWERS, wallAt } from './whole';

/** House styles by their roofs (src/style/houses.ts), each with walls it is red over; the harbour's are green, a few orange. */
const TUDOR = 3, MANOR = 4, FARM = 5, VILLA = 6;
type Look = readonly [style: number, wall: number];
const RED: readonly Look[] = [[TUDOR, 5], [VILLA, 6], [TUDOR, 6], [VILLA, 0], [TUDOR, 5], [TUDOR, 2], [VILLA, 6], [MANOR, 1]];
const ORANGE: readonly Look[] = [[VILLA, 5], [VILLA, 2]];
const GREEN: readonly Look[] = [[FARM, 5], [FARM, 6], [FARM, 0]];
/** The harbour's forts: timbered gables and boarded upper storeys under green. */
const TIMBER: Look = [FARM, 6];
/** Stone (palette ramp `stone`): the towers', the wall's stretches by turns, the quays'. */
const TOWER_STONE = 0, WALL_STONE = [6, 3] as const, QUAY_STONE = 3, WHITE = 5, INNER_STONE = [5, 0] as const;
const nearest = (of: readonly { x: number; z: number }[], x: number, z: number): number => of.reduce((a, t, i) => (Math.hypot(t.x - x, t.z - z) < Math.hypot(of[a]!.x - x, of[a]!.z - z) ? i : a), 0);

export function walledCity(b: TownBuilder): void {
  const roll = dice(2525);
  const put = (kind: Parameters<typeof b.block>[0], x: number, y: number, z: number, color?: number): boolean => attempt(() => b.block(kind, x, y, z, color === undefined ? {} : { color }));
  const house = (x: number, y: number, z: number, [style, wall]: Look): boolean => attempt(() => styledAt(b, x, y, z, style, wall));
  const floor = (x: number, z: number, kind: 'path' | 'plaza' | 'garden', y = b.ground(x, z)): void => void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, y, z), floor: kind }));
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z)) || b.world.floors.has(b.cell(x, y, z));

  const disc = (cx: number, cz: number, r: number, f: (x: number, z: number, d: number) => void): void => each(Math.floor(cx - r), Math.floor(cz - r), Math.ceil(cx + r), Math.ceil(cz + r), (x, z) => {
    const d = Math.hypot(x - cx, z - cz);
    if (d <= r) f(x, z, d);
  });
  /** A dome: a step, then colonnades one on another, each under its ring of roofs, and a lantern. `tiers`: [radius, storeys]. Its top's level. */
  const rotunda = (cx: number, cz: number, land: number, foot: number, tiers: readonly (readonly [number, number])[], look: Look = [FARM, 5]): number => {
    let y = land;
    disc(cx, cz, foot, (x, z) => void put('marble', x, y, z, WHITE));
    y++;
    for (const [r, posts] of tiers) {
      disc(cx, cz, r, (x, z, d) => {
        for (let q = 0; q < posts; q++) put(d > r - 1.05 && (x + z) % 2 === 0 ? 'pillar' : 'marble', x, y + q, z, d > r - 1.05 ? 0 : WHITE);
      });
      y += posts;
      disc(cx, cz, r, (x, z) => void house(x, y, z, look));
      y++;
    }
    // (A lantern of houses: under a tower the roof would be a chapel's, blue.)
    for (let q = 0; q < 2; q++) house(cx, y + q, cz, look);
    put('flag', cx, y + 2, cz);
    return y + 2;
  };

  // ── the towers, then the wall between them ──
  for (const t of ALL_TOWERS) {
    const gun = RINGS[t.ring].gun, stone = t.ring === 'inner' ? WHITE : TOWER_STONE;
    each(t.x - 1, t.z - 1, t.x + 1, t.z + 1, (x, z) => {
      for (let y = 0; y < gun; y++) put('marble', x, y, z, stone);
      if (x !== t.x && z !== t.z) for (let y = gun; y < gun + WALL.open; y++) put('pillar', x, y, z, stone);
    });
    put('cannon', t.x, gun, t.z, 0);
    each(t.x - 1, t.z - 1, t.x + 1, t.z + 1, (x, z) => {
      for (let y = 0; y < WALL.cap; y++) house(x, gun + WALL.open + y, z, [VILLA, 6]);
    });
  }
  each(20, 14, 92, 76, (x, z) => {
    if (fromLine(x, z) >= WALL.half) return;
    for (let y = 0; y < WALL.top; y++) put('marble', x, y, z, WALL_STONE[nearest(CORNER_TOWERS, x, z) % 2]!);
  });
  each(1, 1, 214, 214, (x, z) => {
    const ring = wallAt(x, z);
    if (ring) for (let y = 0; y < RINGS[ring].top; y++) put('marble', x, y, z, ring === 'inner' ? INNER_STONE[nearest(INNER_TOWERS, x, z) % 2]! : WALL_STONE[nearest(TOWERS, x, z) % 2]!);
  });

  // ── quays on the water with houses on them: the headland, behind the cove, along the west wall, the harbour's west side ──
  const quay = (x: number, z: number): boolean => {
    if (!inside(x, z) || b.ground(x, z) > 0) return false;
    const d = fromLine(x, z);
    if (d < WALL.half) return false;
    // (The harbour's own quay, set well back; else a row against the wall: round the headland, behind the cove, along the west.)
    if (x >= PORT) return z > BASIN.z1 && z < 45 && x < 88;
    return onRow(x, z);
  };
  const quays: [number, number][] = [];
  each(20, 14, 92, 92, (x, z) => {
    if (quay(x, z) && put('marble', x, 0, z, QUAY_STONE)) quays.push([x, z]);
  });
  const isQuay = new Set(quays.map(([x, z]) => x * 1000 + z));

  // ── the bridge over the canal ──
  for (let x = BRIDGE.x0; x <= BRIDGE.x1; x++) for (let z = BRIDGE.z0; z < 64 && (b.ground(BRIDGE.x0, z) === 0 || b.ground(BRIDGE.x1, z) === 0); z++) if (b.ground(x, z) === 0 && !isQuay.has(x * 1000 + z)) put('arch', x, 1, z, QUAY_STONE);

  // ── the grand dome: a colonnade under green roofs, a smaller on it, and so to a lantern ──
  rotunda(DOME.x, DOME.z, DOME.land, DOME.r, [[7.3, 2], [5.9, 1], [4.5, 2], [3.2, 1], [2.3, 1]]);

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
    return h > 0 && !used.has(x * 1000 + z) && !taken(x, h, z);
  };
  const SHAPES: readonly (readonly (readonly [number, number])[])[] = [
    [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 0], [1, 1], [0, 2], [1, 2]],
  ];
  interface Quarter {
    box: readonly [number, number, number, number];
    roll: () => number;
    here(x: number, z: number): boolean;
    streets(x: number, z: number): boolean;
    wall(x: number, z: number): boolean;
    way(x: number, z: number): boolean;
    trees(x: number, z: number): number;
    garden?(x: number, z: number): boolean;
    looks(x: number, z: number, roll: () => number): readonly Look[];
  }
  const settle = (q: Quarter): void => {
    const { box: [x0, z0, x1, z1], roll } = q, mine = (x: number, z: number): boolean => free(x, z) && q.here(x, z);
    each(x0, z0, x1, z1, (x, z) => {
      if (!mine(x, z) || !q.streets(x, z)) return;
      // A street along every quay's and terrace's edge, and the ways to the bridge and the square.
      const h = level(x, z);
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !q.wall(x + dx!, z + dz!) && level(x + dx!, z + dz!) < h);
      const way = q.way(x, z);
      if (!edge && !way) return;
      used.add(x * 1000 + z);
      // (On a garden hill every column is an edge: lawns and trees, a flight of steps here and there.)
      if (q.garden?.(x, z)) {
        const pick = roll();
        if (pick < 0.04) put('stairs', x, h - 1, z);
        else if (pick < 0.5) put('tree', x, h, z);
        else floor(x, z, pick < 0.85 ? 'garden' : 'path', h);
        return;
      }
      if (h > 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => level(x + dx!, z + dz!) === h - 1) && roll() < 0.12) put('stairs', x, h - 1, z);
      if (roll() < 0.14 && !way) put(roll() < 0.75 ? 'tree' : 'stall', x, h, z);
      else floor(x, z, 'path', h);
    });
    let last = -1;
    each(x0, z0, x1, z1, (x, z) => {
      if (!mine(x, z)) return;
      const h = level(x, z);
      if (roll() < q.trees(x, z)) return void put('tree', x, h, z);
      const shape = SHAPES[Math.floor(roll() * SHAPES.length)]!, cells = shape.map(([dx, dz]) => [x + dx, z + dz] as const).filter(([cx, cz]) => mine(cx, cz) && level(cx, cz) === h);
      const looks = q.looks(x, z, roll);
      let k = Math.floor(roll() * looks.length);
      if (k === last) k = (k + 1) % looks.length;
      last = k;
      const floors = 1 + (roll() < 0.45 ? 1 : 0) + (cells.length > 3 && roll() < 0.35 ? 1 : 0);
      for (const [cx, cz] of cells) {
        used.add(cx * 1000 + cz);
        for (let n = 0; n < floors; n++) house(cx, h + n, cz, looks[k]!);
      }
      // A gap beside it: a lane, a garden, a tree.
      const ends = new Set(cells.map(([cx, cz]) => cx * 1000 + cz));
      for (const [cx, cz] of cells) for (const [dx, dz] of [[1, 0], [0, 1]] as const) {
        const gx = cx + dx, gz = cz + dz;
        if (ends.has(gx * 1000 + gz) || !mine(gx, gz) || roll() < 0.35) continue;
        used.add(gx * 1000 + gz);
        const pick = roll();
        if (pick < 0.3) put('tree', gx, level(gx, gz), gz);
        else floor(gx, gz, pick < 0.42 ? 'garden' : 'path', level(gx, gz));
      }
    });
  };
  settle({
    box: [28, 24, 90, 90], roll,
    here: (x, z) => inside(x, z) || cornerLand(x, z, Math.hypot(x - C, z - C)) > 1,
    streets: inside,
    wall: (x, z) => fromLine(x, z) < WALL.half,
    way: (x, z) => (x === BRIDGE.x0 || x === BRIDGE.x1) && z > 42,
    trees: () => 0.13,
    looks: (x, z, roll) => (z > BASIN.z1 && z < 49 && x >= PORT ? GREEN : roll() < 0.1 ? ORANGE : RED),
  });

  // ── trees on the bars of sand ──
  each(14, 8, 92, 92, (x, z) => {
    if (inside(x, z) || fromLine(x, z) < 3 || cornerLand(x, z, 60) !== 1 || b.ground(x, z) !== 1) return;
    if (roll() < 0.34) put('tree', x, 1, z);
  });

  // ══ the rest of it, on round the coast (World 27; ./whole.ts) ══
  const more = dice(2727);
  const N = Math.sqrt(b.terrain.height.length) - 2;
  // Its rows of houses against the wall, on their quays.
  each(1, 1, N, N, (x, z) => {
    if (inside(x, z) || !rowAt(x, z) || b.ground(x, z) > 0) return;
    if (put('marble', x, 0, z, QUAY_STONE)) isQuay.add(x * 1000 + z);
  });

  // ── the grand buildings ──
  // The greatest dome, the shield's generator under it.
  rotunda(GREATEST.x, GREATEST.z, GREATEST.land, 10.4, [[9.6, 3], [8.2, 1], [6.9, 3], [5.6, 1], [4.4, 2], [3.2, 1], [2.3, 1]]);
  for (const [dx, dz] of [[-7, -7], [7, -7], [7, 7], [-7, 7]] as const) for (let q = 0; q < 7; q++) put('pillar', GREATEST.x + dx, GREATEST.land + q, GREATEST.z + dz, 0);
  rotunda(SOUTH_DOME.x, SOUTH_DOME.z, SOUTH_DOME.land, 7.6, [[6.6, 2], [5.2, 1], [3.9, 2], [2.4, 1]]);
  // The long hall: a colonnade under a roof in steps.
  {
    const { x0, z0, x1, z1, land } = HALL;
    each(x0 - 1, z0 - 1, x1 + 1, z1 + 1, (x, z) => void put('marble', x, land, z, WHITE));
    for (let step = 0, y = land + 1; step < 3; step++) {
      const [a, c, d, e] = [x0 + step * 2, z0 + step, x1 - step * 2, z1 - step], high = step === 0 ? 3 : 1;
      each(a, c, d, e, (x, z) => {
        const rim = x === a || x === d || z === c || z === e;
        for (let q = 0; q < high; q++) put(rim && (x + z) % 2 === 0 ? 'pillar' : 'marble', x, y + q, z, rim ? 0 : WHITE);
      });
      each(a, c, d, e, (x, z) => void house(x, y + high, z, [TUDOR, 5]));
      y += high + 1;
    }
    each(x0, z1 + 2, x1, z1 + 7, (x, z) => {
      if ((x - x0) % 4 === 2 && z === z1 + 6) put('tree', x, b.ground(x, z), z);
      else if (x === (x0 + x1) / 2 && z === z1 + 4) put('fountain', x, b.ground(x, z), z);
      else floor(x, z, 'plaza');
    });
  }
  // The round arcade about its square.
  disc(ARCADE.x, ARCADE.z, ARCADE.r, (x, z, d) => {
    if (d > ARCADE.r - 2.1) {
      const front = d > ARCADE.r - 1.05 || d < ARCADE.r - 1.6;
      for (let q = 0; q < 2; q++) put(front && (x + z) % 2 === 0 ? 'pillar' : 'marble', x, ARCADE.land + q, z, front ? 0 : WHITE);
      for (let q = 2; q < 4; q++) house(x, ARCADE.land + q, z, [TUDOR, 5]);
    } else if (d < 0.5) put('fountain', x, ARCADE.land, z);
    else floor(x, z, 'plaza');
  });

  // ── the ten outposts ──
  for (const p of POSTS) outpost(p);
  function outpost(p: Post): void {
    const y0 = p.land;
    if (p.kind === 'mirror') {
      // A round white tower in stages under green roofs, its lens in an open top beneath the dome.
      let y = y0;
      disc(p.x, p.z, 4.2, (x, z) => void put('marble', x, y, z, WHITE));
      y++;
      for (const [r, posts] of [[3.7, 2], [2.9, 3]] as const) {
        disc(p.x, p.z, r, (x, z, d) => {
          for (let q = 0; q < posts; q++) put(d > r - 1.05 && (x + z) % 2 === 0 ? 'pillar' : 'marble', x, y + q, z, d > r - 1.05 ? 0 : WHITE);
        });
        y += posts;
        disc(p.x, p.z, r, (x, z) => void house(x, y, z, [FARM, 5]));
        y++;
      }
      disc(p.x, p.z, 2.3, (x, z) => void put('marble', x, y, z, WHITE));
      y++;
      for (let q = 0; q < 3; q++) put('lighthouse', p.x, y + q, p.z, 0);
      disc(p.x, p.z, 2.3, (x, z, d) => {
        if (d > 2) for (let q = 0; q < 3; q++) put('pillar', x, y + q, z, 0);
      });
      // (A slab between: a house on a lighthouse's block takes its red.)
      disc(p.x, p.z, 2.3, (x, z) => void put('marble', x, y + 3, z, WHITE));
      disc(p.x, p.z, 2.3, (x, z) => void house(x, y + 4, z, [FARM, 5]));
      disc(p.x, p.z, 1, (x, z) => void house(x, y + 5, z, [FARM, 5]));
      house(p.x, y + 6, p.z, [FARM, 5]);
    } else if (p.kind === 'flak') {
      // A square fort: a gun on the turret at each corner, red roofs between them, a tall keep in the middle.
      each(p.x - 3, p.z - 3, p.x + 3, p.z + 3, (x, z) => {
        const dx = Math.abs(x - p.x), dz = Math.abs(z - p.z), turret = dx > 1 && dz > 1, core = dx < 2 && dz < 2, top = turret ? p.gunLevel : p.gunLevel - 2;
        for (let y = y0; y < top; y++) put('marble', x, y, z, turret ? 0 : 6);
        if (!turret) for (let q = 0; q < (core ? 5 : 1); q++) house(x, top + q, z, core ? [TUDOR, 5] : [VILLA, 6]);
      });
      for (const g of p.guns) put('cannon', g.x, p.gunLevel, g.z, 0);
      put('flag', p.x, p.gunLevel + 3, p.z);
    } else if (p.kind === 'mortar') {
      // A low round bastion, three guns on it.
      disc(p.x, p.z, 4.2, (x, z, d) => {
        for (let y = y0; y < p.gunLevel; y++) put('marble', x, y, z, 6);
        if (d > 3.3 && (x + z) % 2 === 0) put('marble', x, p.gunLevel, z, 0);
      });
      for (const g of p.guns) put('cannon', g.x, p.gunLevel, g.z, 0);
      put('flag', p.x, p.gunLevel, p.z);
    } else if (p.kind === 'prison') {
      // A grim fort about a yard open to the water, a gun on each of its two landward towers.
      each(p.x - 6, p.z - 6, p.x + 5, p.z + 6, (x, z) => {
        const rim = x < p.x - 3 || Math.abs(z - p.z) > 3;
        if (!rim) return floor(x, z, 'path');
        const corner = Math.abs(z - p.z) > 3 && (x < p.x - 3 || x > p.x + 2), top = corner ? p.gunLevel : y0 + 5;
        for (let y = b.ground(x, z); y < top; y++) put('marble', x, y, z, corner ? 3 : 6);
        if (!corner) house(x, top, z, [MANOR, 1]);
      });
      for (const g of p.guns) put('cannon', g.x, p.gunLevel, g.z, 0);
      for (const dz of [-5, 5]) house(p.x + 4, p.gunLevel, p.z + dz, [MANOR, 1]);
    } else {
      // The arsenal: long timber halls under green gables, tall chimneys, stages into the water.
      // (Nothing built against a chimney: beside a tower houses are a chapel, its roofs blue.)
      each(p.x - 8, p.z + 4, p.x + 8, p.z + 6, (x, z) => {
        if ((x - p.x) % 6 || z !== p.z + 5) floor(x, z, 'path');
      });
      each(p.x - 8, p.z - 4, p.x + 8, p.z + 3, (x, z) => {
        const mid = z === p.z - 1 || z === p.z, end = Math.abs(x - p.x) > 5;
        if ((x - p.x + 8) % 6 === 5 && !mid) return floor(x, z, 'path');
        for (let q = 0; q < (mid ? 5 : end ? 4 : 3); q++) house(x, y0 + q, z, TIMBER);
      });
      for (const dx of [-6, 0, 6]) for (let q = 0; q < 10; q++) put('tower', p.x + dx, y0 + q, p.z + 5, 3);
    }
  }
  // Stages into the water before the arsenal and the prison, and along the harbour quarters.
  for (const [x0, z0, x1, z1] of [[100, 184, 101, 190], [104, 184, 105, 190], [186, 101, 192, 102], [186, 106, 192, 107], [92, 40, 97, 41]] as const) each(x0, z0, x1, z1, (x, z) => {
    if (b.ground(x, z) === 0) put('dock', x, 0, z);
  });

  // ── the houses, quarter by quarter: white by the great hall, green about the arsenal, gardens on their hills, red over all the rest ──
  const WHITES: readonly Look[] = [[VILLA, 0], [TUDOR, 5], [VILLA, 0], [VILLA, 6]];
  settle({
    box: [1, 1, N, N], roll: more,
    here: (x, z) => !inside(x, z) && Math.hypot(x - C, z - C) > 32 && (isQuay.has(x * 1000 + z) || (sideOf(x, z) > 0 && (b.ground(x, z) > 1 || more() < 0.8))),
    streets: () => true,
    wall: (x, z) => wallAt(x, z) !== null,
    way: () => false,
    trees: (x, z) => (inGarden(x, z) ? 0.62 : 0.12),
    garden: inGarden,
    looks: (x, z, roll) => (x > 88 && x < 128 && z > 155 && !isQuay.has(x * 1000 + z) ? GREEN : x > 100 && x < 142 && z < 70 && z > 26 && roll() < 0.6 ? WHITES : roll() < 0.1 ? ORANGE : RED),
  });
  // Trees on its bars of sand and its beaches.
  each(1, 1, N, N, (x, z) => {
    if (b.ground(x, z) !== 1 || Math.hypot(x - C, z - C) < 32 || cornerLand(x, z, 60) > 0 || taken(x, 1, z) || used.has(x * 1000 + z) || fromWall('outer', x, z) < 3) return;
    if (more() < 0.3) put('tree', x, 1, z);
  });
}
