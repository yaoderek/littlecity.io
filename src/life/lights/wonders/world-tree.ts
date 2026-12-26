// The World Tree (World 01; docs/studio/FIRST-PRINCIPLES.md, the middle sea). Owner: World.
//
// The showcase's World Tree (server/showcase-fantasy.ts `worldTree`) grown to the chart's scale: a trunk of rock
// and timber six squares across rising out of a root-island, a stair winding round its foot, four storeys of
// boughs climbing outward, a hanging garden on every bough, a village of tree houses, stalls and bridges in
// them, and over everything a crown: a canopy of decks spreading tier on tier from the head of the trunk, thirty
// squares across, a garden and a ring of tree houses on its top and its lighthouse standing in the middle: the
// tallest thing in the world. A village of cottages and a landing stage at the foot.
//
// Nothing up there has a leg to the ground. A block may hang one square out from a block that is itself carried
// from below (the game draws a bracket), so a bough climbs one level for every square it goes out; an arch may
// hang two squares out from anything solid, so a deck of arches is two squares wider all round than whatever
// carries it, and decks stacked in tiers spread like a crown. Two decks touching at one level would join into a
// bridge and grow legs, so every arch remembers the bough it belongs to and a meeting is refused; a bough that
// cannot be built whole is left out whole (`tryAll`).

import type { TownBuilder } from '@/scenario/builder';
import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt, tryAll } from './kit';
import { ACROSS, BONE, C, ledgeCells, LEDGES, LIMBS, NARROW, rootAt, rootLine, ROOTS, SPLIT, stepOf, T0, T1, TOP, type At } from './world-tree/shape';

export { ACROSS } from './world-tree/shape';
const dist = (x: number, z: number): number => Math.hypot(x - C, z - C);

