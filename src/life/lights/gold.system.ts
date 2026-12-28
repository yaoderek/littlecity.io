// Gold coming in, as it is seen. Owner: Town.
//
// Steady income shows no coin (Derek, 2026-12-09): the count ticks. Every sum that comes in at once pours out where it was
// earned (Home 40; Derek, 2026-12-25: "it should drop like many coins, like proportional to the amount"): as many coins as
// it is worth fall and lie in stacks (./coins/pour.ts), then go to the count one after another, faster and faster. The
// count climbs as each lands (`goldComing`, src/ui/lights/count.ts), each a clink higher than the last, a chord as the last
// does. The gold is hers in the rules from the start. Where there is no ground (at sea) they leap up and stream off.
//
// One maker for all of it. The rules' `earned` says how much and where; a drawing may only say
//   coinsFrom    the pay counted at this cell pours from here (where she clicked), be it just counted or still to come
//   keepCoins    the pay counted at this cell pours nothing by itself: its coins come later, by `pourGold`
//   expectGold   gold counted already with no `earned` (a discovery's): the count waits for its coins, by `pourGold`
//   pourGold     so much of what was kept or expected pours from here now
//
// `why: 'rate'` is steady income, 'auto' what a barn gathers by itself (Home 10b): both quiet. The town's first sale
// (Home 06a) pours, once: the count comes to the bar with it. The return from time away: each roof pours in turn over five
// seconds, the biggest earner first (mend 10).
//
// Other things fly to the counts from here (`riseTo`): a discovery's stars to the logbook, block cards to the tray.
//
// Caps: 150 coins in sight at once (70 on a phone, 50 at the rough levels): past that a sum pours fewer, each worth more.
// With reduced motion the heap lies there a moment and the count has it, nothing flying (at sea there is no heap: the count alone).
//
// (Home 43) At the helm they fly to the count there (./frame/helm-column.ts). Blocks that come in at sea (`blocks`, why salvage or
// lighthouse) fly as cards by themselves, from where they were; a drawing that flies its own with `riseTo` at once has them. What is
// earned while a film is on waits for its end: the count is away till then.

