// The prepared scene of the working yards (Stage 4, pieces owner): `?empire=new&ready=works`.
//
// The chapter 2 town of `ready=town`, its home Flag planted on the plaza, and then, by real edits as a player
// lays them (src/rules/roles/work-yard.lib.ts):
//
//   a sawpit     a small house at the edge of a wood, two squares of Path beside it joined to nothing:
//                staffed, its sawyers at the saw and planks racked under its shed
//   a quarry     a small house at the foot of a rock face two levels high or more, its yard of Path against
//                the face: staffed, a quarryman at the face, another splitting stone by the stack
//   a second of each, unstaffed (Hands wanted), beside an empty house: the next boat's settlers open them
//   12 blocks in hand
//
// Made the honest way (../lights-ready.ts). WRITTEN: the gold and blocks granted (Stage.grant), and the
// people (the homes full before the second pair and the empty house go up; boats would fill them over an hour).
// Where the landing has no wood by a free lot, the scene plants one (trees are free: a player would too).

import { columnIndex, key, keyX, keyZ } from '@/core/grid';
import { layBeach } from '@/life/lights/beach';
import { islandOf } from '@/terrain/land';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import type { Stage } from '../lights-ready';

/** The scene's card in the list. */
export const WORKS_SCENE = {
  id: 'works',
  name: 'The sawpit and the quarry',
  sees: 'Chapter 5’s yards by the town: a sawpit by the wood with its sawyers at the saw and planks racked, a quarry at the rock face with a quarryman at the pick; a second of each built after, by an empty house, with Hands wanted where no hand has come yet; 12 blocks in hand.',
} as const;

type Col = [number, number];
export interface Yard {
  house: Col[];
  yard: Col[];
  trees: Col[];
  /** Columns the scene raises two levels to make the rock face (where the land had none). */
  rock: Col[];
}
export interface Works {
  sawpit: Yard | null;
  quarry: Yard | null;
  sawpit2: Yard | null;
  quarry2: Yard | null;
  empty: Col[] | null;
  look: { x: number; z: number; zoom: number };
}

const D4: readonly Col[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const rect = (x0: number, z0: number, x1: number, z1: number): Col[] => {
  const out: Col[] = [];
  for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) out.push([x, z]);
  return out;
};

/** The ground's height as the world has it now (its land shaped, if it was). */
const heightAt = (st: Stage, x: number, z: number): number =>
  x < 0 || z < 0 || x >= EMPIRE_SIZE || z >= EMPIRE_SIZE ? 0 : islandOf(st.b.world, st.g.terrain).height[columnIndex(x, z)]!;

/** What the yards keep off, as the town does (Stage): the wreck and the cargo and spars on the landing's beach. */
const beachOf = new WeakMap<Stage, { x: number; z: number; r: number }[]>();
function keepOff(st: Stage): { x: number; z: number; r: number }[] {
  let k = beachOf.get(st);
  if (!k) {
    const beach = layBeach(st.g.terrain, st.g.plan.landing, st.seed);
    k = [
      { x: beach.wreck.x, z: beach.wreck.z, r: 4.5 },
      ...[...beach.pile.map((p) => p.at), ...beach.strewn.map((p) => p.at), ...beach.stand].map((p) => ({ x: p.x, z: p.z, r: 2 })),
    ];
    beachOf.set(st, k);
  }
  return k;
}

/** Nothing on the column (no block, no floor), its ground at `h`, lit, off the fire's ring and the beach's wreck. */
function bare(st: Stage, x: number, z: number, h: number): boolean {
  if (h <= 0 || heightAt(st, x, z) !== h || st.b.onTerrain(x, z) !== h || !st.field.clear(x, z)) return false;
  if (Math.hypot(x - st.fire.x, z - st.fire.z) < 3.5) return false;
  if (keepOff(st).some((k) => Math.hypot(x + 0.5 - k.x, z + 0.5 - k.z) < k.r)) return false;
  return !st.b.world.floors.has(key(x, h, z));
}