const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The highest level anything is built at (the lighthouse's lantern is the top). */
const SKY = 63;
/** The tone of the bridges between its gardens. */
const BRIDGE = 1;

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 2;

export function makeWorldTree(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const inTrunk = (x: number, z: number): boolean => x >= T0 && x <= T1 && z >= T0 && z <= T1;
  const k = (x: number, z: number): string => `${x},${z}`;
  // The stair: one turn round the foot of the trunk in the rock itself, a step and a landing by turns.
  const turn: [number, number][] = [];
  for (let x = T1; x >= T0 - 1; x--) turn.push([x, T1 + 1]);
  for (let z = T1; z >= T0 - 1; z--) turn.push([T0 - 1, z]);
  for (let x = T0; x <= T1 + 1; x++) turn.push([x, T0 - 1]);
  for (let z = T0; z <= T1 + 1; z++) turn.push([T1 + 1, z]);
  const turnAt = new Map(turn.map(([x, z], i) => [k(x, z), i]));
  const turnHeight = (i: number): number => Math.min(12, Math.floor(i / 2) + 1 + (i % 2));
  // The roots' ridges.
  const rootH = new Float32Array(ACROSS * ACROSS);
  for (const root of ROOTS) {
    const [, len] = root;
    for (let t = 4; t <= len; t += 0.25) {
      const s = (t - 4) / (len - 4), [dx, h, dz] = rootAt(root, t), px = C + dx, pz = C + dz, w = 1.4 * (1 - s) + 0.8;
      each(Math.floor(px - 2), Math.floor(pz - 2), Math.ceil(px + 2), Math.ceil(pz + 2), (x, z) => {
        if (x < 0 || z < 0 || x >= ACROSS || z >= ACROSS) return;
        const off = Math.hypot(x - px, z - pz);
        if (off < w) rootH[x + z * ACROSS] = Math.max(rootH[x + z * ACROSS]!, h - (off / w) * 1.2);
      });
    }
  }
  const DOCK_X = 43;
  const terrain = land(
    ACROSS,
    4801,
    (x, z) => {
      if (inTrunk(x, z)) return 12;
      const i = turnAt.get(k(x, z));
      if (i !== undefined) return turnHeight(i);
      const a = Math.atan2(z - C, x - C), d = dist(x, z);
      // Wider toward the south, where the village is.
      const edge = 15 + 1.4 * Math.sin(a * 3 + 0.6) + 0.9 * Math.sin(a * 5 + 2) + 3.5 * Math.max(0, Math.sin(a)) ** 2;
      const base = d < edge - 2.5 ? 2 : d < edge ? 1 : 0;
      if (x === DOCK_X && z > T1 + 1) return z <= T1 + 6 ? Math.max(1, base) : base; // the way to the foot of the stair stays open
      return Math.max(base, Math.round(rootH[x + z * ACROSS]!));
    },
    (x, z, h) => inTrunk(x, z) || turnAt.has(k(x, z)) || h >= 4,
  );
  const b = builder(terrain, 'world-tree');
  const roll = dice(4801);
  const free = (x: number, y: number, z: number): boolean => y <= SKY && x >= 1 && z >= 1 && x < ACROSS - 1 && z < ACROSS - 1 && y >= b.ground(x, z) && !b.world.blocks.has(b.cell(x, y, z));
  /** A bone: a block the tree is drawn over (an arch: it grows no bracket and no post). */
  const wood = (x: number, y: number, z: number): void => {
    if (!free(x, y, z)) throw new Error(`world-tree: no room for a bone at (${x}, ${y}, ${z})`);
    b.block('arch', x, y, z, { color: BONE });
  };
  let owner = new Map<number, number>();
  let limb = 0;
  const arch = (x: number, y: number, z: number, color = BONE): void => {
    if (!free(x, y, z)) throw new Error(`world-tree: no room for an arch at (${x}, ${y}, ${z})`);
    for (const [dx, dz] of DIRS) {
      const other = owner.get(b.cell(x + dx, y, z + dz));
      if (other !== undefined && other !== limb) throw new Error(`world-tree: boughs ${other} and ${limb} meet at (${x}, ${y}, ${z})`);
    }
    owner.set(b.cell(x, y, z), limb);
    b.block('arch', x, y, z, { color });
  };

  // The stair in the rock, and its landing stage and path from the shore.
  turn.forEach(([x, z], i) => {
    if (i % 2 === 0 && i < 22) attempt(() => b.put('stairs', x, z));
    else attempt(() => b.path(x, z));
  });
  // The trunk above the rock: timber, six square (hollow) to SPLIT, four to NARROW, two to the head.
  for (let y = 12; y <= SPLIT; y++) each(T0, T0, T1, T1, (x, z) => void ((y === SPLIT || x === T0 || x === T1 || z === T0 || z === T1) && wood(x, y, z)));
  for (let y = SPLIT + 1; y <= NARROW; y++) each(T0 + 1, T0 + 1, T1 - 1, T1 - 1, (x, z) => void ((y === NARROW || x === T0 + 1 || x === T1 - 1 || z === T0 + 1 || z === T1 - 1) && wood(x, y, z)));
  for (let y = NARROW + 1; y <= TOP + 1; y++) each(T0 + 2, T0 + 2, T1 - 2, T1 - 2, (x, z) => wood(x, y, z));

  /** Places a bush may grow on a bough; the decks that carry the gardens; the gardens themselves. */
  let perches: At[] = [];
  let decks: At[] = [];
  let gardens: { at: At; r: number }[] = [];
  /** One piece of the plan, whole or not at all (its arches' owners and its decks taken back with it). */
  const whole = (f: () => void): boolean => {
    const o = owner, p = perches, d = decks, g = gardens;
    owner = new Map(owner);
    perches = [...perches];
    decks = [...decks];
    gardens = [...gardens];
    if (tryAll(b, f)) return true;
    owner = o;
    perches = p;
    decks = d;
    gardens = g;
    return false;
  };
  /**
   * A bough from `from`: a capital letter climbs one square out and one up, a small one bridges two squares out
   * and one up. `from` is the bough's first block when `bud` is set (it must touch the trunk), else the top of a
   * bough already there. Returns the top block after each step.
   */
  const bough = ([x, y, z]: At, steps: string, bud = true): At[] => {
    limb++;
    // Timber while it is one piece with the trunk or has land under it; past a bridge and out over the sea, stone.
    let apart = !bud;
    const block = (bx: number, by: number, bz: number): void => (apart && b.ground(bx, bz) === 0 ? arch(bx, by, bz) : wood(bx, by, bz));
    if (bud) {
      wood(x, y, z);
      wood(x, ++y, z);
    }
    const nodes: At[] = [[x, y, z]];
    for (const s of steps) {
      const [dx, dz, far] = stepOf(s);
      perches.push([x, y + 1, z]);
      if (!far) {
        x += dx;
        z += dz;
        block(x, y, z);
      } else {
        arch(x + dx, y, z + dz);
        arch(x + 2 * dx, y, z + 2 * dz);
        x += 2 * dx;
        z += 2 * dz;
        apart = true;
      }
      block(x, ++y, z);
      nodes.push([x, y, z]);
    }
    return nodes;
  };
  /** A hanging garden over the top block of a bough: decks of arches in tiers, each two squares wider all round, out to `r`. */
  const garden = (nodes: readonly At[], r: number): readonly At[] => {
    const [cx, top, cz] = nodes[nodes.length - 1]!;
    let y = top;
    for (let rr = r % 2 === 0 ? 2 : 1; rr <= r; rr += 2) {
      y++;
      each(cx - rr, cz - rr, cx + rr, cz + rr, (x, z) => {
        if (Math.abs(x - cx) + Math.abs(z - cz) > rr) return;
        arch(x, y, z);
        if (rr === r) decks.push([x, y, z]);
      });
    }
    gardens.push({ at: [cx, y, cz], r });
    return nodes;
  };
  /** A bough with its garden, whole or not at all; its nodes (none if left out). */
  const limbOf = (from: At, steps: string, r: number, bud = true): readonly At[] => {
    let nodes: readonly At[] = [];
    whole(() => void (nodes = garden(bough(from, steps, bud), r)));
    return nodes;
  };
  // Its boughs, each with its garden (a twig only off a bough that stands).
  const stood = LIMBS.map(() => false);
  LIMBS.forEach((l, i) => {
    if (l.of < 0 || stood[l.of]) stood[i] = limbOf(l.from, l.steps, l.r, l.bud).length > 0;
  });
  // Cottages along the great boughs, on their backs.
  LIMBS.forEach((l, n) => {
    if (!stood[n] || !l.bud || l.crown || l.r < 4) return;
    for (const i of l.r === 5 ? [2, 4] : [2]) {
      const [x, y, z] = l.nodes[i]!;
      attempt(() => styledAt(b, x, y + 1, z, 2 + (n + i) % 2, [2, 0, 5, 4, 1][(n + i) % 5]!));
    }
  });
  // Homes on ledges round the trunk.
  LEDGES.forEach((l, n) => whole(() => {
    const cells = ledgeCells(l), [x, y, z] = cells[cells.length - 1]!;
    for (const [bx, by, bz] of cells) wood(bx, by, bz);
    for (let f = 1; f <= l.high; f++) styledAt(b, x, y + f, z, 2 + (n % 2), [0, 5, 2, 4][n % 4]!);
  }));

  // The lighthouse, standing in the crown on its tuft: the World Tree's light.
  const LX = 39, LZ = 39;
  for (let y = TOP + 2; y <= TOP + 7; y++) b.block('lighthouse', LX, y, LZ);
  const light = { x: LX, y: TOP + 7, z: LZ };

  // The village in the boughs: tree houses on every garden, two storeys on the big ones, cottages and stalls
  // round them on the biggest, a stall on the middle ones.
  const colors = [0, 2, 4, 5, 1, 7];
  gardens.forEach(({ at: [x, y, z], r }, n) => {
    if (r < 3 && n % 2 === 0) return;
    const color = colors[n % colors.length]!;
    for (let f = 1; f <= (r >= 4 ? 2 : 1); f++) attempt(() => styledAt(b, x, y + f, z, 2, color));
    if (r >= 4) {
      const ring = r === 5 ? 3 : 2;
      for (const [dx, dz] of DIRS) {
        if (roll() < 0.75) attempt(() => styledAt(b, x + dx * ring, y + 1, z + dz * ring, 2, colors[(n + dx + 2 * dz + 6) % colors.length]!));
      }
      const [sx, sz] = DIRS[n % 4]!;
      attempt(() => b.block('stall', x + sz * 2, y + 1, z - sx * 2));
      if (r === 5) attempt(() => b.block('fountain', x - sz * 2, y + 1, z + sx * 2));
    } else if (r === 3) attempt(() => b.block('stall', x + 1, y + 1, z + 1));
  });
  // Bridges from garden to garden: wherever two decks at one level face each other across a gap of three
  // squares or less, an arch walk a step above them, standing on the edge of each, and a step up to it.
  const deckAt = new Map(decks.map(([x, y, z]) => [b.cell(x, y, z), owner.get(b.cell(x, y, z))!]));
  const clear = (x: number, y: number, z: number): boolean => free(x, y, z) && DIRS.every(([dx, dz]) => !owner.has(b.cell(x + dx, y, z + dz)));
  for (const [x, y, z] of decks) {
    for (const [dx, dz] of [[1, 0], [0, 1]] as const) {
      for (let gap = 1; gap <= 3; gap++) {
        const fx = x + dx * (gap + 1), fz = z + dz * (gap + 1);
        const far = deckAt.get(b.cell(fx, y, fz));
        if (far === undefined || far === deckAt.get(b.cell(x, y, z))) continue;
        const span = Array.from({ length: gap + 2 }, (_v, n): [number, number] => [x + dx * n, z + dz * n]);
        if (!span.every(([sx, sz]) => clear(sx, y + 1, sz)) || !span.slice(1, -1).every(([sx, sz]) => free(sx, y, sz))) continue;
        whole(() => {
          limb++;
          for (const [sx, sz] of span) arch(sx, y + 1, sz, BRIDGE);
        });
        for (const [sx, sz] of [[x - dx, z - dz], [fx + dx, fz + dz]] as const) {
          if (deckAt.has(b.cell(sx, y, sz)) && free(sx, y + 1, sz)) attempt(() => b.block('stairs', sx, y + 1, sz));
        }
        break;
      }
    }
  }
  // One flight of steps wherever a garden's edge lies beside another's a level higher.
  const flights = new Map<string, At>();
  for (const [x, y, z] of decks) {
    if (!free(x, y + 1, z)) continue;
    const up = DIRS.find(([dx, dz]) => deckAt.has(b.cell(x + dx, y + 1, z + dz)) && free(x + dx, y + 2, z + dz));
    if (!up) continue;
    const pair = `${deckAt.get(b.cell(x, y, z))} ${deckAt.get(b.cell(x + up[0], y + 1, z + up[1]))}`;
    const best = flights.get(pair);
    if (!best || x + z > best[0] + best[2]) flights.set(pair, [x, y + 1, z]);
  }
  for (const [x, y, z] of flights.values()) attempt(() => b.block('stairs', x, y, z));
  // Gardens on every deck, and trees; a bush on the boughs here and there; leaves over the head of the trunk.
  for (const [x, y, z] of decks) {
    if (!free(x, y + 1, z)) continue;
    attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, y + 1, z), floor: 'garden' }));
    if (roll() < 0.24) attempt(() => b.block('tree', x, y + 1, z));
  }
  for (const [x, y, z] of perches) if (free(x, y, z) && roll() < 0.6) attempt(() => b.block('tree', x, y, z));
  each(T0, T0, T1, T1, (x, z) => void (free(x, SPLIT + 1, z) && attempt(() => b.block('tree', x, SPLIT + 1, z))));
  each(T0 + 1, T0 + 1, T1 - 1, T1 - 1, (x, z) => void (free(x, NARROW + 1, z) && attempt(() => b.block('tree', x, NARROW + 1, z))));

  village(b, free, roll, DOCK_X);
  return handOver(b, ACROSS, light);
}