import { CELL_H, key, SEA_Y, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { defineSystem, type LifeStage } from '@/life/api';
import type { MeshData } from '@/gen/mesh';
import { cardMesh, glintMesh, starMesh, type CardPicture } from '@/parts/lights/art';
import { barMesh, coinMesh, PIECE, type CoinKind } from '@/parts/lights/coins';
import type { ShapePlan } from '@/resolve/plan';
import { arc, easeIn, easeOut } from '../motion/ease';
import { phoneSized } from '../quality';
import { empireOf, type TownEmpire } from './empire';
import { logbookTargetNow, blocksTargetNow, coinTargetNow } from './taps';
import { appView, capFor, facingCamera, mapK, MeshPool, rough, standAt, zoomScale } from './view';
import { coinsFor, COINS, grand, heapOf, lasts, noteOf, timesOf, type Lying } from './coins/pour';
import { groundY, isLand } from './paths';
import { soonAt, soundAt } from './sound/hooks';
import { returnShower } from './work/coins';
import { onPage } from '../page';
import { eyeRay } from './sea/eye';
import { seaOf } from './sea/show';
import type { EyePose } from '@/render/api';

/** Seconds a star or a card rises, then flies to its count. */
export const RISE = 0.9, FLY = 1.1;
/** Seconds the return's shower takes, roof by roof (mend 10). */
export const SHOWER_OVER = 5;
/** A card's size against the first build's (Derek: they were about 1.4 times too big). */
export const COIN_SIZE = 1 / 1.4;

/** Whether an `earned` is steady income (no coin): the rules' `why: 'rate'`, or, before they give `why`, any pay at a producer's coin place. */
export function steady(p: { at: CellKey; why?: string }, producers: () => readonly { at: CellKey }[]): boolean {
  if (p.why !== undefined) return p.why === 'rate';
  return producers().some((q) => q.at === p.at);
}

interface Pay {
  at: CellKey | null;
  x: number;
  y: number;
  z: number;
  gold: number;
  /** Seconds till it pours. */
  wait: number;
}

/** A sum on its way: its heap, and how far it is. */
interface Pour {
  /** Where it was earned. */
  x: number;
  y: number;
  z: number;
  /** The heap's middle. */
  hx: number;
  hz: number;
  /** Its size: the view's then, and the sum's. */
  k: number;
  t: number;
  ends: number;
  /** How it goes: onto the ground, up from the water, or still (reduced motion; `unseen`: far out on the map). */
  how: 'ground' | 'air' | 'still' | 'unseen';
  fall: number;
  fly: number;
  coins: (Lying & { ground: number; home: boolean })[];
  gold: number;
  /** Coins home. */
  landed: number;
  clattered: number;
}

interface Flying {
  x: number;
  y: number;
  z: number;
  age: number;
  ox: number;
  oz: number;
  /** A picture card; none: a gold star. */
  card: CardPicture | null;
  /** The count it flies into (a discovery's stars: the logbook's button). */
  to: 'blocks' | 'logbook';
  /** How high it rises before it flies. */
  up: number;
  big: number;
}

interface State {
  stage: LifeStage;
  empire: TownEmpire | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  waiting: Pay[];
  /** Blocks that came in and fly from there the next frame. */
  crates: { x: number; y: number; z: number; n: number }[];
  /** When it was last drawn (ms): a view that stands still holds nothing back. */
  drawn: number;
  pours: Pour[];
  flying: Flying[];
  pool: MeshPool;
  seed: number;
  arrived: number;
  launched: number;
  /** (Home 06a) The first sale's coins have poured (or the town had gold before this sitting): never again. */
  firstSold: boolean;
  /** Where the next pay at a cell pours from (null: it is kept, for `pourGold`). */
  places: { at: CellKey; from: { x: number; y: number; z: number } | null }[];
  /** Gold the rules have counted whose coins are not here yet. */
  expected: number;
  /** Seconds since anything was expected: what never comes is not waited for for ever. */
  since: number;
  /** Clinks since the stream began, and when the last one rang. */
  clinks: number;
  rang: number;
  time: number;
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
  // (A pay at sea, or told of by its column alone: from the water, or the ground there.)
  const low = shape ? (isLand(shape, p.x, p.z) ? groundY(shape, p.x, p.z) : SEA_Y) : 0;
  return { x: p.x, y: Math.max(p.y, low) + 0.6, z: p.z };
}

/** Gold expected and never poured is on the count after this long, s. */
const EXPECTED_FOR = 30;
/** The count waits for coins no longer than this once nothing draws them, ms. */
const HOLDS = 1500;
/** Cards a load of Blocks flies as, at most. */
const CARDS = 14;

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where a stack stands at a place: the floor or the ground there, or null (water, a building, a cliff above). */
function restAt(shape: ShapePlan | null, x: number, z: number, from: number): number | null {
  if (!shape) return null;
  const cx = Math.floor(x), cz = Math.floor(z), land = isLand(shape, x, z), ground = groundY(shape, x, z);
  // A floor as high as where it was earned (a pier's boards, a terrace), else the ground.
  const level = Math.round((from - 0.3) / CELL_H);
  for (const y of [level, level - 1]) if (y > 0 && shape.floorAt.has(key(cx, y, cz)) && !shape.kinds.has(key(cx, y, cz))) return y * CELL_H + 0.02;
  if (!land || ground > from + CELL_H * 0.6 || shape.kinds.has(key(cx, Math.round(ground / CELL_H), cz))) return null;
  return ground + 0.02;
}

/** A sum's coins set off from where it was earned. */
function pour(st: State, p: Pay): void {
  const live = st.pours.reduce((n, q) => n + q.coins.length - q.landed, 0), most = capFor(COINS.most, 70, 50);
  const n = coinsFor(p.gold, Math.max(COINS.few, most - live)), t = timesOf(p.gold), unseen = mapK() > 0.5;
  // A fortune's coins are bigger; from far off every coin is.
  const near = zoomScale(1, 2.6) * (phoneSized() ? 1.25 : 1), k = near * seenAt(p.x, p.y, p.z, near * PIECE.coin.wide) * (1 + 0.4 * Math.max(0, Math.log10(Math.max(1, p.gold)) - 3) / 2);
  const seed = ++st.seed, rnd = ((): (() => number) => { let i = 0; return () => rand(seed, i++); })();
  // Before what stands there: far enough out that the heap is in the open.
  let hx = p.x, hz = p.z;
  const ground = (x: number, z: number): number | null => restAt(st.shape, x, z, p.y);
  if (n > 12 && !unseen) {
    let best = -1;
    for (const [dx, dz] of AROUND) {
      const x = p.x + dx, z = p.z + dz;
      let free = 0;
      for (const [ax, az] of AROUND) free += ground(x + ax * 0.8, z + az * 0.8) !== null ? 1 : 0;
      free -= Math.hypot(dx, dz) * 1.2;
      if (free <= best) continue;
      best = free;
      hx = x;
      hz = z;
    }
  }
  const heap = unseen ? null : heapOf(p.gold, n, rnd, (x, z) => ground(hx + x * k, hz + z * k) !== null);
  const lying: Lying[] = heap ?? heapOf(p.gold, n, rnd)!;
  st.pours.push({
    x: p.x, y: p.y, z: p.z, hx, hz, k, t: 0, ends: lasts(t), how: unseen || (!heap && reduced()) ? 'unseen' : reduced() ? 'still' : heap ? 'ground' : 'air', fall: t.fall, fly: t.fly, gold: p.gold, landed: 0, clattered: 0,
    coins: lying.map((c) => ({ ...c, ground: heap ? (ground(hx + c.x * k, hz + c.z * k) ?? p.y) : p.y, home: false })),
  });
  st.launched += n;
}
const AROUND: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]];