/** Columns all bare at one level, a column clear of other blocks and floors round them (so they stand alone). */
function lotFree(st: Stage, cols: readonly Col[], h: number, mine: ReadonlySet<string>): boolean {
  for (const [x, z] of cols) {
    if (!bare(st, x, z, h)) return false;
    for (const [dx, dz] of D4) {
      const nx = x + dx, nz = z + dz;
      if (mine.has(`${nx},${nz}`)) continue;
      for (let y = h - 1; y <= h + 2; y++) if (y >= 0 && st.b.world.blocks.has(key(nx, y, nz)) && st.b.world.blocks.get(key(nx, y, nz))!.kind !== 'tree') return false;
      if (st.b.world.floors.has(key(nx, h, nz))) return false;
    }
  }
  return true;
}

/** The trees within r of the columns, not counting the town's orchard (a sawyer fells wild wood, not fruit trees). */
const treesNear = (st: Stage, cols: readonly Col[], r: number): number => {
  const orchard = new Set([...st.at.entries()].filter(([id]) => id.startsWith('orchard')).flatMap(([, c]) => c.map(([x, z]) => `${x},${z}`)));
  const seen = new Set<string>(orchard);
  const base = orchard.size;
  for (const [x, z] of cols)
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const tx = x + dx, tz = z + dz, h = heightAt(st, tx, tz);
        if (h > 0 && st.b.world.blocks.get(key(tx, h, tz))?.kind === 'tree') seen.add(`${tx},${tz}`);
      }
  return seen.size - base;
};

/** Steps from the nearest of `homes` (a lot for the second pair: as far from the town's doors as the lit land allows). */
const awayFrom = (cols: readonly Col[], homes: readonly Col[]): number => Math.min(...cols.flatMap(([x, z]) => homes.map(([a, b]) => Math.abs(a - x) + Math.abs(b - z))));

const far = (cols: readonly Col[], not: readonly Col[], apart: number): boolean => cols.every(([x, z]) => not.every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - z)) >= apart));

/**
 * A sawpit's lot: a 2 × 2 house and two squares of yard beside it in a line, all bare, by the most trees (three
 * at least within three of the yard, or, if no lot has them, the nearest lot, its wood to be planted).
 */
function sawpitLot(st: Stage, not: readonly Col[], apart: number, away: readonly Col[] = []): Yard | null {
  let best: { y: Yard; score: number } | null = null;
  for (let dz = -24; dz <= 24; dz++)
    for (let dx = -24; dx <= 24; dx++) {
      const x0 = st.fire.x + dx, z0 = st.fire.z + dz;
      const h = heightAt(st, x0, z0);
      if (h <= 0) continue;
      const house = rect(x0, z0, x0 + 1, z0 + 1);
      for (const [yx, yz] of [[2, 0], [0, 2], [-2, 0], [0, -2]] as const) {
        const yard: Col[] = yx !== 0 ? [[x0 + (yx > 0 ? 2 : -1), z0], [x0 + (yx > 0 ? 3 : -2), z0]] : [[x0, z0 + (yz > 0 ? 2 : -1)], [x0, z0 + (yz > 0 ? 3 : -2)]];
        const all = [...house, ...yard];
        if (!far(all, not, apart)) continue;
        const mine = new Set(all.map(([x, z]) => `${x},${z}`));
        if (!lotFree(st, all, h, mine)) continue;
        const trees = treesNear(st, yard, 3);
        // Not by the orchard: a sawyer's yard beside fruit trees reads wrong.
        const fruit = [...st.at.entries()].filter(([id]) => id.startsWith('orchard')).some(([, c]) => c.some(([x, z]) => all.some(([ax, az]) => Math.max(Math.abs(ax - x), Math.abs(az - z)) <= 4)));
        if (fruit) continue;
        const score = (trees >= 3 ? 1000 : 0) + Math.min(trees, 6) * 10 + (away.length ? 4 * awayFrom(all, away) : -Math.hypot(dx, dz));
        if (!best || score > best.score) best = { y: { house, yard, trees: [], rock: [] }, score };
      }
    }
  if (best && treesNear(st, best.y.yard, 3) < 3) {
    // No wood by any free lot: plant one beyond the yard's end (four trees, free, as a player would).
    const [[ax, az], [bx, bz]] = best.y.yard as [Col, Col];
    const sx = Math.sign(bx - ax), sz = Math.sign(bz - az);
    const want: Col[] = [
      [bx + sx * 2 - sz, bz + sz * 2 + sx],
      [bx + sx * 2 + sz, bz + sz * 2 - sx],
      [bx + sx + sz * 2, bz + sz - sx * 2],
      [bx + sx - sz * 2, bz + sz + sx * 2],
      [bx + sx * 3, bz + sz * 3],
    ];
    best.y.trees = want;
  }
  return best?.y ?? null;
}