/** The village at the foot, on the ground itself (the crown is overhead): a landing stage, a path to the stair, a little square, cottages between the roots. */
function village(b: TownBuilder, free: (x: number, y: number, z: number) => boolean, roll: () => number, dockX: number): void {
  const lay = (floor: 'path' | 'plaza', x: number, z: number): void => void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, b.ground(x, z), z), floor }));
  let shore = T1 + 2;
  while (b.ground(dockX, shore) > 0) shore++;
  for (let z = T1 + 2; z < shore; z++) lay('path', dockX, z);
  for (let z = shore; z < shore + 5; z++) attempt(() => b.block('dock', dockX, 0, z));
  const px = dockX - 6, pz = T1 + 6;
  each(px, pz, px + 3, pz + 3, (x, z) => b.ground(x, z) === 2 && lay('plaza', x, z));
  for (const [kind, x, z] of [['fountain', px + 1, pz + 1], ['stall', px, pz], ['stall', px + 3, pz + 3], ['stall', px, pz + 3]] as const) attempt(() => b.block(kind, x, b.ground(x, z), z));
  const roots = ROOTS.flatMap((r, k) => rootLine(r, k));
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    // (Not where a root lies.)
    if (roots.some(([rx, , rz, r]) => Math.hypot(x - C - rx, z - C - rz) < r + 0.95)) return;
    if (b.ground(x, z) !== 2 || !free(x, 2, z) || b.world.floors.has(b.cell(x, 2, z)) || x === dockX || x === dockX - 1) return;
    const d = Math.hypot(x - C, z - C);
    if (d > 8 && z > C + 2 && roll() < 0.36) attempt(() => styledAt(b, x, 2, z, 2, [0, 2, 5, 7, 4][Math.floor(roll() * 5)]!));
    else if (d > 8 && roll() < 0.12) attempt(() => b.block('tree', x, 2, z));
  });
}