/** A place on the screen, or null where there is none (a hidden element reports the corner, 0, 0). */
function shown(at: readonly [number, number] | null): readonly [number, number] | null {
  return at && (at[0] > 2 || at[1] > 2) ? at : null;
}

/** The ray through a place on the page, as what is drawn now is seen: the helm, a flight and a film have an eye of their own (`screenToRay` keeps to the town's camera). */
function rayAt(x: number, y: number): { origin: readonly number[]; dir: readonly number[] } | null {
  const view = appView();
  if (!view?.screenToRay || !view.canvas || view.canvas.clientWidth === 0) return null;
  const eye = view.getEyeCamera?.() as EyePose | null | undefined;
  return eye ? eyeRay(eye, x, y, view.canvas.clientWidth, view.canvas.clientHeight) : view.screenToRay(x, y);
}

/** How big what is `size` across must be drawn at a place to be at least SEEN of the picture's height (1 with the town's camera, which has its own way). */
const SEEN = 0.026;
function seenAt(x: number, y: number, z: number, size: number): number {
  const eye = appView()?.getEyeCamera?.() as EyePose | null | undefined;
  if (!eye) return 1;
  const d = Math.hypot(x - eye.eye[0], y - eye.eye[1], z - eye.eye[2]);
  return Math.max(1, Math.min(4, (SEEN * 2 * d * Math.tan((eye.fov * Math.PI) / 360)) / size));
}

/** The world point under a place on the screen, as far along the eye's ray as the thing is, a little nearer. */
function target(on: readonly [number, number] | null, fallback: (w: number) => [number, number], x: number, y: number, z: number): [number, number, number] {
  const t = on ?? fallback(appView()?.canvas?.clientWidth ?? 0), ray = rayAt(t[0], t[1]);
  if (!ray) return [x, y + 7, z];
  const o = ray.origin, d = ray.dir;
  const dist = Math.hypot(x - o[0]!, y - o[1]!, z - o[2]!) * 0.7;
  return [o[0]! + d[0]! * dist, o[1]! + d[1]! * dist, o[2]! + d[2]! * dist];
}

/** A coin's axis up (nx, ny, nz), turned `yaw` about it: its matrix. */
function lie(x: number, y: number, z: number, nx: number, ny: number, nz: number, yaw: number, s: number, out: number[]): number[] {
  // Any two sides square to the axis, turned.
  const l = Math.hypot(nx, ny), flat = l < 1e-4, ux = flat ? 1 : ny / l, uy = flat ? 0 : -nx / l, uz = 0;
  const vx = uy * nz - uz * ny, vy = uz * nx - ux * nz, vz = ux * ny - uy * nx, c = Math.cos(yaw) * s, d = Math.sin(yaw) * s;
  out[0] = ux * c + vx * d; out[1] = uy * c + vy * d; out[2] = uz * c + vz * d; out[3] = 0;
  out[4] = nx * s; out[5] = ny * s; out[6] = nz * s; out[7] = 0;
  out[8] = -ux * d + vx * c; out[9] = -uy * d + vy * c; out[10] = -uz * d + vz * c; out[11] = 0;
  // (x cross y is z: kept right-handed.)
  if ((out[1]! * out[6]! - out[2]! * out[5]!) * out[8]! + (out[2]! * out[4]! - out[0]! * out[6]!) * out[9]! + (out[0]! * out[5]! - out[1]! * out[4]!) * out[10]! < 0) for (let i = 8; i < 11; i++) out[i]! *= -1;
  out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
  return out;
}

