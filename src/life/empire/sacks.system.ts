// The raid's gold in the town (design 6.6; the raid's side is src/life/raid/gold.ts).
//
//   carried    a raider with a sack of gold: it glints in his hands as he runs
//   dropped    where its raider was beaten, thrown, struck or blown up: it tumbles down and lies there,
//              glinting, until the player taps it: it bursts into coins that fly to the count
//              (`raid.recovered`)
//   afloat     a sunk ship's sacks bob up where it went down, drift in to the nearest shore and wash
//              up there; tappable all the way
//   the cheer  a raid repelled: the town comes down to the shore and cheers at the sea
//
// Caps: glints over carriers on a phone at most four, none at the rough levels; sacks are always drawn
// (they are coins). Cut short (the page goes, the empire is left): every sack still lying is given back.

import { CELL_H, columnIndex, key, SEA_Y, SIZE_X, SIZE_Z, keyX, keyZ } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import type { EmpireStage } from '@/empire/api';
import { empireOf } from '@/empire/stage';
import { defineSystem, type LifeStage } from '@/life/api';
import { glintMesh, markerMesh, sackMesh } from '@/parts/empire/art';
import { phoneSized } from '../quality';
import type { ShapePlan } from '@/resolve/plan';
import { EMPIRE_LOOK as E } from '@/style/empire';
import { fxOf } from '../fx/fx';
import { arc, easeIn } from '../motion/ease';
import { fly, place } from '../motion/pose';
import { onTwos } from '../motion/twos';
import type { Person } from '../people/crowd';
import { sacksOf, type Sack } from '../raid/gold';
import { raidsOf } from '../raid/raids';
import type { Chain } from '../town/board';
import { flightsOf } from './flights';
import { addTapTargets, hitSphere, type TapTarget } from './taps';
import { capFor, facingCamera, MeshPool, rough, zoomScale } from './view';

const POP = { actor: 'puff', variant: 'pop' } as const;
const M = new Array<number>(16).fill(0);

interface State {
  stage: LifeStage;
  empire: EmpireStage | null;
  shape: ShapePlan | null;
  pool: MeshPool;
  untap: () => void;
  chain: Chain;
  cheer: { people: Person[]; until: number; x: number; z: number } | null;
  now: number;
}

/** A sack is drawn this much bigger from far off (as the purses are). */
const scale = (): number => zoomScale(E.near, E.far);

function recover(st: State, e: EmpireStage, s: Sack): void {
  const list = sacksOf(st.stage).list;
  const i = list.indexOf(s);
  if (i < 0) return;
  list.splice(i, 1);
  const k = scale();
  flightsOf(st.stage).coins(s.x, s.y + 0.15 * k, s.z, capFor(E.burstCoins, E.burstCoinsPhone, E.burstCoinsLow), hash(s.id, 'sack'));
  fxOf(st.stage).play(POP, 0.35, (t, out) => place(s.x, s.y + 0.12 * k, s.z, 0, (0.3 + t * 0.6) * k, (0.3 + t * 0.6) * k, (0.3 + t * 0.6) * k, out), { smooth: true });
  e.raid.recovered(s.coins, key(Math.max(0, Math.min(47, Math.floor(s.x))), Math.max(0, Math.round(s.y / CELL_H)), Math.max(0, Math.min(47, Math.floor(s.z)))));
}

function targets(st: State): TapTarget[] {
  const e = st.empire;
  if (!e) return [];
  const k = scale();
  return sacksOf(st.stage).list.map((s) => ({
    hit: (o, d) => hitSphere(o, d, { x: s.x, y: s.y + 0.14 * k, z: s.z }, E.tapRadius * Math.max(1, k)),
    act: () => recover(st, e, s),
  }));
}

/** The nearest land to a point on the water (a sack drifts that way). */
function shoreward(shape: ShapePlan, x: number, z: number): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null, bd = Infinity;
  for (let r = 1; r <= 14 && !best; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz;
      if (cx < 0 || cz < 0 || cx >= SIZE_X || cz >= SIZE_Z || shape.terrain.height[columnIndex(cx, cz)] === 0) continue;
      const d = Math.hypot(cx + 0.5 - x, cz + 0.5 - z);
      if (d < bd) {
        bd = d;
        best = { x: cx + 0.5, z: cz + 0.5 };
      }
    }
  }
  return best;
}