/**
 * A quarry's lot: a yard square at the foot of rock standing 2 or more over it (two columns of face at least),
 * a second square out from the face, and a 2 × 1 house beside that, all bare. Where the lit land has no such
 * rock (seed 7's landing has none), the nearest lot with a 3 × 2 patch of bare ground beyond the face square,
 * to be raised two levels into a rocky knoll with the land tools, as a player would.
 */
function quarryLot(st: Stage, not: readonly Col[], apart: number, away: readonly Col[] = []): Yard | null {
  let best: { y: Yard; score: number } | null = null;
  for (let dz = -26; dz <= 26; dz++)
    for (let dx = -26; dx <= 26; dx++) {
      const fx = st.fire.x + dx, fz = st.fire.z + dz;
      const h = heightAt(st, fx, fz);
      if (h <= 0) continue;
      for (const [rx, rz] of D4) {
        const [px, pz] = [rz, -rx];
        const rocky = (x: number, z: number): boolean => heightAt(st, x, z) >= h + 2;
        const natural = rocky(fx + rx, fz + rz) && (rocky(fx + rx + px, fz + rz + pz) || rocky(fx + rx - px, fz + rz - pz));
        const rock: Col[] = natural ? [] : [-1, 0, 1].flatMap((k): Col[] => [[fx + rx + px * k, fz + rz + pz * k], [fx + 2 * rx + px * k, fz + 2 * rz + pz * k]]);
        if (!natural && !rock.every(([x, z]) => bare(st, x, z, h) && !st.b.world.blocks.has(key(x, h, z)))) continue;
        // Raised rock keeps off the town's streets and squares (a bank beside one is walled, not rock).
        if (!natural && rock.some(([x, z]) => D4.some(([ex, ez]) => st.b.world.floors.has(key(x + ex, h, z + ez))))) continue;
        const b: Col = [fx - rx, fz - rz];
        for (const side of [1, -1]) {
          const h1: Col = [b[0] + px * side, b[1] + pz * side];
          const h2: Col = [h1[0] - rx, h1[1] - rz];
          const yard: Col[] = [[fx, fz], b];
          const house: Col[] = [h1, h2];
          const all = [...yard, ...house];
          if (!far([...all, ...rock], not, apart)) continue;
          const mine = new Set([...all, ...rock].map(([x, z]) => `${x},${z}`));
          if (!lotFree(st, all, h, mine)) continue;
          // The house must not stand against the rock itself (then it would be a cliff house first).
          const rockSet = new Set(rock.map(([x, z]) => `${x},${z}`));
          if (house.some(([x, z]) => D4.some(([ex, ez]) => rocky(x + ex, z + ez) || rockSet.has(`${x + ex},${z + ez}`)))) continue;
          // The face turned to the opening view (the rock north or west of the yard), so its cut is seen.
          const seen = (rx === 0 && rz === -1) || (rx === -1 && rz === 0) ? 500 : 0;
          const score = (natural ? 1000 : 0) + seen + (away.length ? 4 * awayFrom(all, away) : -Math.hypot(dx, dz));
          if (!best || score > best.score) best = { y: { house, yard, trees: [], rock }, score };
        }
      }
    }
  return best?.y ?? null;
}