const MESH: Record<CoinKind, () => MeshData> = { coin: () => coinMesh(false), big: () => coinMesh(true), bar: barMesh };

/** The eye's ray through the gold count, asked once a frame. */
function rayTo(on: readonly [number, number] | null, fallback: (w: number) => [number, number]): { o: readonly number[]; d: readonly number[] } | null {
  const t = on ?? fallback(appView()?.canvas?.clientWidth ?? 0), ray = rayAt(t[0], t[1]);
  return ray && { o: ray.origin, d: ray.dir };
}

function drawCoins(st: State, dt: number): void {
  if (st.pours.length === 0) return;
  let ray: ReturnType<typeof rayTo> | undefined;
  let home = 0;
  for (const p of st.pours) {
    p.t += dt;
    const quiet = p.how === 'still' || p.how === 'unseen';
    // How loud it falls: a handful's one drop, a fortune's long clatter.
    const drops = quiet ? 1 : Math.min(9, 1 + Math.floor(p.coins.length / 14));
    while (p.clattered < drops && p.t >= p.fall * 0.7 + (p.clattered / drops) * p.coins[p.coins.length - 1]!.falls) {
      if (!quiet) soundAt(st.stage, 'coin', { x: p.x, y: p.y, z: p.z }, { gain: 0.35 + 0.3 * grand(p.gold), rate: 0.8 + 0.05 * (p.clattered % 5) });
      p.clattered++;
    }
    if (quiet) {
      // Nothing flies: the heap lies there, then the count has it.
      if (p.t >= Math.min(1.2, p.ends)) {
        for (const c of p.coins) c.home = true;
        home += p.coins.length;
        p.landed = p.coins.length;
        continue;
      }
      if (p.how === 'unseen') continue;
    }
    for (let i = 0; i < p.coins.length; i++) {
      const c = p.coins[i]!;
      if (c.home) continue;
      const k = p.k, half = (PIECE[c.kind].thick * k) / 2, rx = p.hx + c.x * k, rz = p.hz + c.z * k;
      let ry = c.ground + c.y * k + half;
      if (p.how === 'air') ry = p.y + (0.9 + (i % 7) * 0.12) * k;
      const lx = Math.sin(c.tilt) * Math.cos(c.yaw), lz = Math.sin(c.tilt) * Math.sin(c.yaw), ly = Math.cos(c.tilt);
      const a = quiet ? 9 : p.t - c.falls;
      if (a < 0) continue;
      if (quiet || p.t < c.goes) {
        let x = rx, y = ry, z = rz, turn = 0;
        if (a < p.fall) {
          // Thrown up out of where it was earned, over and down onto its stack, turning over.
          const u = a / p.fall, high = (0.7 + (i % 5) * 0.14) * k;
          x = p.x + (rx - p.x) * u;
          z = p.z + (rz - p.z) * u;
          y = p.how === 'air' ? p.y + (ry - p.y) * easeOut(u) : p.y + (ry - p.y) * u * u + 4 * high * u * (1 - u);
          turn = (1 - u) * (5 + (i % 4) * 1.6);
        } else if (p.how === 'ground') {
          // Its weight: a hop, and a smaller one.
          const b = (a - p.fall) / 0.2;
          if (b < 1) {
            y += 0.13 * k * 4 * b * (1 - b);
            turn = 0.5 * Math.sin(b * Math.PI);
          } else if (b < 1.55) y += 0.035 * k * 4 * ((b - 1) / 0.55) * (1 - (b - 1) / 0.55);
        } else if (p.how === 'air') y -= 0.25 * k * (a - p.fall) ** 2;
        const s = Math.sin(turn), q = Math.cos(turn), h = c.yaw;
        st.pool.draw(c.kind, MESH[c.kind], lie(x, y, z, lx * q + Math.cos(h) * s, ly * q, lz * q + Math.sin(h) * s, c.yaw, k, M)).setParams(1, 0, 0, 0);
        continue;
      }
      // Up off its stack and away to the count.
      const u = (p.t - c.goes) / p.fly;
      if (u >= 1) {
        c.home = true;
        p.landed++;
        home++;
        clink(st, p);
        continue;
      }
      if (ray === undefined) ray = rayTo(shown(coinTargetNow()) ?? shown(blocksTargetNow()), (w) => [w - 140, 36]);
      let tx = rx, ty = ry + 7, tz = rz;
      if (ray) {
        const far = Math.hypot(rx - ray.o[0]!, ry - ray.o[1]!, rz - ray.o[2]!) * 0.7;
        tx = ray.o[0]! + ray.d[0]! * far;
        ty = ray.o[1]! + ray.d[1]! * far;
        tz = ray.o[2]! + ray.d[2]! * far;
      }
      const e = u * u * (0.35 + 0.65 * u), x = rx + (tx - rx) * e, y = ry + (ty - ry) * e + arc(Math.min(1, u * 1.25)) * 0.5 * k, z = rz + (tz - rz) * e;
      const f = facingCamera(x, y, z, 1, M2) as number[], w = u * 9 + i, s = Math.sin(w) * (1 - u * 0.4), q = Math.sqrt(1 - s * s), g = Math.min(1, u * 5);
      const nx = lx + (f[8]! * q + f[0]! * s - lx) * g, ny = ly + (f[9]! * q + f[1]! * s - ly) * g, nz = lz + (f[10]! * q + f[2]! * s - lz) * g;
      const l = Math.hypot(nx, ny, nz) || 1;
      st.pool.draw(c.kind, MESH[c.kind], lie(x, y, z, nx / l, ny / l, nz / l, c.yaw, k * (1.15 - 0.5 * u), M)).setParams(1, 0, 0, g > 0.4 ? TOKEN : 0);
    }
    // A heap glitters while it lies.
    if (!rough() && p.how === 'ground' && p.coins.length > 8) {
      for (let j = 0; j < Math.min(6, p.coins.length / 12); j++) {
        const beat = st.time * 1.6 + j * 0.37, c = p.coins[(Math.floor(beat) * 31 + j * 47) % p.coins.length]!, u = beat % 1;
        if (c.home || p.t > c.goes || p.t < c.falls + p.fall + 0.2) continue;
        st.pool.draw('glint', glintMesh, facingCamera(p.hx + c.x * p.k, c.ground + (c.y + 0.12) * p.k, p.hz + c.z * p.k, p.k * 2.2 * Math.sin(u * Math.PI), M2)).setParams(1, 0, 0, TOKEN);
      }
    }
  }
  if (home > 0) {
    st.arrived += home;
    st.pours = st.pours.filter((p) => p.landed < p.coins.length);
    const last = st.pours.length === 0;
    if (last) chord(st);
    for (const fn of coinListeners.get(st.stage) ?? []) fn(home, last);
  }
}