function stepSacks(st: State, dt: number, seconds: number): void {
  const shape = st.shape;
  const k = scale();
  const cheap = rough();
  for (const s of sacksOf(st.stage).list) {
    s.age += dt;
    // Dropped, it lands sitting a little askew, its mouth of coins up (it reads as gold, not a bundle).
    let y = s.y, tip = 0.32;
    if (s.afloat && shape) {
      // Drifting in: bobbing, toward the nearest land; ashore it lies on the beach.
      const to = shoreward(shape, s.x, s.z);
      if (to) {
        const dx = to.x - s.x, dz = to.z - s.z, d = Math.hypot(dx, dz) || 1;
        const sp = E.drift * dt * (s.age > E.washIn ? 3 : 1);
        s.x += (dx / d) * Math.min(sp, d);
        s.z += (dz / d) * Math.min(sp, d);
        const h = shape.terrain.height[columnIndex(Math.max(0, Math.min(47, Math.floor(s.x))), Math.max(0, Math.min(47, Math.floor(s.z))))] ?? 0;
        if (h > 0) {
          s.afloat = false;
          s.y = h * CELL_H;
          s.fromY = s.y;
        }
      }
      y = SEA_Y - 0.08 + Math.sin(onTwos(seconds, (s.id % 12) / 12) * 2 + s.id) * 0.03;
      tip = 0.5;
    } else if (s.age < 0.45 && s.fromY > s.y) {
      // Tumbling down from where it was let go.
      y = s.fromY + (s.y - s.fromY) * easeIn(s.age / 0.45);
      tip = 1.2 - (s.age / 0.45) * 0.88;
    }
    st.pool.draw('sack', sackMesh, fly(s.x, y + 0.04 * k * Math.sin(tip), s.z, hash(s.id, 'yaw') % 6, tip, 0, k, M));
    // Its marker, as a purse's: gold lying there to be picked up, findable from the whole island.
    mark(st, s.x, y + E.markUp, s.z, 0.85, seconds, s.id);
    if (!cheap) {
      const g = ((onTwos(seconds) + (s.id % 7) * 0.3) % E.sackGlint) / 0.3;
      if (g < 1) st.pool.draw('glint', glintMesh, facingCamera(s.x + 0.1 * k, y + 0.3 * k, s.z, k * (0.4 + 0.8 * arc(g)), M));
    }
  }
}

const MK = new Array<number>(16).fill(0);
/** A marker coin as the purses have (purses.system.ts), at a size share, bobbing and turning to glint now and then. */
function mark(st: State, x: number, y: number, z: number, share: number, seconds: number, seed: number): void {
  const k = zoomScale(E.markNear, E.markFar) * share * (phoneSized() ? 1.4 : 1);
  const t = onTwos(seconds);
  const g = rough() ? 1 : ((t + (seed % 13) * 0.29) % 1.6) / 0.12;
  const turn = g < 1 ? Math.max(0.15, Math.abs(Math.cos(g * Math.PI * 2))) : 1;
  const m = facingCamera(x, y + Math.sin(t * 2.2 + seed) * 0.05 * k, z, k, MK) as number[];
  m[0]! *= turn;
  m[1]! *= turn;
  m[2]! *= turn;
  st.pool.draw('marker', markerMesh, m);
  if (g < 1) st.pool.draw('glint', glintMesh, facingCamera(x + 0.1 * k, y + 0.12 * k, z, k * (0.6 + 1.2 * arc(g)), M));
}

/** Each raider carrying gold: a marker over him (the town's coins are leaving), and a glint at his back. The landing's pile too. */
function stepCarried(st: State, seconds: number): void {
  for (const raid of raidsOf(st.stage).list) {
    const g = raid.gold;
    if (!g) continue;
    for (const [r, coins] of g.carried) {
      const p = r.person;
      if (p && p.visible && coins > 0 && p.load === 'gold') mark(st, p.x, p.y + E.markUp * 0.85, p.z, 0.7, seconds, r.i);
    }
    raid.site.landings.forEach((l, i) => {
      if ((g.piles[i]?.length ?? 0) > 0) mark(st, l.x - l.ox * 0.2, l.y + E.markUp * 1.1, l.z - l.oz * 0.2, 1.1, seconds, 99 + i);
    });
  }
  if (rough()) return;
  let n = 0;
  const cap = capFor(12, 4, 0);
  for (const raid of raidsOf(st.stage).list) {
    const g = raid.gold;
    if (!g) continue;
    for (const [r, coins] of g.carried) {
      const p = r.person;
      if (!p || !p.visible || coins <= 0 || p.load !== 'gold' || n >= cap) continue;
      const t = ((onTwos(seconds) + r.i * 0.37) % 0.9) / 0.3;
      if (t >= 1) continue;
      n++;
      st.pool.draw('glint', glintMesh, facingCamera(p.x + Math.sin(p.heading) * 0.15, p.y + 0.42, p.z + Math.cos(p.heading) * 0.15, (0.5 + 0.8 * arc(t)) * zoomScale(1, 1.8), M));
    }
  }
}

