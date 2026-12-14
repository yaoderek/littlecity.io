// The prepared scene of the town at work (Stage 4, Work owner): `?empire=new&ready=chains`.
//
// Chapter 5's town, about forty people, and three things to read by watching:
//
//   the bread    grain → flour → loaves → the stall, whole and compact on one side: a wheat field by its
//                windmill, a bakery and a stall round a small square, each link a few steps long, a carrier
//                on every one
//   the apples   on the other side an orchard and its shop 26 steps apart over grass, apples stacked at the
//                orchard's door (the walk is too long for one carrier), a lane laid along it with six squares
//                missing and six squares of Path in hand: pave the gaps and the carrier comes back pushing a
//                handcart, and the stack goes down within a minute
//   the stall    crates waiting at the market stall's counter (more arrives than it sells), beside an empty
//                square of its plaza, and a second Stall held: put it there and the crates go
//
// Made the honest way (lights-ready.ts): the chapter 2 town, then real edits for the rest and the rules'
// own calls. WRITTEN (no call makes them in a scene's time): the chapter (5), the people (the homes full).

import { key, keyX, keyZ } from '@/core/grid';
import type { Stage } from '../lights-ready';

/** The scene's card in the list. */
export const CHAINS_SCENE = {
  id: 'chains',
  name: 'The town works',
  sees: 'Chapter 5 by the fire: sacks and loaves carried along the whole bread chain (field, mill, bakery, stall), handcarts on the square; crates waiting at the stall with a second Stall held for the empty squares beside it; an orchard and its shop down a lane with gaps to pave.',
} as const;

/** A lot: its corner (absolute columns) and its ground's height. */
export interface Lot {
  x: number;
  z: number;
  y: number;
}

/** Is a column free to build on: land at height `h`, lit, no block or floor on it, off the fire's ring. */
function free(st: Stage, x: number, z: number, h: number): boolean {
  const b = st.b;
  if (b.onTerrain(x, z) !== h) return false;
  if (!st.field.clear(x, z)) return false;
  if (Math.hypot(x - st.fire.x, z - st.fire.z) < 3.5) return false;
  for (let y = h - 1; y <= h + 3; y++) {
    if (y < 0) continue;
    const c = key(x, y, z);
    if (b.world.blocks.has(c) || b.world.floors.has(c)) return false;
  }
  // Keep a column clear of anything built (so new buildings stay their own).
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    for (let y = h - 1; y <= h + 2; y++) if (y >= 0 && b.world.blocks.has(key(x + dx, y, z + dz))) return false;
  }
  return true;
}

/** Is there dry land all the way in a straight line from the fire (the town walks there; no stream between)? */
function dryFromFire(st: Stage, x: number, z: number): boolean {
  const n = Math.ceil(Math.hypot(x - st.fire.x, z - st.fire.z) * 2);
  for (let i = 0; i <= n; i++) {
    const cx = Math.floor(st.fire.x + 0.5 + ((x - st.fire.x) * i) / Math.max(1, n));
    const cz = Math.floor(st.fire.z + 0.5 + ((z - st.fire.z) * i) / Math.max(1, n));
    if (st.b.onTerrain(cx, cz) <= 0) return false;
  }
  return true;
}

/** The free lot of `w` × `d` columns nearest a point (and at least `apart` from `not`, and none of `passed`), or null. */
export function findLot(st: Stage, w: number, d: number, near: { x: number; z: number }, not: Lot[] = [], apart = 0, passed: Lot[] = []): Lot | null {
  let best: Lot | null = null, bd = Infinity;
  for (let dz = -26; dz <= 26; dz++)
    for (let dx = -26; dx <= 26; dx++) {
      const x0 = Math.round(near.x) + dx, z0 = Math.round(near.z) + dz;
      const dist = Math.hypot(x0 + w / 2 - near.x, z0 + d / 2 - near.z);
      if (dist >= bd) continue;
      if (not.some((n) => Math.hypot(x0 - n.x, z0 - n.z) < apart)) continue;
      if (passed.some((n) => n.x === x0 && n.z === z0)) continue;
      const h = st.b.onTerrain(x0, z0);
      if (h <= 0 || !dryFromFire(st, x0, z0) || !dryFromFire(st, x0 + w - 1, z0 + d - 1)) continue;
      let ok = true;
      for (let z = z0; z < z0 + d && ok; z++) for (let x = x0; x < x0 + w && ok; x++) ok = free(st, x, z, h);
      if (!ok) continue;
      bd = dist;
      best = { x: x0, z: z0, y: h };
    }
  return best;
}