/** A coin home: a clink, each a step higher; no more of them than an ear can tell apart. */
function clink(st: State, p: Pour): void {
  st.clinks = Math.max(st.clinks, noteOf(p.landed - 1, p.coins.length));
  if (st.time - st.rang < 0.05) return;
  st.rang = st.time;
  soundAt(st.stage, 'clink', null, { gain: 0.5, rate: 2 ** (st.clinks / 12), exact: true });
}

/** The last one home: the chord the clinks were climbing to. */
function chord(st: State): void {
  const top = Math.min(12, Math.max(0, Math.ceil(st.clinks / 12) * 12));
  [0, 4, 7, 12].forEach((n, i) => soundAt(st.stage, 'clink', null, { gain: 0.55, rate: 2 ** ((top - 12 + n) / 12), wait: 0.05 + i * 0.022, exact: true }));
  st.clinks = -7;
}

function drawFlying(st: State, dt: number): void {
  if (st.flying.length === 0) return;
  const k0 = zoomScale(1.8, 4.6) * (phoneSized() ? 1.3 : 1);
  // (Asked for only while something is on its way: where they are on the page is the page's to work out.)
  const going = st.flying.some((f) => f.age + dt >= RISE);
  const blocksTo = going ? shown(blocksTargetNow()) : null;
  const logbookTo = going ? (shown(logbookTargetNow()) ?? shown(coinTargetNow()) ?? blocksTo) : null;
  let kept = 0;
  let cards = 0;
  let stars = 0;
  for (const f of st.flying) {
    f.age += dt;
    if (f.age >= RISE + FLY) {
      st.arrived++;
      if (f.to === 'blocks') cards++;
      else stars++;
      continue;
    }
    st.flying[kept++] = f;
    if (f.age < 0) continue;
    let x: number, y: number, z: number;
    if (f.age < RISE) {
      const u = easeOut(f.age / RISE);
      x = f.x + f.ox * u;
      y = f.y + u * f.up + arc(u) * 0.2;
      z = f.z + f.oz * u;
    } else {
      const u = easeIn((f.age - RISE) / FLY);
      const sx = f.x + f.ox, sy = f.y + f.up, sz = f.z + f.oz;
      const [tx, ty, tz] = f.to === 'blocks' ? target(blocksTo, (w) => [w / 2, 860], sx, sy, sz) : target(logbookTo, () => [33, 87], sx, sy, sz);
      x = sx + (tx - sx) * u;
      y = sy + (ty - sy) * u;
      z = sz + (tz - sz) * u;
    }
    const k = k0 * f.big * seenAt(f.x, f.y, f.z, zoomScale(1, 2.6) * PIECE.coin.wide), pic = f.card;
    if (pic) st.pool.draw(`card:${pic}`, (): MeshData => cardMesh(pic), facingCamera(x, y - 0.25 * k, z, k * 1.2 * COIN_SIZE, M)).setParams(1, 0, 0, TOKEN);
    else st.pool.draw('star', starMesh, facingCamera(x, y, z, k, M)).setParams(1, 0, 0, TOKEN);
  }
  st.flying.length = kept;
  // (The Blocks count rises as each card lands: the interface hears it here.)
  if (cards > 0) {
    const now = blockCardsNow(st.stage);
    for (const fn of listeners.get(st.stage) ?? []) fn({ landed: cards, ...now });
  }
  if (stars > 0) for (const fn of starListeners.get(st.stage) ?? []) fn(stars);
}

