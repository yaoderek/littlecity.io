// The flag going up (design 4: chapter 2's end, "The flag goes up"). Owner: Town.
//
// When the home Flag is placed (any Flag the player places in an empire, the first time it is seen), it
// stands at first as a bare pole on its stone foot, the banner furled at the foot. The town comes out and
// gathers round it in a ring, facing it, at a brisk walk. Once six of them stand there (Home 06b2: or all who
// are coming, in a smaller town; or after GATHER_MOST seconds), the banner runs up the pole, hand over hand,
// while they watch and the rest walk up; as it reaches the top, hats fly up into the air and everybody
// cheers, and the hats come down into their hands. Then they go back to what they were doing. The
// banner at the top is the placed Flag itself: the bare pole and the running banner are the Flag's own
// drawing (src/parts/lights/flag.ts), and the Flag takes their place unseen.
//
// Caps: people gathered 24 (12 on a phone, 6 at the rough levels); hats thrown, as many.

import { CELL_H, inColumnBounds, key as keyAt, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationZ, translation, type Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { flagFrame } from '@/gen/flag/flag.gen';
import { bannerTop, cheerHatMesh, flagBannerMesh, flagPoleMesh, FOOT, poleLean } from '@/parts/lights/flag';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { FLAG } from '@/style/flag';
import { arc, easeInOut } from '../motion/ease';
import { place } from '../motion/pose';
import type { Person } from '../people/crowd';
import { raidsOf } from '../raid/raids';
import type { Board, Chain } from '../town/board';
import { reaches } from '../town/hands';
import { empireOf, type TownEmpire } from './empire';
import { capFor, MeshPool, zoomScale } from './view';

/** Seconds: the longest the town is waited for, the banner's run up the pole, the cheer. */
export const GATHER_MOST = 16, RAISE = 6, CHEER = 4;
/** (Home 06b2) The banner starts up the pole once this many stand round it (or everybody who is coming, if fewer). */
export const GATHER_FEW = 6;

interface Ceremony {
  sid: StructureId;
  cell: CellKey;
  frame: Mat4;
  lean: number;
  lift: InstanceHandle | null;
  pole: InstanceHandle;
  banner: InstanceHandle;
  /** 'gather' → 'raise' → 'cheer' → over. */
  phase: 'gather' | 'raise' | 'cheer';
  age: number;
  people: Person[];
  /** (Home 06b2) Where each of them was asked to stand. */
  places: Map<Person, { x: number; z: number }>;
  /** Thrown from where each stood as the banner reached the top (not wherever they walk off to). */
  hats: { x: number; y: number; z: number; delay: number; spin: number }[];
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  shape: ShapePlan | null;
  /** Flags seen standing (a flag seen when the empire was first seen gets no ceremony). */
  seen: Set<StructureId> | null;
  now: Ceremony | null;
  queue: StructureId[];
  chain: Chain;
  pool: MeshPool;
  raised: number;
  /** (Home 06b2) The last call's count, for the console: who was asked and who could not come. */
  why: string;
  who: string;
}

const M = new Array<number>(16).fill(0);

/** Who comes out for it: grown-ups and children out and about or at home, not held by a chain of their own. */
function handy(board: Board, p: Person): boolean {
  if (p.raider || p.shutIn || p.leaving || p.mode === 'gone' || p.scuffle) return false;
  if (!(p.visible || p.mode === 'home') || board.claimedBy(p) !== null) return false;
  const plan = board.plans.get(p);
  return !plan || (!plan.chain.id.startsWith('lights') && plan.chain.id !== 'raid' && plan.chain.id !== 'wedding');
}

/** Ring places round the flag's cell where people can stand, nearest the ring first. */
function ringCells(board: Board, cell: CellKey, n: number): CellKey[] {
  const nav = board.nav;
  if (!nav) return [];
  const cx = keyX(cell), cz = keyZ(cell), y = keyY(cell);
  const out: { c: CellKey; d: number }[] = [];
  for (let dz = -4; dz <= 4; dz++) {
    for (let dx = -4; dx <= 4; dx++) {
      const r = Math.hypot(dx, dz);
      if (r < 1 || r > 4.2 || !inColumnBounds(cx + dx, cz + dz)) continue;
      for (const dy of [0, 1, -1]) {
        if (y + dy < 0) continue;
        const k = keyAt(cx + dx, y + dy, cz + dz);
        if (!nav.nodeAt.has(k) || board.shape?.kinds.has(k)) continue;
        // (Home 06b2: close round the pole first, so six people read as a gathering and not as passers-by.)
        out.push({ c: k, d: Math.abs(r - 1.5) + (dy === 0 ? 0 : 2) });
        break;
      }
    }
  }
  out.sort((a, b) => a.d - b.d || a.c - b.c);
  return out.slice(0, n).map((o) => o.c);
}

function gather(st: State, c: Ceremony): void {
  const board = raidsOf(st.stage).board;
  if (!board?.nav) return;
  const most = capFor(24, 12, 6);
  const fx = keyX(c.cell) + 0.5, fz = keyZ(c.cell) + 0.5;
  const free = board.crowd.people.filter((p) => handy(board, p));
  const all = board.crowd.people.filter((p) => !p.raider);
  let noSpot = 0;
  free.sort((a, b) => Math.hypot(a.x - fx, a.z - fz) - Math.hypot(b.x - fx, b.z - fz) || a.index - b.index);
  const spots = ringCells(board, c.cell, most);
  const taken = new Set<CellKey>();
  for (const p of free) {
    if (c.people.length >= most) break;
    const spot = spots.find((s) => !taken.has(s) && reaches(board, p, s));
    if (spot === undefined) {
      noSpot++;
      continue;
    }
    taken.add(spot);
    const sc = board.centre(spot);
    const face = Math.atan2(fx - sc.x, fz - sc.z);
    board.claim(p, st.chain);
    c.places.set(p, { x: sc.x, z: sc.z });
    board.assign(p, { chain: st.chain, at: 0, steps: [board.stepAt(spot, { face, pose: 'look', linger: GATHER_MOST + RAISE + CHEER + 30, brisk: true, tag: 'lights:flag' })] });
    c.people.push(p);
  }
  st.why = `town ${all.length} handy ${free.length} claimed ${all.filter((p) => board.claimedBy(p) !== null && board.claimedBy(p) !== st.chain).length} unseen ${all.filter((p) => !(p.visible || p.mode === 'home')).length} places ${spots.length} nospot ${noSpot} coming ${c.people.length}`;
}

/** Whether this one of those gathered stands at their place by the pole now (the board lets a one-step plan go on arrival, so the plan cannot say). */
function isThere(c: Ceremony, p: Person): boolean {
  const at = c.places.get(p);
  return !!at && p.visible && p.mode === 'linger' && Math.hypot(p.x - at.x, p.z - at.z) < 0.8;
}

/** How many of those gathered stand at their place by the pole now. */
function thereNow(c: Ceremony): number {
  let n = 0;
  for (const p of c.people) if (isThere(c, p)) n++;
  return n;
}

/** Enough of the town stands round the pole for the banner to go up: GATHER_FEW, or all who are coming. */
function enoughThere(c: Ceremony): boolean {
  return thereNow(c) >= Math.min(GATHER_FEW, c.people.length);
}

/** (The console.) Each of those gathered: how they are moving and how far from their place. */
function whoNow(st: State, c: Ceremony): string {
  const board = raidsOf(st.stage).board;
  return c.people.map((p) => {
    const at = c.places.get(p);
    const piece = p.mode === 'walk' ? p.walk?.[p.at]?.kind ?? '' : '';
    return `${p.mode}${board?.plans.get(p)?.chain === st.chain ? '' : '-'}${p.brisk ? '!' : ''}${at ? Math.hypot(p.x - at.x, p.z - at.z).toFixed(0) : '?'}:${piece}:${p.goal?.kind ?? ''}/${p.goal?.haunt?.type ?? p.goal?.errand?.tag ?? ''}:${p.visible ? 'v' : 'h'}:s${p.stuck.toFixed(0)}:${p.want ? 'w' : ''}`;
  }).join(' ');
}

/** The cheer: everybody gathered cheers where they stand, then goes home. */
function cheer(st: State, c: Ceremony): void {
  const board = raidsOf(st.stage).board;
  if (!board) return;
  const fx = keyX(c.cell) + 0.5, fz = keyZ(c.cell) + 0.5;
  c.people.forEach((p, i) => {
    const node = p.node >= 0 ? board.nav?.nodes[p.node]?.cell : undefined;
    if (node === undefined) return;
    // (Home 06b2) One step, the cheer: at its end the plan is over and they go back to what they were doing
    // (the town's own day picks them up where it left them; nobody is marched home).
    const steps = [board.stepAt(node, { face: Math.atan2(fx - p.x, fz - p.z), pose: 'cheer', linger: CHEER + (i % 3) * 0.3, tag: 'lights:flag-cheer', done: () => void board.unclaim(p) })];
    board.assign(p, { chain: st.chain, at: 0, steps, fail: () => board.unclaim(p) });
    c.hats.push({ x: p.x, y: p.y, z: p.z, delay: rand(st.seed, 'hat', i) * 0.5, spin: rand(st.seed, 'spin', i) * 6 });
  });
}

function start(st: State, sid: StructureId): void {
  const s = st.shape?.structures.get(sid);
  if (!s) return;
  const cell = s.cells[0]!;
  const wobble = rand(s.seed, 'flag', 'wobble');
  const frame = flagFrame(cell, st.seed);
  const lift = st.stage.liftStructure(sid);
  lift?.setVisible(false);
  const pole = st.stage.spawnMesh(flagPoleMesh(wobble), frame);
  const banner = st.stage.spawnMesh(flagBannerMesh(s.color, wobble), compose(frame, translation(0, FOOT, 0), rotationZ(poleLean(wobble)), translation(0, 0.25, 0)));
  st.now = { sid, cell, frame, lean: poleLean(wobble), lift, pole, banner, phase: 'gather', age: 0, people: [], places: new Map(), hats: [] };
  gather(st, st.now);
}

function end(st: State): void {
  const c = st.now;
  if (!c) return;
  // The Flag itself takes the place of the pole and banner in the same frame.
  c.lift?.setVisible(true);
  c.lift?.release();
  c.pole.release();
  c.banner.release();
  const board = raidsOf(st.stage).board;
  for (const p of c.people) {
    if (board?.plans.get(p)?.chain === st.chain) board.drop(p);
    board?.unclaim(p);
  }
  st.now = null;
}

function step(st: State, dt: number): void {
  const c = st.now;
  if (!c) {
    if (st.queue.length) start(st, st.queue.shift()!);
    return;
  }
  c.age += dt;
  // Held hidden every frame: the landing bounce shares the lifted slot.
  if (c.phase !== 'cheer') c.lift?.setVisible(false);
  // Those who come out of their doors meanwhile join (art-1 fix 16: in a small town the banner once went up
  // with nobody there); it is not run up before anybody has come, unless nobody comes at all.
  if (c.phase === 'gather' && Math.floor(c.age / 1.5) !== Math.floor((c.age - dt) / 1.5)) gather(st, c);
  if (Math.floor(c.age / 1.5) !== Math.floor((c.age - dt) / 1.5)) st.who = whoNow(st, c);
  // (Home 06b2) Asked again, those already out walking: planting the Flag redraws the town's ways, and the crowd
  // then lets go of every walker's next thought (src/life/people/crowd.ts, the new graph), so half of those
  // asked walked on to the shop or the garden they were bound for and never came. Asking is nothing to one
  // already thinking of it.
  if (c.phase !== 'cheer') {
    const board = raidsOf(st.stage).board;
    for (const p of c.people) {
      if (p.mode === 'walk' && p.goal?.errand?.tag !== 'lights:flag' && board?.plans.get(p)?.chain === st.chain) board.crowd.rethink(p);
    }
  }
  if (c.phase === 'gather' && (c.age >= GATHER_MOST || (c.age > 1 && (c.people.length > 0 || !raidsOf(st.stage).board?.nav) && enoughThere(c)))) {
    c.phase = 'raise';
    c.age = 0;
  }
  if (c.phase === 'raise') {
    // Hand over hand: a little surge with each pull, the whole run eased.
    const u = Math.min(1, c.age / RAISE);
    const pulls = 9;
    const v = easeInOut(u) + Math.sin(u * pulls * Math.PI * 2) * 0.008 * (1 - u);
    const y = 0.25 + (bannerTop() - 0.25) * Math.max(0, Math.min(1, v));
    c.banner.setMatrix(compose(c.frame, translation(0, FOOT, 0), rotationZ(c.lean), translation(0, y, 0)));
    if (u >= 1) {
      c.phase = 'cheer';
      c.age = 0;
      // The Flag now stands whole (its banner is the one just run up): the stand-ins go.
      c.lift?.setVisible(true);
      c.lift?.release();
      c.lift = null;
      c.pole.release();
      c.banner.release();
      cheer(st, c);
    }
  }
  st.pool.begin();
  if (c.phase === 'cheer') {
    // Hats up into the air over everybody, turning, and down into their hands.
    const k = zoomScale(1, 1.8);
    for (const h of c.hats) {
      const t = (c.age - h.delay) / 1.5;
      if (t < 0 || t >= 1) continue;
      const head = h.y + 0.5;
      st.pool.draw('hat', cheerHatMesh, place(h.x, head + arc(t) * 1.6, h.z, h.spin + t * 9, k, k, k, M));
    }
    if (c.age >= CHEER + 1) {
      const board = raidsOf(st.stage).board;
      for (const p of c.people) {
        if (board?.plans.get(p)?.chain === st.chain) board.drop(p);
        board?.unclaim(p);
      }
      st.now = null;
      st.raised++;
    }
  }
  st.pool.end();
}

const states = new WeakMap<LifeStage, State>();

/** The flag's moment as the town plays it (tests). */
export function flagOn(stage: LifeStage): {
  phase: string | null;
  people: number;
  hats: number;
  raised: number;
  bannerY: number | null;
  /** (Home 06b2) Of those gathered, how many stand at their place by the pole now; and the last gathering's count of who could not come and why. */
  there: number;
  why: string;
  who: string;
  /** The flag being raised (Round A, mend 11: the view eases to it): its structure, column, level and the banner's top (world y). */
  at: {
    sid: StructureId;
    x: number;
    z: number;
    level: number;
    top: number;
    /** (Home 06b2) Under the cloth when it is at the top: the hem at the pole, and the hem at the banner's free end (world). */
    hem: readonly [number, number, number];
    fly: readonly [number, number, number];
  } | null;
} | null {
  const st = states.get(stage);
  if (!st) return null;
  const c = st.now;
  // (The banner flies to the frame's +X from the pole: src/parts/lights/flag.ts `banner`.)
  const hemY = c ? keyY(c.cell) * CELL_H + FOOT + bannerTop() : 0;
  const at = c
    ? {
        sid: c.sid,
        x: keyX(c.cell) + 0.5,
        z: keyZ(c.cell) + 0.5,
        level: keyY(c.cell),
        top: keyY(c.cell) * CELL_H + bannerTop(),
        hem: [keyX(c.cell) + 0.5, hemY, keyZ(c.cell) + 0.5] as const,
        fly: [keyX(c.cell) + 0.5 + c.frame[0]! * FLAG.fly, hemY, keyZ(c.cell) + 0.5 + c.frame[2]! * FLAG.fly] as const,
      }
    : null;
  const there = c ? thereNow(c) : 0;
  return { phase: c?.phase ?? null, people: c?.people.length ?? 0, there, why: st.why, who: st.who, hats: st.pool.live, raised: st.raised, bannerY: null, at };
}

export default defineSystem<State>({
  id: 'lights.flag',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, empire: null, shape: null, seen: null, now: null, queue: [], chain: { id: 'lights-flag', sync() {}, offer: () => null, keeps: () => true }, pool: new MeshPool(ctx.stage), raised: 0, why: '', who: '' };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    if (!st.seen) return;
    for (const s of next.shape.structures.values()) {
      if (s.kind !== 'flag' || st.seen.has(s.id)) continue;
      st.seen.add(s.id);
      if (!st.queue.includes(s.id)) st.queue.push(s.id);
    }
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) {
      end(st);
      st.empire = empire;
      st.queue = [];
      // Flags standing when the empire is first seen (a saved town) are already up.
      st.seen = empire && st.shape ? new Set([...st.shape.structures.values()].filter((s) => s.kind === 'flag').map((s) => s.id)) : empire ? new Set() : null;
    }
    if (!empire) return;
    // A flag erased mid-ceremony: let go of it.
    if (st.now && !st.shape?.structures.has(st.now.sid)) end(st);
    step(st, dt);
  },
  dispose(st) {
    end(st);
    st.pool.release();
    states.delete(st.stage);
  },
});