/** What the scene built, for the test and the camera. */
export interface Chains {
  bread: Lot | null;
  apples: Lot | null;
  shop: Lot | null;
  /** The six lane squares left unpaved (absolute columns), and the orchard's and the shop's places. */
  gaps: [number, number][];
  /** (Platform 08.) Every column of the works the camera is to hold: the bread's lot, the orchard, its lane and its shop. */
  works: [number, number][];
  look: { x: number; z: number; zoom: number };
}

const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]);
  return out;
};

/**
 * A lane from `from` to a shop's lot (a 2 × 2 square and a 2 × 2 house east of it) 22–30 steps away, straight
 * or with one bend, every column of it free: the lane's columns and the shop's lot.
 */
function laneTo(st: Stage, from: [number, number], h: number, lo = 20, hi = 30): { lane: [number, number][]; shop: Lot } | null {
  const ok = (x: number, z: number): boolean => free(st, x, z, h);
  // A lane may run beside things (it only needs open, lit ground of its own level).
  const open = (x: number, z: number): boolean => {
    if (st.b.onTerrain(x, z) !== h || !st.field.clear(x, z) || Math.hypot(x - st.fire.x, z - st.fire.z) < 3.5) return false;
    for (let y = h - 1; y <= h + 3; y++) if (y >= 0 && (st.b.world.blocks.has(key(x, y, z)) || st.b.world.floors.has(key(x, y, z)))) return false;
    return true;
  };
  let best: { lane: [number, number][]; shop: Lot; score: number } | null = null;
  for (let dz = -24; dz <= 24; dz++)
    for (let dx = -30; dx <= 30; dx++) {
      const steps = Math.abs(dx) + Math.abs(dz);
      if (steps < lo || steps > hi) continue;
      const sx = from[0] + dx, sz = from[1] + dz;
      // The shop's lot: the square at the lane's end, the house beside it.
      let lotOk = true;
      for (const [cx, cz] of rect(sx, sz, sx + 3, sz + 1)) lotOk &&= ok(cx, cz);
      if (!lotOk) continue;
      for (const bendFirst of ['x', 'z'] as const) {
        const lane: [number, number][] = [];
        let [cx, cz] = from;
        const stepX = Math.sign(dx), stepZ = Math.sign(dz);
        const go = (axis: 'x' | 'z'): void => {
          if (axis === 'x') while (cx !== sx) { cx += stepX; lane.push([cx, cz]); }
          else while (cz !== sz) { cz += stepZ; lane.push([cx, cz]); }
        };
        go(bendFirst);
        go(bendFirst === 'x' ? 'z' : 'x');
        lane.pop();
        if (!lane.every(([lx, lz]) => open(lx, lz))) continue;
        const score = Math.abs(steps - Math.min(26, hi)) + (dz !== 0 && dx !== 0 ? 10 : 0);
        if (!best || score < best.score) best = { lane, shop: { x: sx, z: sz, y: h }, score };
      }
    }
  return best && { lane: best.lane, shop: best.shop };
}

/** The sellers' places now (stalls, shops, inns, bakeries): an orchard is put far from all of them but its own shop. */
function sellers(st: Stage): { x: number; z: number }[] {
  return st.e
    .producers()
    .filter((p) => p.kind === 'stall' || p.kind === 'shop' || p.kind === 'inn' || p.kind === 'bakery')
    .map((p) => ({ x: keyX(p.at), z: keyZ(p.at) }));
}