const coinListeners = new WeakMap<LifeStage, Set<(n: number, last: boolean) => void>>();
/** Hears coins land at the gold count (how many this frame; `last`: none is on its way any more). */
export function onCoinsLanded(stage: LifeStage, fn: (n: number, last: boolean) => void): () => void {
  let s = coinListeners.get(stage);
  if (!s) coinListeners.set(stage, (s = new Set()));
  s.add(fn);
  return () => s.delete(fn);
}

/** Coins or Blocks are on their way to the count, or about to be. */
export function comingNow(stage: LifeStage): boolean {
  const st = states.get(stage);
  return !!st && (st.waiting.length > 0 || st.pours.length > 0 || st.crates.length > 0 || st.flying.some((f) => f.to === 'blocks'));
}

/** Gold of hers whose coins have not landed: the count shows it as they do. */
export function goldComing(stage: LifeStage): number {
  const st = states.get(stage);
  if (!st) return 0;
  if (performance.now() - st.drawn > HOLDS) return 0;
  let n = st.expected;
  for (const p of st.waiting) n += p.gold;
  for (const p of st.pours) for (const c of p.coins) if (!c.home) n += c.gold;
  return n;
}

const starListeners = new WeakMap<LifeStage, Set<(n: number) => void>>();
/** Hears a discovery's stars land at the logbook's button (how many this frame): it bumps. */
export function onStarsLanded(stage: LifeStage, fn: (n: number) => void): () => void {
  let s = starListeners.get(stage);
  if (!s) starListeners.set(stage, (s = new Set()));
  s.add(fn);
  return () => s.delete(fn);
}

// ── the Blocks count's cards (Derek, 2026-12-09: the count must rise as the cards land) ──

const expected = new WeakMap<LifeStage, Map<string, number>>();
const listeners = new WeakMap<LifeStage, Set<(p: { landed: number; flying: number; expected: number }) => void>>();

/**
 * A system that will fly block cards later for blocks the rules have already counted says how many are still
 * to come (the trader's crates not yet carried ashore: two cards a crate); 0 when none. By its own name.
 */
export function expectBlockCards(stage: LifeStage, from: string, cards: number): void {
  let m = expected.get(stage);
  if (!m) expected.set(stage, (m = new Map()));
  if (cards > 0) m.set(from, cards);
  else m.delete(from);
}