/** Builds a yard by real edits: its trees, its house (one storey), its two squares of Path. */
function lay(st: Stage, y: Yard | null, color: number, floors = 1): boolean {
  if (!y) return false;
  const b = st.b;
  const was = b.world;
  try {
    // The rock raised two levels (the land tools: one level an edit).
    if (y.rock.length) for (let i = 0; i < 2; i++) b.edit({ type: 'land', up: y.rock.map(([x, z]) => columnIndex(x, z)), down: [] });
    for (const [x, z] of y.trees) {
      const w = b.world;
      try {
        b.put('tree', x, z);
      } catch {
        b.world = w;
      }
    }
    for (const [x, z] of y.house) for (let f = 0, y0 = b.onTerrain(x, z); f < floors; f++) b.block('house', x, y0 + f, z, { color });
    for (const [x, z] of y.yard) b.floor('path', x, z);
  } catch {
    b.world = was;
    return false;
  }
  st.look();
  return true;
}

/** The role the town's plans give the house at a column (tests). */
export function roleAt(st: Stage, [x, z]: Col): string | null {
  const plans = st.look();
  const c = key(x, st.b.onTerrain(x, z) - 1, z);
  const id = plans.shape.structureAt.get(c);
  return id === undefined ? null : (plans.shape.roles.get(id)?.role ?? null);
}