/** Builds the scene: the first night got through, then the town at work, by real edits. */
export function chainsScene(st: Stage, night: (st: Stage) => void): Chains {
  night(st);
  for (const at of [95, 115, 135, 155, 175]) {
    st.tickTo(at);
    st.e.feedSpar();
  }
  st.tickTo(200);
  // What the player earned and bought by chapter 5 (WRITTEN, as the other scenes: see Stage.grant).
  st.grant({ gold: 6000, blocks: 400 });
  for (const p of ['stall', 'stall', 'windmill'] as const) st.e.buySpecial(p);
  while (st.feedFire());
  st.look();
  const b = st.b;
  const tryBuild = (fn: () => void): void => {
    const was = b.world;
    try {
      fn();
    } catch {
      b.world = was;
    }
  };
  const house = (x: number, z: number, w = 2, d = 2, floors = 2): void =>
    tryBuild(() => {
      for (const [cx, cz] of rect(x, z, x + w - 1, z + d - 1)) for (let f = 0, y = b.onTerrain(cx, cz); f < floors; f++) b.block('house', cx, y + f, cz, { color: 'auto' });
    });
  const floor = (kind: 'plaza' | 'garden' | 'path', cols: [number, number][]): void => {
    for (const [x, z] of cols) tryBuild(() => b.floor(kind, x, z));
  };
  const put = (kind: 'stall' | 'windmill' | 'tree', x: number, z: number, n = 1): void => {
    for (let i = 0; i < n; i++) tryBuild(() => b.put(kind, x, z));
  };

  // The bread, compact, by the fire: a wheat field by its windmill, a square with a bakery, a shop and a
  // stall on it (one square of it left empty), a lane from the mill.
  const bread = findLot(st, 8, 7, st.fire);
  if (bread) {
    const { x, z } = bread;
    floor('garden', rect(x, z, x + 2, z + 1));
    put('windmill', x + 3, z, 2);
    floor('path', rect(x, z + 2, x + 4, z + 2));
    floor('plaza', rect(x + 5, z + 2, x + 7, z + 4));
    put('stall', x + 5, z + 2);
    house(x + 5, z + 5, 2, 2, 2);
    house(x + 7, z + 5, 1, 2, 2);
  }
  st.look();
  // The apples: an orchard of six far from every seller, and its own shop about 26 steps along a lane (bent
  // where the land asks) over grass, six squares of it left for the player to pave. (Platform 06: chosen
  // before the homes and built after them, so the homes leave its room on a landing whose strand took ground
  // near the fire.)
  const gaps: [number, number][] = [];
  let apples: Lot | null = null;
  let shopAt: Lot | null = null;
  let lane: [number, number][] = [];
  const away = sellers(st);
  const candidates: { lot: Lot; far: number }[] = [];
  for (let dz = -20; dz <= 20; dz++)
    for (let dx = -20; dx <= 20; dx++) {
      const x0 = st.fire.x + dx, z0 = st.fire.z + dz;
      const h = b.onTerrain(x0, z0);
      if (h <= 0 || !dryFromFire(st, x0, z0)) continue;
      let ok = true;
      for (const [cx, cz] of rect(x0, z0, x0 + 5, z0 + 3)) ok &&= free(st, cx, cz, h);
      if (!ok) continue;
      const far = Math.min(99, ...away.map((p) => Math.abs(p.x - x0 - 5) + Math.abs(p.z - z0 - 1)));
      candidates.push({ lot: { x: x0, z: z0, y: h }, far });
    }
  candidates.sort((p, q) => q.far - p.far || p.lot.x - q.lot.x || p.lot.z - q.lot.z);
  // (Platform 06: farther from every seller than its own lane is long, so its apples go down the lane; if the
  // lit ground has no spot that far, as on landing 3, a lane shorter than the way to the nearest seller, its
  // gaps every other square.)
  let near = false;
  for (const far of [true, false]) {
    for (const c of far ? candidates : candidates.slice(0, 60)) {
      if (far && c.far < 24) break;
      const found = far ? laneTo(st, [c.lot.x + 5, c.lot.z + 1], c.lot.y) : laneTo(st, [c.lot.x + 5, c.lot.z + 1], c.lot.y, 11, Math.max(11, c.far - 3));
      if (!found || (far && found.lane.length + 4 > c.far)) continue;
      apples = c.lot;
      shopAt = found.shop;
      lane = found.lane;
      break;
    }
    if (apples) break;
    near = true;
  }
  // The apples' ground, with a column round it: no home is put there.
  const kept = new Set<number>();
  const keep = (cols: [number, number][]): void => {
    for (const [x, z] of cols) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) kept.add(x + dx + (z + dz) * 4096);
  };
  if (apples && shopAt) {
    keep(rect(apples.x, apples.z, apples.x + 5, apples.z + 3));
    keep(rect(shopAt.x, shopAt.z, shopAt.x + 3, shopAt.z + 1));
    keep(lane);
  }
  // (Platform 06.) With its apples down a short lane, a second orchard by the sellers keeps crates at the stall.
  let second: Lot | null = null;
  if (near && apples && shopAt)
    for (const c of [...candidates].sort((p, q) => p.far - q.far)) {
      if (rect(c.lot.x - 1, c.lot.z - 1, c.lot.x + 6, c.lot.z + 4).some(([x, z]) => kept.has(x + z * 4096))) continue;
      second = c.lot;
      keep(rect(c.lot.x, c.lot.z, c.lot.x + 5, c.lot.z + 3));
      break;
    }
  // Homes for about forty, round the fire. (Platform 06: none on the apples' ground, and a home its people
  // could not walk to, as on a strand below the town's ground, is taken down again and its lot passed over.)
  const passed: Lot[] = [];
  let tries = 0;
  const addHome = (): boolean => {
    for (; tries < 60; tries++) {
      const lot = findLot(st, 2, 2, st.fire, bread ? [bread] : [], 6, passed);
      if (!lot) return false;
      passed.push(lot);
      if (rect(lot.x, lot.z, lot.x + 1, lot.z + 1).some(([x, z]) => kept.has(x + z * 4096))) continue;
      const was = b.world, before = st.e.unreached().length;
      house(lot.x, lot.z, 2, 2, 2);
      st.look();
      if (st.e.unreached().length <= before) return true;
      b.world = was;
      st.look();
    }
    return false;
  };
  for (let built = 0; built < 10 && addHome(); built++);
  if (apples && shopAt) {
    for (const o of second ? [apples, second] : [apples]) for (const [tx, tz] of [[0, 0], [2, 0], [4, 0], [0, 2], [2, 2], [4, 2]] as const) put('tree', o.x + tx, o.z + tz);
    floor('plaza', rect(shopAt.x, shopAt.z, shopAt.x + 1, shopAt.z + 1));
    house(shopAt.x + 2, shopAt.z, 2, 2, 2);
    for (const [i, cell] of lane.entries()) {
      if (i % (lane.length >= 19 ? 4 : 2) === (lane.length >= 19 ? 2 : 1) && gaps.length < 6) gaps.push(cell);
      else floor('path', [cell]);
    }
  }
  st.look();
  // WRITTEN: chapter 5, and the homes full (boats would fill them over an hour of play). (Platform 06: and a
  // home more while any work stands unstaffed, up to four. Home 12: every place works, so none is added now.)
  for (let more = 0; ; more++) {
    const s = st.e.snapshot() as { chapter: number; people: number };
    s.chapter = Math.max(5, s.chapter);
    s.people = 400;
    st.e = st.fresh(s);
    st.look();
    if (more >= 4 || st.e.producers().every((p) => p.worker !== null) || !addHome()) break;
  }
  st.tick(60);
  // (Platform 08: the camera on the works, the bread and the orchard's lane together, not on the bread alone
  // with the lane off the screen's edge and half the picture grass.)
  const works: [number, number][] = [
    ...(bread ? rect(bread.x, bread.z, bread.x + 7, bread.z + 6) : []),
    ...(apples ? rect(apples.x, apples.z, apples.x + 5, apples.z + 3) : []),
    ...(shopAt ? rect(shopAt.x, shopAt.z, shopAt.x + 3, shopAt.z + 1) : []),
    ...lane,
  ];
  return { bread, apples, shop: shopAt, gaps, works, look: works.length ? lookOver(works) : { x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: 2.6 } };
}

