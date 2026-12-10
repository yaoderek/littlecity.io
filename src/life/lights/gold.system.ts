// Gold rising (design 7.2), as it is seen. Owner: Town. Copied from the first Empire build's
// income.system.ts (branch empire/town).
//
// On each `earned` event a gold coin as big as a door rises from the building, turns over, and flies
// up into the gold count (its place on the screen from `setCoinTarget`, taps.ts). A gentle fountain,
// never a storm: at most one coin a second on screen (six in ten seconds on a phone); coins waiting
// their turn from one building are merged into one.
//
// Round A: a coin says what sold (work/coins.ts): it carries the small picture of the good that fed the
// seller (grey pencil where that link runs below its full share), a chain's coin is 1.3 times the plain
// one, and while the market is on a stall's, shop's or inn's is twice the size. On return from time away
// (`away`) each roof gives up its coins in turn over five seconds, the biggest earner first (mend 10).
//
// Other things fly to the counts the same way (`riseTo`): the pay of a gathering, a discovery's gold
// and blocks (block cards fly to the tray's Blocks count, `setBlocksTarget`). They are not queued.
//
// Caps: one coin a second (0.6 on a phone); a shower 30 coins (14 on a phone, 8 at the rough levels);
// at the rough levels the coin does not turn and has no glint.

import { type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import { defineSystem, type LifeStage } from '@/life/api';
import type { MeshData } from '@/gen/mesh';
import { compose, translation } from '@/core/mat4';
import { cardMesh, glintMesh, markerMesh, starMesh, type CardPicture } from '@/parts/lights/art';
import { pencilMesh } from '@/parts/lights/work';
import type { ShapePlan } from '@/resolve/plan';
import { fxOf } from '../fx/fx';
import { arc, easeIn, easeOut } from '../motion/ease';
import { place } from '../motion/pose';
import { phoneSized } from '../quality';
import { empireOf, type TownEmpire } from './empire';
import { blocksTargetNow, coinTargetNow } from './taps';
import { appView, capFor, facingCamera, MeshPool, rough, standAt, zoomScale } from './view';
import { coinLook, returnShower } from './work/coins';
import { reads } from './work/reads';

/** Coins allowed to set off: one a second on a desktop, six in ten seconds on a phone. */
export const COIN_RATE = { desktop: 1, phone: 0.6 } as const;
/** Seconds a coin rises, then flies to the count. */
export const RISE = 0.9, FLY = 1.1;
/** Seconds the return's shower takes, roof by roof (mend 10). */
export const SHOWER_OVER = 5;

interface Waiting {
  at: CellKey;
  x: number;
  y: number;
  z: number;
  gold: number;
}

interface Flying {
  x: number;
  y: number;
  z: number;
  age: number;
  seed: number;
  ox: number;
  oz: number;
  /** A coin, a gold star, or a picture card. */
  card: CardPicture | null;
  star: boolean;
  /** The count it flies into. */
  to: 'gold' | 'blocks';
  /** How high it rises before it flies. */
  up: number;
  big: number;
  /** A coin's good (work/coins.ts): its picture, in grey pencil or not. */
  pic: CardPicture | null;
  pencil: boolean;
}

interface State {
  stage: LifeStage;
  empire: TownEmpire | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  waiting: Waiting[];
  flying: Flying[];
  tokens: number;
  pool: MeshPool;
  seq: number;
  arrived: number;
  launched: number;
}

/**
 * An instance's params.w that marks a token flying to the interface (art-1 fix 3): the renderer draws it
 * self-lit and over the mist (src/render/shaders/surface.ts, composite.ts), so it keeps its colours and its
 * size all the way to the count, by day and at night.
 */
export const TOKEN = 2;

const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);

/** Where a building's coin rises from: in front of its door (the producer's cell), above head height. */
function fromCell(shape: ShapePlan | null, at: CellKey): { x: number; y: number; z: number } {
  const p = standAt(shape, at);
  return { x: p.x, y: p.y + 0.6, z: p.z };
}

/** A building has earned: its coin waits its turn (merged with any of its own still waiting). */
function earned(st: State, at: CellKey, gold: number): void {
  const w = st.waiting.find((q) => q.at === at);
  if (w) {
    w.gold += gold;
    return;
  }
  st.waiting.push({ at, ...fromCell(st.shape, at), gold });
  // Never a long queue: the oldest are merged away (their gold is already counted).
  if (st.waiting.length > 12) st.waiting.splice(0, st.waiting.length - 12);
}