/** A raid repelled: the town comes down to the shore and cheers at the sea. */
function stepCheer(st: State, dt: number): void {
  st.now += dt;
  const ended = sacksOf(st.stage).ended;
  const board = raidsOf(st.stage).board;
  while (ended.length > 0) {
    const end = ended.shift()!;
    if (end.how !== 'repelled' || !board?.nav || st.cheer) continue;
    const people = board.crowd.people.filter((p) => !p.child && !p.raider && !p.shutIn && !p.leaving && p.mode !== 'gone' && p.visible && !board.busy(p) && !p.scuffle).sort((a, b) => Math.hypot(a.x - end.x, a.z - end.z) - Math.hypot(b.x - end.x, b.z - end.z)).slice(0, capFor(E.cheerCrowd, 6, 3));
    const cells = [...board.nav.nodeAt.keys()].filter((c) => !board.shape?.kinds.has(c)).map((c) => ({ c, d: Math.hypot(keyX(c) + 0.5 - end.x, keyZ(c) + 0.5 - end.z) })).filter((q) => q.d > 0.8 && q.d < 4).sort((a, b) => a.d - b.d || a.c - b.c);
    const cheer: Person[] = [];
    people.forEach((p, i) => {
      const cell = cells[i]?.c;
      if (cell === undefined) return;
      const c = board.centre(cell);
      const step = board.stepAt(cell, { spot: { x: c.x + (rand(p.seed, 'cx') - 0.5) * 0.4, z: c.z + (rand(p.seed, 'cz') - 0.5) * 0.4 }, face: Math.atan2(end.x - c.x, end.z - c.z) + Math.PI, pose: 'cheer', linger: 1e6, brisk: true, tag: 'empire:repelled' });
      const home = board.homeStep(p, { tag: 'empire:repelled-home', linger: 0.4 }) ?? board.stepAt(cell, { linger: 0.3, tag: 'empire:repelled-done' });
      board.claim(p, st.chain);
      board.assign(p, { chain: st.chain, at: 0, steps: [step, home] });
      cheer.push(p);
    });
    st.cheer = { people: cheer, until: st.now + E.cheerShore + 6, x: end.x, z: end.z };
  }
  const c = st.cheer;
  if (!c || !board) return;
  for (const p of c.people) {
    if (board.plans.get(p)?.chain !== st.chain || p.mode !== 'linger') continue;
    const beat = Math.floor(st.now / 1.2 + rand(p.seed, 'beat') * 2) % 2;
    p.pose = beat === 0 ? 'cheer' : 'wave';
  }
  if (st.now >= c.until) {
    for (const p of c.people) {
      const plan = board.plans.get(p);
      if (plan?.chain === st.chain) {
        if (plan.at >= 1) board.crowd.rethink(p);
        else board.drop(p);
      }
      board.unclaim(p);
    }
    st.cheer = null;
  }
}

/** Cut short: every sack still lying goes back to the treasury. */
function giveBack(st: State): void {
  const e = st.empire;
  const list = sacksOf(st.stage).list;
  if (e) for (const s of list) e.raid.recovered(s.coins, null);
  list.length = 0;
}

export default defineSystem<State>({
  id: 'empire.sacks',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, shape: null, pool: new MeshPool(ctx.stage), untap: () => {}, chain: { id: 'empire-cheer', sync() {}, offer: () => null, keeps: () => true }, cheer: null, now: 0 };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage);
    if (e !== st.empire) {
      // Another empire (or none): the old one's sacks go back to it.
      if (st.empire) giveBack(st);
      st.empire = e;
    }
    if (!e) return;
    st.pool.begin();
    stepSacks(st, dt, signals.time.seconds);
    stepCarried(st, signals.time.seconds);
    st.pool.end();
    stepCheer(st, dt);
  },
  dispose(st) {
    giveBack(st);
    st.untap();
    st.pool.release();
  },
});