/** The map's height in world units at zoom 1 (src/render/camera.ts, `pixelsPerUnit`), and the view's tilt. */
const VIEW_UNITS = 48, VIEW_TILT = Math.sin((35 * Math.PI) / 180);
/**
 * (Platform 08.) The camera for a set of columns: their middle as the screen sees it, and as close as shows
 * them all on a 1024 × 700 screen with room to spare (never closer than 2.6, the scenes' usual, nor farther
 * than 1.6, where a mill is still a mill). The view is turned 45°: across the screen runs x − z, down it x + z.
 */
export function lookOver(cols: readonly (readonly [number, number])[]): { x: number; z: number; zoom: number } {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x, z] of cols) {
    u0 = Math.min(u0, x - z);
    u1 = Math.max(u1, x - z);
    v0 = Math.min(v0, x + z);
    v1 = Math.max(v1, x + z);
  }
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  // Four fifths of the screen's width (1024 / 700 of its height) and three fifths of its height, the bars left clear.
  const across = (0.8 * VIEW_UNITS * (1024 / 700)) / (((u1 - u0 + 2) * Math.SQRT1_2) || 1);
  const down = (0.6 * VIEW_UNITS) / (((v1 - v0 + 2) * Math.SQRT1_2 * VIEW_TILT) || 1);
  const zoom = Math.max(1.6, Math.min(2.6, across, down));
  return { x: (u + v) / 2 + 0.5, z: (v - u) / 2 + 0.5, zoom: Math.round(zoom * 100) / 100 };
}

/** The six gaps paved (what the player does with the Path in hand), for the test. */
export function paveGaps(st: Stage, gaps: readonly [number, number][]): number {
  let n = 0;
  for (const [x, z] of gaps) {
    const was = st.b.world;
    try {
      st.b.floor('path', x, z);
      n++;
    } catch {
      st.b.world = was;
    }
  }
  st.look();
  return n;
}