function launch(st: State, w: Waiting): void {
  const e = st.empire ? reads(st.empire) : null;
  const look = e ? coinLook(w.at, e.producers(), e.links?.() ?? [], e.bigDays?.() ?? []) : { pic: null, pencil: false, big: 1 };
  st.flying.push({ x: w.x, y: w.y, z: w.z, age: 0, seed: ++st.seq, ox: 0, oz: 0, card: null, star: false, to: 'gold', up: 1.7, big: look.big, pic: look.pic, pencil: look.pencil });
  st.launched++;
  const k = zoomScale(1, 2);
  fxOf(st.stage).play({ actor: 'puff', variant: 'pop' }, 0.35, (t, out) => place(w.x, w.y, w.z, 0, (0.3 + t * 0.6) * k, (0.3 + t * 0.6) * k, (0.3 + t * 0.6) * k, out), { smooth: true });
}

/** The return (mend 10): each roof gives up its coins in turn over five seconds, the biggest earner first, capped. */
function shower(st: State, list: readonly { at: CellKey; gold: number }[]): void {
  for (const r of returnShower(list, SHOWER_OVER, capFor(12, 8, 5), capFor(30, 14, 8))) {
    const p = fromCell(st.shape, r.at);
    for (let j = 0; j < r.n; j++) {
      const a = (hash(r.at, j, 'shower') % 628) / 100;
      const spread = r.n > 1 ? 0.35 : 0;
      st.flying.push({ ...p, age: -(r.start + j * 0.14), seed: ++st.seq, ox: Math.cos(a) * spread, oz: Math.sin(a) * spread, card: null, star: false, to: 'gold', up: 1.7, big: r.big, pic: null, pencil: false });
      st.launched++;
    }
  }
}

/** A place on the screen, or null where there is none (a hidden element reports the corner, 0, 0). */
function shown(at: readonly [number, number] | null): readonly [number, number] | null {
  return at && (at[0] > 2 || at[1] > 2) ? at : null;
}

/** The world point under a place on the screen, as far along the eye's ray as the thing is, a little nearer. */
function target(on: readonly [number, number] | null, fallback: (w: number) => [number, number], x: number, y: number, z: number): [number, number, number] {
  const view = appView();
  if (!view?.screenToRay || !view.canvas || view.canvas.clientWidth === 0) return [x, y + 7, z];
  const t = on ?? fallback(view.canvas.clientWidth);
  const ray = view.screenToRay(t[0], t[1]);
  const o = ray.origin, d = ray.dir;
  const dist = Math.hypot(x - o[0]!, y - o[1]!, z - o[2]!) * 0.7;
  return [o[0]! + d[0]! * dist, o[1]! + d[1]! * dist, o[2]! + d[2]! * dist];
}

function draw(st: State, dt: number): void {
  st.pool.begin();
  const k0 = zoomScale(1.8, 4.6) * (phoneSized() ? 1.3 : 1);
  // Before the gold count exists (chapter 1: the interface's count is hidden, and a hidden thing's place is
  // the screen's corner), gold flies to where the Blocks count is, never to a corner (art-1 fix 3).
  const blocksTo = shown(blocksTargetNow());
  const coinTo = shown(coinTargetNow()) ?? blocksTo;
  let kept = 0;
  for (const f of st.flying) {
    f.age += dt;
    if (f.age >= RISE + FLY) {
      st.arrived++;
      continue;
    }
    st.flying[kept++] = f;
    if (f.age < 0) continue;
    let x: number, y: number, z: number;
    if (f.age < RISE) {
      // Up out of the building, turning over as it goes.
      const u = easeOut(f.age / RISE);
      x = f.x + f.ox * u;
      y = f.y + u * f.up + arc(u) * 0.2;
      z = f.z + f.oz * u;
    } else {
      const u = easeIn((f.age - RISE) / FLY);
      const sx = f.x + f.ox, sy = f.y + f.up, sz = f.z + f.oz;
      const [tx, ty, tz] = f.to === 'blocks' ? target(blocksTo, (w) => [w / 2, 860], sx, sy, sz) : target(coinTo, (w) => [w - 140, 36], sx, sy, sz);
      x = sx + (tx - sx) * u;
      y = sy + (ty - sy) * u;
      z = sz + (tz - sz) * u;
    }
    const k = k0 * f.big;
    if (f.star) {
      st.pool.draw('star', starMesh, facingCamera(x, y, z, k, M)).setParams(1, 0, 0, TOKEN);
      continue;
    }
    if (f.card) {
      const pic = f.card;
      st.pool.draw(`card:${pic}`, (): MeshData => cardMesh(pic), facingCamera(x, y - 0.25 * k, z, k * 1.2, M)).setParams(1, 0, 0, TOKEN);
      continue;
    }
    const turn = rough() ? 1 : Math.cos(f.age * 6 + f.seed);
    const m = facingCamera(x, y, z, k, M) as number[];
    const w = Math.max(0.12, Math.abs(turn));
    m[0]! *= w;
    m[1]! *= w;
    m[2]! *= w;
    st.pool.draw('coin', markerMesh, m).setParams(1, 0, 0, TOKEN);
    if (f.pic) {
      // The good it sold: a small card held up at the coin's shoulder (it does not turn with the coin).
      const pic = f.pic;
      const holder = compose(facingCamera(x, y, z, k, M2), translation(0.15, 0.02, 0.02), [0.72, 0, 0, 0, 0, 0.72, 0, 0, 0, 0, 0.72, 0, 0, 0, 0, 1]);
      st.pool.draw(`sold:${pic}:${f.pencil}`, (): MeshData => (f.pencil ? pencilMesh(`card:${pic}`, cardMesh(pic)) : cardMesh(pic)), holder).setParams(1, 0, 0, TOKEN);
    }
    if (!rough() && turn > 0.92) st.pool.draw('glint', glintMesh, facingCamera(x + 0.12 * k, y + 0.12 * k, z, k * 0.9, M2)).setParams(1, 0, 0, TOKEN);
  }
  st.flying.length = kept;
  st.pool.end();
}