/** Block cards flying to the count now, and those still to come. */
export function blockCardsNow(stage: LifeStage): { flying: number; expected: number } {
  const st = states.get(stage);
  let n = 0;
  for (const v of expected.get(stage)?.values() ?? []) n += v;
  return { flying: st ? st.flying.filter((f) => f.to === 'blocks').length : 0, expected: n };
}

/** Hears block cards land at the Blocks count (how many this frame, and what is still flying or to come). */
export function onBlockCards(stage: LifeStage, fn: (p: { landed: number; flying: number; expected: number }) => void): () => void {
  let s = listeners.get(stage);
  if (!s) listeners.set(stage, (s = new Set()));
  s.add(fn);
  return () => s.delete(fn);
}

/** The rules have paid at a cell. */
function earned(st: State, at: CellKey, gold: number, wait = 0): void {
  const i = st.places.findIndex((q) => q.at === at), known = i >= 0 ? st.places.splice(i, 1)[0]! : null;
  if (known && !known.from) return hold(st, gold);
  const w = st.waiting.find((q) => q.at === at);
  if (w) return void (w.gold += gold);
  st.waiting.push({ at, ...(known?.from ?? fromCell(st.shape, at)), gold, wait });
  soonAt(st.stage, 'coins');
}
function hold(st: State, gold: number): void {
  st.expected += gold;
  st.since = 0;
}

function attach(st: State, e: TownEmpire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  st.waiting = [];
  st.crates = [];
  st.pours = [];
  st.places = [];
  st.expected = 0;
  st.clinks = -7;
  st.firstSold = false;
  if (!e) return;
  st.offs.push(
    e.on('earned', (p) => {
      // (Home 10b) What the town gathers by itself (a barn, the taught gatherer) comes in quietly.
      if (p.why === 'auto') return;
      if (!steady(p as { at: CellKey; why?: string }, () => e.producers())) return earned(st, p.at, p.gold);
      // (Home 06a) The first sale: the town had no gold before this pay, and has never bought with any.
      if (st.firstSold) return;
      st.firstSold = true;
      if (firstSale(e as TownEmpire & { knows?(idea: 'buying'): boolean }, p.gold)) earned(st, p.at, p.gold);
    }),
    e.on('blocks', (p) => {
      if (p.why !== 'salvage' && p.why !== 'lighthouse') return;
      const b = seaOf(st.stage)?.voyage?.boat, at = p.at !== null ? fromCell(st.shape, p.at) : b ? { x: b.x, y: SEA_Y + 0.6, z: b.z } : null;
      if (at) st.crates.push({ ...at, n: p.n });
    }),
    e.on('away', (p) => {
      for (const r of returnShower(p.by, SHOWER_OVER, capFor(12, 8, 5), 12)) {
        const gold = p.by.reduce((n, q) => n + (q.at === r.at ? q.gold : 0), 0);
        st.waiting.push({ at: null, ...fromCell(st.shape, r.at), gold, wait: r.start });
      }
    }),
  );
}

/**
 * (Home 06a) Whether a steady pay of `gold` just counted is the town's first sale: it had no gold before it,
 * has bought no Blocks with gold and is not past the chapters a town may still be without a sale in.
 *
 * (Fighting 26) Chapter 3 counts: a Stall that earns ends chapter 2 (049026db), so by its first sale it is chapter 3
 * already; asking for chapter 2, no town ever saw its first sale. From chapter 4 a save has sold (home/ideas.ts).
 */
export function firstSale(e: { gold: number; chapter?: number; knows?(idea: 'buying'): boolean }, gold: number): boolean {
  // (An Empire that keeps no ideas, an older one or a test's, has no first sale to mark.)
  return e.knows !== undefined && e.gold <= gold + 1e-9 && (e.chapter ?? 2) <= 3 && !e.knows('buying');
}

const states = new WeakMap<LifeStage, State>();

/** The coins as the town draws them (tests, the pictures). */
export function goldOn(stage: LifeStage): { waiting: number; flying: number; launched: number; arrived: number } | null {
  const st = states.get(stage);
  return st ? { waiting: st.waiting.length, flying: st.flying.length + st.pours.reduce((n, p) => n + p.coins.length - p.landed, 0), launched: st.launched, arrived: st.arrived } : null;
}

/**
 * Block cards (`card`) fly to the Blocks count from a world point, or gold stars (`star`) to the logbook: `n` of them.
 * `big` draws them bigger; `delay` seconds before they go; `up` how far they rise first.
 */
