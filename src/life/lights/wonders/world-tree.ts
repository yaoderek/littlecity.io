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

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 80;
const C = (ACROSS - 1) / 2;
const dist = (x: number, z: number): number => Math.hypot(x - C, z - C);

const STEP: Record<string, readonly [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The trunk: six square to SPLIT, four to NARROW, two to the HEAD; the crown over it (to level 60). */
const T0 = 37, T1 = 42;
const SPLIT = 30, NARROW = 38, HEAD = 46;
/** The highest level anything is built at (the lighthouse's lantern is the top). */
const SKY = 62;

type At = readonly [x: number, y: number, z: number];

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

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
  // The roots: [bearing in degrees (0 east, 90 south), length, height at the trunk, curl].
  const roots = [
    [40, 27, 11, 0.025], [-12, 25, 10, -0.03], [22, 20, 7, 0.04], [75, 22, 6, 0.04], [112, 24, 8, -0.03],
    [150, 26, 9, 0.03], [190, 25, 10, -0.03], [228, 27, 11, 0.025], [262, 22, 8, 0.035], [300, 26, 10, -0.03], [338, 21, 7, 0.04],
  ] as const;
  const rootH = new Float32Array(ACROSS * ACROSS);
  for (const [deg, len, h0, curl] of roots) {
    for (let t = 4; t <= len; t += 0.25) {
      const s = (t - 4) / (len - 4);
      const a = (deg * Math.PI) / 180 + curl * (t - 4) * 3 * Math.sin(s * 4);
      const px = C + t * Math.cos(a), pz = C + t * Math.sin(a);
      const w = 1.4 * (1 - s) + 0.8;
      each(Math.floor(px - 2), Math.floor(pz - 2), Math.ceil(px + 2), Math.ceil(pz + 2), (x, z) => {
        if (x < 0 || z < 0 || x >= ACROSS || z >= ACROSS) return;
        const off = Math.hypot(x - px, z - pz);
        if (off < w) rootH[x + z * ACROSS] = Math.max(rootH[x + z * ACROSS]!, 1.6 + (h0 - 1.6) * (1 - s) ** 1.6 + 0.5 - (off / w) * 1.2);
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
  const BARK = 6, TIMBER = 3;
  const free = (x: number, y: number, z: number): boolean => y <= SKY && x >= 1 && z >= 1 && x < ACROSS - 1 && z < ACROSS - 1 && y >= b.ground(x, z) && !b.world.blocks.has(b.cell(x, y, z));
  const wood = (x: number, y: number, z: number): void => {
    if (!free(x, y, z)) throw new Error(`world-tree: no room for timber at (${x}, ${y}, ${z})`);
    styledAt(b, x, y, z, TIMBER, BARK);
  };
  let owner = new Map<number, number>();
  let limb = 0;
  const arch = (x: number, y: number, z: number): void => {
    if (!free(x, y, z)) throw new Error(`world-tree: no room for an arch at (${x}, ${y}, ${z})`);
    for (const [dx, dz] of DIRS) {
      const other = owner.get(b.cell(x + dx, y, z + dz));
      if (other !== undefined && other !== limb) throw new Error(`world-tree: boughs ${other} and ${limb} meet at (${x}, ${y}, ${z})`);
    }
    owner.set(b.cell(x, y, z), limb);
    b.block('arch', x, y, z);
  };

  // The stair in the rock, and its landing stage and path from the shore.
  turn.forEach(([x, z], i) => {
    if (i % 2 === 0 && i < 22) attempt(() => b.put('stairs', x, z));
    else attempt(() => b.path(x, z));
  });
  // The trunk above the rock: timber, six square (hollow) to SPLIT, four to NARROW, two to the head.
  for (let y = 12; y <= SPLIT; y++) each(T0, T0, T1, T1, (x, z) => void ((y === SPLIT || x === T0 || x === T1 || z === T0 || z === T1) && wood(x, y, z)));
  for (let y = SPLIT + 1; y <= NARROW; y++) each(T0 + 1, T0 + 1, T1 - 1, T1 - 1, (x, z) => void ((y === NARROW || x === T0 + 1 || x === T1 - 1 || z === T0 + 1 || z === T1 - 1) && wood(x, y, z)));
  for (let y = NARROW + 1; y <= HEAD; y++) each(T0 + 2, T0 + 2, T1 - 2, T1 - 2, (x, z) => wood(x, y, z));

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
      const [dx, dz] = STEP[s.toUpperCase()]!;
      perches.push([x, y + 1, z]);
      if (s === s.toUpperCase()) {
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
  /** Twigs off a bough's node, one to each side of it, each with a small garden. */
  const twigs = (nodes: readonly At[], i: number, sides: string, r = 2): void => {
    const at = nodes[i];
    if (!at) return;
    for (const s of sides) limbOf(at, s, r, false);
  };

  // The low boughs, one to each quarter (from the six-square trunk), long, with the biggest gardens.
  const lo = 14;
  const west = limbOf([T0 - 1, lo, 39], 'WwwWwwW', 5);
  const north = limbOf([40, lo + 2, T0 - 1], 'NnNnnN', 5);
  const east = limbOf([T1 + 1, lo + 1, 40], 'EeEeeE', 5);
  const south = limbOf([39, lo + 3, T1 + 1], 'SSsSsS', 5);
  // The middle boughs, between them, from the same trunk higher up.
  const nw = limbOf([T0 - 1, 21, 37], 'NwnWnW', 4);
  const ne = limbOf([42, 22, T0 - 1], 'EnEnE', 4);
  const se = limbOf([T1 + 1, 21, 42], 'SesEsE', 4);
  const sw = limbOf([37, 22, T1 + 1], 'WsWsW', 4);
  // Twigs off them all.
  for (const [nodes, sides] of [[west, ['N', 's']], [north, ['W', 'e']], [east, ['N', 's']], [south, ['E', 'w']]] as const) {
    twigs(nodes, 3, sides.join(''), 2);
    twigs(nodes, 5, sides.join(''), 2);
  }
  for (const [nodes, sides] of [[nw, ['N', 'W']], [ne, ['N', 'E']], [se, ['S', 'E']], [sw, ['S', 'W']]] as const) twigs(nodes, 3, sides.join(''), 2);
  // The upper boughs, from the four-square trunk.
  limbOf([T0, 31, 39], 'WwW', 3);
  limbOf([T1, 32, 40], 'EeE', 3);
  limbOf([40, 31, T0], 'NnN', 3);
  limbOf([39, 32, T1], 'SsS', 3);
  limbOf([T0, 34, 38], 'nWn', 3);
  limbOf([T1, 34, 41], 'sEs', 3);
  limbOf([41, 35, T0], 'eNe', 3);
  limbOf([38, 35, T1], 'wSw', 3);
  // The top boughs, from the two-square trunk.
  limbOf([T0 + 1, 40, 39], 'ww', 2);
  limbOf([T1 - 1, 40, 40], 'ee', 2);
  limbOf([40, 41, T0 + 1], 'nn', 2);
  limbOf([39, 41, T1 - 1], 'ss', 2);

  // The crown: a canopy spreading over everything below, tier on tier, each two squares wider all round than the
  // one under it, out to CROWN squares from the head of the trunk; the gardens and a village on its top; a tuft
  // over the middle and the lighthouse in the tuft.
  limb++;
  const TIERS = 9, CROWN = 16.5;
  const reach = (tier: number): number => Math.min(CROWN, 2 * tier + 1.2);
  for (let tier = 1; tier <= TIERS; tier++) {
    const y = HEAD + tier, r = reach(tier);
    // A square is decked if it stands on something, or hangs at most two squares out from a standing one both
    // along and across (an arch run hanging further would grow a pier to the ground).
    const stands = (x: number, z: number): boolean => b.world.blocks.has(b.cell(x, y - 1, z));
    const hangs = (x: number, z: number, dx: number, dz: number): boolean => stands(x + dx, z + dz) || stands(x + 2 * dx, z + 2 * dz) || stands(x - dx, z - dz) || stands(x - 2 * dx, z - 2 * dz);
    // Outward from the middle, so each square has its neighbour toward the trunk to hang from.
    const ring: [number, number][] = [];
    each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => void (dist(x, z) <= r && ring.push([x, z])));
    ring.sort((p, q) => dist(p[0], p[1]) - dist(q[0], q[1]));
    // (An arch spans the way its run is longer: along x where it is further out east or west than north or south.)
    const holds = (x: number, z: number): boolean => {
      if (stands(x, z)) return true;
      const ax = Math.abs(x - C), az = Math.abs(z - C);
      const alongX = hangs(x, z, 1, 0), alongZ = hangs(x, z, 0, 1);
      return ax - az >= 2 ? alongX : az - ax >= 2 ? alongZ : alongX && alongZ;
    };
    for (const [x, z] of ring) if (free(x, y, z) && holds(x, z)) attempt(() => arch(x, y, z));
  }
  const TOP = HEAD + TIERS;
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    if (dist(x, z) > 1.6 && b.world.blocks.get(b.cell(x, TOP, z))?.kind === 'arch') decks.push([x, TOP, z]);
  });
  each(39, 39, 40, 40, (x, z) => wood(x, TOP + 1, z));
  // The crown's village: a ring of tree houses on its top.
  for (let n = 0; n < 8; n++) {
    const a = (n / 8) * Math.PI * 2 + 0.4;
    gardens.push({ at: [Math.round(C + 9 * Math.cos(a)), TOP, Math.round(C + 9 * Math.sin(a))], r: n % 2 ? 4 : 3 });
  }
  // The lighthouse, standing in the crown on its tuft: the World Tree's light.
  const LX = 39, LZ = 39;
  for (let y = TOP + 2; y <= TOP + 5; y++) b.block('lighthouse', LX, y, LZ);
  const light = { x: LX, y: TOP + 5, z: LZ };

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
          for (const [sx, sz] of span) arch(sx, y + 1, sz);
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
    if (roll() < 0.72) attempt(() => b.block('tree', x, y + 1, z));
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
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    if (b.ground(x, z) !== 2 || !free(x, 2, z) || b.world.floors.has(b.cell(x, 2, z)) || x === dockX || x === dockX - 1) return;
    const d = Math.hypot(x - C, z - C);
    if (d > 8 && z > C + 2 && roll() < 0.36) attempt(() => styledAt(b, x, 2, z, 2, [0, 2, 5, 7, 4][Math.floor(roll() * 5)]!));
    else if (d > 8 && roll() < 0.12) attempt(() => b.block('tree', x, 2, z));
  });
}