function attach(st: State, e: TownEmpire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  st.waiting = [];
  if (!e) return;
  st.offs.push(
    e.on('earned', (p) => earned(st, p.at, p.gold)),
    e.on('away', (p) => shower(st, p.by)),
  );
}

const states = new WeakMap<LifeStage, State>();

/** The coins as the town draws them (tests, the pictures). */
export function goldOn(stage: LifeStage): { waiting: number; flying: number; launched: number; arrived: number } | null {
  const st = states.get(stage);
  return st ? { waiting: st.waiting.length, flying: st.flying.length, launched: st.launched, arrived: st.arrived } : null;
}

/**
 * Things rise from a world point and fly to a count now, outside the fountain's queue: `n` coins (or gold
 * stars) to the gold count, or (card) `n` cards to the Blocks count. `big` draws them bigger (a
 * discovery's prize); `delay` seconds before they go; `up` how far they rise first.
 */
export function riseTo(stage: LifeStage, x: number, y: number, z: number, n: number, opts: { card?: CardPicture; star?: boolean; big?: number; delay?: number; up?: number; spread?: number } = {}): void {
  const st = states.get(stage);
  if (!st) return;
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.6;
    const r = n > 1 ? (opts.spread ?? 0.35) * (opts.big ?? 1) : 0;
    st.flying.push({ x, y, z, age: -(opts.delay ?? 0) - i * 0.12, seed: ++st.seq, ox: Math.cos(a) * r, oz: Math.sin(a) * r, card: opts.card ?? null, star: !!opts.star, to: opts.card ? 'blocks' : 'gold', up: opts.up ?? 1.7, big: opts.big ?? 1, pic: null, pencil: false });
    st.launched++;
  }
}

/** A coin up from a building's cell now (a gathering's pay where its journey ends). */
export function coinUpAt(stage: LifeStage, at: CellKey, n = 1): void {
  const st = states.get(stage);
  if (!st) return;
  const p = fromCell(st.shape, at);
  riseTo(stage, p.x, p.y, p.z, n);
}

export default defineSystem<State>({
  id: 'lights.gold',
  order: 40,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, offs: [], shape: null, waiting: [], flying: [], tokens: 1, pool: new MeshPool(ctx.stage), seq: 0, arrived: 0, launched: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    if (!empire) {
      if (st.pool.live > 0) {
        st.pool.begin();
        st.pool.end();
      }
      return;
    }
    // The fountain: one coin a second at most (six in ten on a phone), the building that waited longest first.
    const rate = phoneSized() ? COIN_RATE.phone : COIN_RATE.desktop;
    st.tokens = Math.min(1, st.tokens + dt * rate);
    if (st.tokens >= 1 && st.waiting.length > 0) {
      st.tokens -= 1;
      launch(st, st.waiting.shift()!);
    }
    draw(st, dt);
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