export function riseTo(stage: LifeStage, x: number, y: number, z: number, n: number, opts: ({ card: CardPicture } | { star: true }) & { big?: number; delay?: number; up?: number; spread?: number }): void {
  const st = states.get(stage);
  if (!st) return;
  const card = 'card' in opts ? opts.card : null;
  // (These are the cards of what has just come in.)
  if (card === 'blocks') st.crates = [];
  const still = card !== null && reduced();
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.6;
    const r = n > 1 ? (opts.spread ?? 0.35) * (opts.big ?? 1) : 0;
    st.flying.push({ x, y, z, age: still ? RISE + FLY : -(opts.delay ?? 0) - i * 0.12, ox: Math.cos(a) * r, oz: Math.sin(a) * r, card, to: card ? 'blocks' : 'logbook', up: opts.up ?? 1.7, big: opts.big ?? 1 });
    st.launched++;
  }
}

/** The pay the rules count at `at` (counted just now, or still to come) pours from this point: where she clicked. */
export function coinsFrom(stage: LifeStage, at: CellKey, x: number, y: number, z: number): void {
  const st = states.get(stage);
  if (!st) return;
  const w = st.waiting.find((q) => q.at === at);
  if (w) return void Object.assign(w, { x, y, z, at: null });
  remember(st, at, { x, y, z });
}

/** The same, from before a cell (a trader's load going aboard at the shore). */
export function coinsFromCell(stage: LifeStage, at: CellKey, from: CellKey): void {
  const st = states.get(stage);
  if (!st) return;
  const p = fromCell(st.shape, from);
  coinsFrom(stage, at, p.x, p.y, p.z);
}

/** The pay the rules count at `at` pours nothing by itself: its coins come by `pourGold`. */
export function keepCoins(stage: LifeStage, at: CellKey): void {
  const st = states.get(stage);
  if (!st) return;
  const i = st.waiting.findIndex((w) => w.at === at);
  if (i >= 0) return hold(st, st.waiting.splice(i, 1)[0]!.gold);
  remember(st, at, null);
}
function remember(st: State, at: CellKey, from: State['places'][number]['from']): void {
  st.places = st.places.filter((p) => p.at !== at);
  st.places.push({ at, from });
  // (A pay that never came is forgotten: never a long list.)
  if (st.places.length > 24) st.places.shift();
}

/** Gold the rules have counted without an `earned` (a discovery's): the count waits for its coins (`pourGold`). */
export function expectGold(stage: LifeStage, gold: number): void {
  const st = states.get(stage);
  if (st && gold > 0) hold(st, gold);
}

/** So much of the gold kept or expected pours from here now. */
export function pourGold(stage: LifeStage, x: number, y: number, z: number, gold: number): void {
  const st = states.get(stage);
  if (!st || !(gold > 0)) return;
  // (Waited for too long, the count has it already: the coins are seen, and it does not go down for them.)
  const owed = Math.min(st.expected, gold);
  st.expected -= owed;
  if (owed > 0) st.waiting.push({ at: null, x, y, z, gold: owed, wait: 0 });
}

export default defineSystem<State>({
  id: 'lights.gold',
  order: 40,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, empire: null, offs: [], shape: null, waiting: [], crates: [], drawn: performance.now(), pours: [], flying: [], pool: new MeshPool(ctx.stage), seed: 1, arrived: 0, launched: 0, firstSold: false, places: [],
      expected: 0, since: 0, clinks: 0, rang: 0, time: 0,
    };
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
    st.time += dt;
    st.drawn = performance.now();
    if (st.expected > 0 && (st.since += dt) > EXPECTED_FOR) st.expected = 0;
    let kept = 0;
    const film = (st.waiting.length > 0 || st.crates.length > 0) && onPage('lc-filming');
    if (!film) for (const c of st.crates.splice(0)) riseTo(st.stage, c.x, c.y, c.z, Math.min(c.n, coinsFor(c.n, CARDS)), { card: 'blocks', up: 1.2, spread: 0.6 });
    for (const p of st.waiting) {
      if ((p.wait -= dt) > 0 || film) st.waiting[kept++] = p;
      else pour(st, p);
    }
    st.waiting.length = kept;
    if (st.pours.length === 0 && st.flying.length === 0 && st.pool.live === 0) return;
    st.pool.begin();
    drawCoins(st, dt);
    drawFlying(st, dt);
    st.pool.end();
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