/** Builds the scene: the chapter 2 town, its Flag, the yards. */
export function worksScene(st: Stage, town: (st: Stage) => unknown): Works {
  town(st);
  // What the player earned by chapter 5 (WRITTEN, as the other scenes: see Stage.grant), the Flag bought and
  // planted on the plaza as chapter 2 ends, the fire built up to light the land round.
  st.grant({ gold: 9000, blocks: 300 });
  st.e.buySpecial('flag');
  const plaza = st.at.get('plaza') ?? [];
  const cx = plaza.reduce((a, c) => a + c[0], 0) / Math.max(1, plaza.length), cz = plaza.reduce((a, c) => a + c[1], 0) / Math.max(1, plaza.length);
  for (const [x, z] of [...plaza].sort((p, q) => Math.hypot(p[0] - cx, p[1] - cz) - Math.hypot(q[0] - cx, q[1] - cz))) {
    const was = st.b.world;
    try {
      st.b.put('flag', x, z);
      break;
    } catch {
      st.b.world = was;
    }
  }
  while (st.feedFire());
  st.look();
  const town0 = [...st.at.values()].flat();
  // The first pair, staffed.
  const sawpit = sawpitLot(st, [], 0);
  lay(st, sawpit, 3, 2);
  const quarry = quarryLot(st, sawpit ? [...sawpit.house, ...sawpit.yard] : [], 3);
  lay(st, quarry, 6, 2);
  // WRITTEN: the homes full (boats fill them over the chapter); the rules take the count down to the homes.
  const s = st.e.snapshot() as { chapter: number; people: number };
  s.chapter = Math.max(5, s.chapter);
  s.people = 400;
  st.e = st.fresh(s);
  st.look();
  // A minute of play: the first blocks cut, the sawyers along the log.
  st.tick(65);
  // The second pair and the empty house beside them, built after: nobody lives there yet.
  const used: Col[] = [...town0, ...(sawpit ? [...sawpit.house, ...sawpit.yard] : []), ...(quarry ? [...quarry.house, ...quarry.yard, ...quarry.rock] : [])];
  const doors: Col[] = [...st.look().shape.structures.values()].filter((x) => x.kind === 'house').flatMap((x) => x.cells.map((c): Col => [keyX(c), keyZ(c)]));
  const sawpit2 = sawpitLot(st, used, 4, doors);
  lay(st, sawpit2, 1);
  if (sawpit2) used.push(...sawpit2.house, ...sawpit2.yard);
  const quarry2 = quarryLot(st, used, 4, doors);
  lay(st, quarry2, 5);
  if (quarry2) used.push(...quarry2.house, ...quarry2.yard, ...quarry2.rock);
  let empty: Col[] | null = null;
  const near = sawpit2 ?? quarry2;
  if (near) {
    const [hx, hz] = near.house[0]!;
    let bd = Infinity;
    for (let dz = -6; dz <= 6; dz++)
      for (let dx = -6; dx <= 6; dx++) {
        const lot = rect(hx + dx, hz + dz, hx + dx + 1, hz + dz + 1);
        const h = heightAt(st, lot[0]![0], lot[0]![1]);
        const mine = new Set(lot.map(([x, z]) => `${x},${z}`));
        if (!far(lot, used, 2) || !lotFree(st, lot, h, mine)) continue;
        const d = Math.hypot(dx, dz);
        if (d < bd) [bd, empty] = [d, lot];
      }
    if (empty) {
      const was = st.b.world;
      try {
        for (const [x, z] of empty) for (let f = 0, y = st.b.onTerrain(x, z); f < 2; f++) st.b.block('house', x, y + f, z, { color: 4 });
      } catch {
        st.b.world = was;
        empty = null;
      }
    }
  }
  st.look();
  // WRITTEN: how many live in the town, so the first pair keep their hands and the second wait for theirs (homes
  // fill in the order they were built; every third person works, and the pieces take their hands in the order
  // built, hives last: Home 06e). The most people for which the first pair work and the most of the second pair
  // wait: a quarry is worked only from the house beside it, so the town must be full enough to fill that house,
  // and by then a spare hand may have walked to the second sawpit; one of the second pair always waits.
  const yardKeys = (y: Yard | null, kind: string): string | null => {
    if (!y) return null;
    const plans = st.look();
    const [x, z] = y.house[0]!;
    const id = plans.shape.structureAt.get(key(x, st.b.onTerrain(x, z) - 1, z));
    const cells = id === undefined ? [] : (plans.shape.structures.get(id)?.cells ?? []);
    return cells.length ? `${kind}@${Math.min(...cells)}` : null;
  };
  const open = [yardKeys(sawpit, 'sawpit'), yardKeys(quarry, 'quarry')].filter((k): k is string => k !== null);
  const shut = [yardKeys(sawpit2, 'sawpit'), yardKeys(quarry2, 'quarry')].filter((k): k is string => k !== null);
  const people = (st.e.snapshot() as { people: number }).people;
  const withPeople = (p: number): number => {
    const t = st.e.snapshot() as { people: number };
    t.people = p;
    st.e = st.fresh(t);
    st.look();
    const by = new Map(st.e.producers().map((x) => [x.key, x.worker ?? null] as const));
    // How many of the second pair wait, with the first pair at work; -1 when the first pair are not both at work.
    return open.every((k) => by.get(k) != null) ? shut.filter((k) => by.has(k) && by.get(k) === null).length : -1;
  };
  let best = { p: people, waiting: -1 };
  for (let p = people; p >= Math.max(1, people - 24) && best.waiting < shut.length; p--) {
    const waiting = withPeople(p);
    if (waiting > best.waiting) best = { p, waiting };
  }
  withPeople(best.p);
  st.tick(2);
  st.grant({ setBlocks: 12 });
  const mid = (cols: readonly Col[]) => ({ x: cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z: cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5 });
  const focus = [...(sawpit?.yard ?? []), ...(quarry?.yard ?? [])];
  const at = focus.length ? mid(focus) : { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
  return { sawpit, quarry, sawpit2, quarry2, empty, look: { ...at, zoom: 2.6 } };
}
