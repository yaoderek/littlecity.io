// The shipwrecked off the harbour's tip as they are seen (Sea 46): a small ship broken across the outer rocks, her mast down and
// its sail flapping, planks and barrels about; three on the rock, the one on its highest swinging a lantern slowly, its light on
// the water, seen from the first moment at the helm by day too. Asked aboard (./talk.show.ts) the first steps over, one of the
// others points the way (and the Great Lighthouse stands there once, very far, in the haze), their cannon comes over on a rope,
// and they come after it. They ride home in her, and walk up from the pier as she lies there. The barrels to try the cannon on
// float by the rocks. Owner: Sea.
//
// Caps: one of each; three people; three barrels.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { fly, mulInto, place } from '@/life/motion/pose';
import { debrisMesh } from '@/parts/lights/landfall';
import { swivelGunMesh } from '@/parts/lights/battle';
import { reefCapMesh, reefFootMesh, reefWreckMesh } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { empireOf } from '../../empire';
import { smooth } from '../../films/flight';
import { Ropes } from '../../fighting/harpooners/ropes.draw';
import { groundY } from '../../paths';
import { soundAt } from '../../sound/hooks';
import { appView, facingCamera } from '../../view';
import { Walker } from '../../walker';
import gunRules from '../acts/gun.rules';
import { Fx, GUNNERS, splashAt, splintersAt } from '../acts/gun.show';
import { hullOf } from '../boat.system';
import { lanternMesh, RIG, sailMesh, yardMesh } from '../meshes';
import { Cast } from '../met/kit/cast';
import { sayAtSea, seaOf, type SeaShow } from '../show';
import { GREAT_OFF, layRescue, type Lay, type P } from './lay';
import { barrelMesh, boulderMesh, glowMesh, greatHazeMesh, haloMesh, poolMesh, roadMesh, starMesh } from './meshes';
import lines from './rescue.lines';
import rescue, { type Barrel, type Rescue } from './rescue.rules';
import { HAUL, HOP, talkOf, type Talk } from './talk';

/** Drawn within so many columns of the eye's own place (her, or the town). */
const NEAR = 90;
/** How far off the Great Lighthouse is drawn, how tall, and how strongly at the most. */
const GREAT = { off: GREAT_OFF, tall: 1.6, strong: 0.5 } as const;
/** The lantern: its size, its swing (radians) and how fast, its glow and halo (each: close by, and from across the bay), and its light on the water round them. */
const LANTERN = { size: 0.5, swing: [0.5, 0.95], rate: 1.9, glow: [0.75, 2.3], halo: [0.55, 1.5], air: [0.2, 0.24], pool: 3.6, star: 1.5, road: 1.3 } as const;
/** The boulder's flat top over its column. */
const BOULDER = 0.62;
/** Columns round them the mist is lifted as she first floats. */
const SEEN = 15;
type V = { x: number; y: number; z: number };

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  lay: Lay | null;
  still: InstanceHandle[];
  cast: Cast;
  fx: Fx;
  ropes: Ropes;
  men: Walker[] | null;
  looked: boolean;
  great: number;
  /** Seconds since each came ashore at home, or null. */
  ashore: number | null;
  hit: WeakSet<Barrel>;
  beat: string | null;
  m: number[];
  m2: number[];
}

const world = (m: readonly number[], x: number, y: number, z: number): V => ({ x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! });
const yawTo = (a: P, b: P): number => Math.atan2(b.x - a.x, b.z - a.z);

/** What never moves: the rocks, the broken hull, her mast down over them, planks and rope. */
function lay(st: State, show: SeaShow): void {
  for (const h of st.still.splice(0)) h.release();
  const l = (st.lay = layRescue(show.rocks!.find)), put = (mesh: Parameters<LifeStage['spawnMesh']>[0], m: Mat4Like): void => void st.still.push(st.stage.spawnMesh(mesh, m));
  const top = (p: P): number => groundY(st.shape, p.x, p.z);
  put(boulderMesh(), place(l.high.x, top(l.high), l.high.z, show.rocks!.find.yaw, 1, 1, 1, st.m));
  l.heaps.forEach((c, i) => put(reefCapMesh(i), place(c.x, top(c), c.z, i * 1.7, 1.15, 1, 1.15, st.m)));
  show.rocks!.find.reef.forEach((c, i) => put(reefFootMesh(i), place(c.x + 0.5, SEA_Y, c.z + 0.5, i * 2.3, 1.05, 1, 1.05, st.m)));
  put(reefWreckMesh(true), fly(l.hull.x, SEA_Y + 0.42, l.hull.z, l.hull.yaw, -0.13, 0.34, 0.92, st.m));
  // Her mast over the rocks, its foot by the hull: a yard for a spar.
  put(yardMesh(), fly(l.mast.x, CELL_H + 0.42, l.mast.z, l.mast.yaw, 0.1, 0.18, 0.95, st.m));
  const by = (a: number, c: number): P => ({ x: l.high.x + l.d.x * a + l.n.x * c, z: l.high.z + l.d.z * a + l.n.z * c });
  const on = (kind: 'planks' | 'rope' | 'barrel' | 'oar', p: P, yaw: number, size: number): void => put(debrisMesh(kind), place(p.x, Math.max(top(p), SEA_Y), p.z, yaw, size, size, size, st.m));
  on('barrel', by(-1.35, 0.05), 0.7, 1.25);
  on('rope', by(-1, 0.1), 0, 1);
  on('planks', by(-1.7, -1.1), 1.1, 1.3);
  on('planks', by(-2.4, 1.2), 2.4, 1.3);
}

/** Where each stands in her: the first on the middle thwart, the two others at their gun. */
function seatOf(i: number, gun: boolean): { x: number; y: number; z: number } {
  if (i === 0) return RIG.sits[1]!;
  const gz = (RIG.seat.z + RIG.mastZ) / 2;
  return gun ? { x: -0.22, y: RIG.seat.y + 0.02, z: gz + (i === 1 ? 0.3 : -0.3) } : { x: i === 1 ? 0.12 : -0.12, y: RIG.seat.y + 0.02, z: i === 1 ? 0.95 : 0.6 };
}

function people(st: State, show: SeaShow, r: Rescue, t: Talk, dt: number): void {
  const l = st.lay!, waiting = r.state === 'waiting', aboard = r.state === 'aboard';
  const hideAll = (): void => st.men?.forEach((w) => w.hide());
  if (!waiting && !aboard && st.ashore === null) return hideAll();
  const armed = !!contentOf(empireOf(st.stage)!, gunRules)?.fitted;
  const men = (st.men ??= [new Walker(st.stage, 0x90b3, 5), ...(waiting && !armed ? GUNNERS : ([[0x90b4, 3], [0x90b5, 8]] as const)).map(([a, b]) => new Walker(st.stage, a, b))]);
  if (st.ashore !== null) {
    st.ashore += dt;
    const pier = show.pier, q = pier?.quay;
    men.forEach((w, i) => {
      if (st.ashore! < 0.4 + i * 0.7) return;
      if (!w.shown || w.still !== 'stand') {
        if (!pier || !q) return;
        const f = groundY(st.shape, pier.x, pier.z), in1 = { x: q.x - pier.seaward.x * (4 + i), z: q.z - pier.seaward.z * (4 + i) };
        w.still = 'stand';
        w.at({ x: pier.x, y: Math.max(f, CELL_H), z: pier.z }, 0);
        w.walk([{ ...q, y: groundY(st.shape, q.x, q.z) }, { ...in1, y: groundY(st.shape, in1.x, in1.z) }]);
      }
      w.update(dt);
      if (w.arrived) w.hide();
    });
    if (st.ashore > 25) {
      hideAll();
      st.ashore = null;
    }
    return;
  }
  const hull = show.voyage.craft.kind === 'first' ? hullOf(st.stage) : null, b = show.voyage.boat;
  const top = (p: P): number => groundY(st.shape, p.x, p.z), rock = [l.high, ...l.low], stand = (i: number): number => top(rock[i]!) + (i === 0 ? BOULDER : 0);
  const talking = t.beat !== null, since = t.beat === 'new' ? t.t : null;
  men.forEach((w, i) => {
    /** Seconds since he set off for her deck; under 0: still on the rock. */
    const off = !waiting && !talking ? 99 : i === 0 ? (t.yes === null ? -1 : t.yes - HOP.first) : since === null ? -1 : since - (i === 1 ? HOP.second : HOP.third);
    const from = rock[i]!, seat = seatOf(i, t.gun), to = hull ? world(hull.m, seat.x, seat.y, seat.z) : { x: b.x, y: SEA_Y + 0.6, z: b.z };
    if (off >= HOP.takes) {
      // (At their gun they are its crew: ../acts/gun.show.ts draws them once she sails.)
      if (!hull || (i > 0 && !talking && armed && show.voyage.helm)) return w.hide();
      if (i === 0) w.sitAboard(hull.m, seat.x, seat.y, seat.z);
      else {
        w.still = t.beat === 'new' ? 'cheer' : 'stand';
        w.at(to, hull.yaw + (i === 1 ? 0.4 : -0.6));
      }
      return w.update(dt);
    }
    if (off >= 0) {
      const u = off / HOP.takes, y0 = stand(i);
      w.still = 'leap';
      w.at({ x: from.x + (to.x - from.x) * u, y: y0 + (to.y - y0) * u + Math.sin(u * Math.PI) * 0.45, z: from.z + (to.z - from.z) * u }, yawTo(from, to));
      if (off < dt * 1.5) soundAt(st.stage, 'creak', to, { gain: 0.8, wait: HOP.takes });
      return w.update(dt);
    }
    let face: P = b;
    w.still = 'stand';
    if (i === 0) w.still = 'wave';
    else if (t.beat === 'light' && i === 2) {
      w.still = 'shake';
      const way = show.rocks?.way;
      if (way) face = { x: from.x + way.x, z: from.z + way.z };
    } else if (t.beat === 'cannon' && i === 1) w.still = 'chat';
    else if (t.beat === 'haul') w.still = i === 1 ? 'tend' : 'look';
    else if (!talking && i === 2) w.still = Math.sin(st.great + performance.now() / 2600) > 0.2 ? 'wave' : 'stand';
    w.at({ x: from.x, y: stand(i), z: from.z }, yawTo(from, face));
    w.update(dt);
  });
}

export default defineSystem<State>({
  id: 'lights.sea.rescue',
  order: 48,
  create: (ctx) => ({
    stage: ctx.stage, shape: null, lay: null, still: [], cast: new Cast(ctx.stage), fx: new Fx(ctx.stage), ropes: new Ropes(ctx.stage, 16), men: null, looked: false, great: 0, ashore: null,
    hit: new WeakSet(), beat: null, m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0),
  }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    const show = seaOf(st.stage), e = empireOf(st.stage), r = e ? contentOf(e, rescue) : null;
    if (!show?.rocks || !r || !st.shape || !e) return;
    if (!st.lay) lay(st, show);
    const l = st.lay!, v = show.voyage, b = v.boat, t = talkOf(st.stage), now = signals.time.seconds, m = st.m;
    st.fx.step(dt);
    st.cast.begin();
    st.ropes.begin();
    // The mist off the way out to them, once she floats.
    if (!st.looked && v.repaired) {
      st.looked = true;
      show.look?.(l.high.x, l.high.z, SEEN);
      show.look?.((l.high.x + b.x) / 2, (l.high.z + b.z) / 2, SEEN);
    }
    if (r.ashore() > 0) {
      st.ashore = 0;
      sayAtSea({ ui: 'rescue-ashore', text: lines.line('rescue.ashore'), x: 0, y: 0, z: 0, life: 5 }, st.stage);
    }
    people(st, show, r, t, dt);

    // ── the sail on the fallen yard, flapping ──
    const gust = 0.55 + 0.45 * Math.sin(now * 2.3) * Math.sin(now * 5.1 + 1);
    st.cast.put('sail', () => sailMesh(3, false), mulInto(st.m2, fly(l.mast.x, CELL_H + 0.42, l.mast.z, l.mast.yaw, 0.1, 0.18, 0.95, m), fly(0, 0, 0, 0, 0.95 + 0.2 * gust, 0, 0.8, new Array<number>(16))));
    const near = Math.hypot(b.x - l.high.x, b.z - l.high.z) < NEAR;
    // ── what floats round them ──
    if (near)
      [[2.1, 2.4, 0], [-1.6, 2.9, 1], [-3.4, -2.6, 2]].forEach(([a, c, i]) => {
        const x = l.high.x + l.d.x * a! + l.n.x * c!, z = l.high.z + l.d.z * a! + l.n.z * c!;
        if (v.solid(x, z)) return;
        st.cast.put(i === 0 ? 'planks' : i === 1 ? 'oar' : 'barrel', () => debrisMesh(i === 0 ? 'planks' : i === 1 ? 'oar' : 'barrel'), fly(x, SEA_Y - 0.03 + 0.04 * Math.sin(now * 1.3 + i!), z, i! * 2 + 0.1 * Math.sin(now * 0.5 + i!), 0.07 * Math.sin(now * 1.1 + i!), 0.09 * Math.sin(now * 0.9 + i!), 1.3, m));
      });

    // ── the lantern, in the highest one's raised hand, swinging slowly; its road on the water toward her ──
    if (r.state === 'waiting' && near) {
      // (Its glow, its swing and its light grow with how far off it is seen from: a lamp close by, a light across the bay.)
      const eye = (appView()?.getEyeCamera?.() as { eye: readonly number[] } | null | undefined)?.eye, off = eye ? Math.max(0, Math.min(1, (Math.hypot(eye[0]! - l.high.x, eye[2]! - l.high.z) - 8) / 20)) : 0.6;
      const by = (r: readonly [number, number]): number => r[0] + (r[1] - r[0]) * off;
      const w = st.men![0]!, a = by(LANTERN.swing) * Math.sin(now * LANTERN.rate), s = Math.sin(w.heading), c = Math.cos(w.heading), arm = 0.2 + 0.2 * off;
      const hx = w.x - c * 0.15 + s * 0.06, hy = w.y + 0.72 + 0.3 * off, hz = w.z + s * 0.15 + c * 0.06;
      st.cast.put('lantern', () => lanternMesh(true), fly(hx, hy, hz, w.heading, 0, a, LANTERN.size, m));
      const gx = hx + c * Math.sin(a) * arm, gy = hy - Math.cos(a) * arm * 0.6, gz = hz - s * Math.sin(a) * arm, flick = 1 + 0.05 * Math.sin(now * 9.3) + 0.03 * Math.sin(now * 15.7);
      const k = by(LANTERN.glow) * flick, h = by(LANTERN.halo) * flick;
      st.cast.put('glow', glowMesh, place(gx, gy - 0.12 * k, gz, now * 0.4, k, k, k, m), 1);
      st.cast.put('halo', haloMesh, place(gx, gy, gz, 0, h, h, h, m), by(LANTERN.air));
      // (From across the bay it flashes at each end of its swing, a star as the sea's own glints are.)
      const flash = off * (0.45 + 0.55 * Math.abs(Math.sin(now * LANTERN.rate)) ** 3);
      if (flash > 0.02) st.cast.put('star', starMesh, mulInto(st.m2, facingCamera(gx, gy, gz, LANTERN.star * flash, m), fly(0, 0, 0, 0, 0, a * 0.5, 1, new Array<number>(16))), 1);
      st.cast.put('pool', poolMesh, place(gx, SEA_Y + 0.07, gz, 0, LANTERN.pool * flick, 1, LANTERN.pool * flick, m), 0.5 * off);
      // (Its road only as far as there is water to lie on.)
      const to = yawTo(l.high, b);
      let far = 1.5;
      while (far < 7 && !v.solid(gx + Math.sin(to) * far, gz + Math.cos(to) * far)) far += 0.25;
      const long = Math.min(LANTERN.road, (far - 1.8) / 4);
      if (t.beat === null && long > 0.35) st.cast.put('road', roadMesh, place(gx + Math.sin(to) * 1.5, SEA_Y + 0.12, gz + Math.cos(to) * 1.5, to + a * 0.12, LANTERN.road, 1, long, m), 0.8 + 0.2 * Math.sin(now * 3.1));
    }

    // ── their cannon: on the rock beside them; over on a rope; hers ──
    const waits = contentOf(e, gunRules)?.fitted === false, hull = hullOf(st.stage);
    if (waits && (r.state === 'waiting' || t.beat !== null)) {
      const y0 = groundY(st.shape, l.gun.x, l.gun.z), out = yawTo(l.gun, { x: l.high.x + l.d.x * 5, z: l.high.z + l.d.z * 5 });
      let at: V = { x: l.gun.x, y: y0, z: l.gun.z }, yaw = out, tilt = 0;
      if (t.beat === 'haul') {
        const u = smooth(t.t / HAUL), seat = hull && v.craft.kind === 'first' ? world(hull.m, 0, RIG.seat.y, (RIG.seat.z + RIG.mastZ) / 2) : { x: b.x, y: SEA_Y + 0.5, z: b.z };
        at = { x: at.x + (seat.x - at.x) * u, y: at.y + (seat.y - at.y) * u + Math.sin(u * Math.PI) * 0.95, z: at.z + (seat.z - at.z) * u };
        yaw = out + ((hull?.yaw ?? out) + Math.PI / 2 - out) * u;
        tilt = 0.22 * Math.sin(now * 5) * Math.sin(u * Math.PI);
        const hands = st.men![1]!, first = st.men![0]!;
        st.ropes.lay({ x: hands.x, y: hands.y + 0.45, z: hands.z }, { x: at.x, y: at.y + 0.4, z: at.z }, 0.1, { n: 6 });
        st.ropes.lay({ x: first.x, y: first.y + 0.3, z: first.z }, { x: at.x, y: at.y + 0.4, z: at.z }, 0.12, { n: 6 });
      }
      st.cast.put('gun', swivelGunMesh, fly(at.x, at.y, at.z, yaw, tilt, tilt * 0.6, 1.05, m));
    }
    if (t.beat !== st.beat) {
      if (t.beat === 'haul') soundAt(st.stage, 'rope', l.gun, { gain: 1.2 });
      if (t.beat === 'new' && t.gun) {
        soundAt(st.stage, 'hit-wood', b, { gain: 0.8, rate: 0.8 });
        soundAt(st.stage, 'clank', b, { gain: 0.8, wait: 0.1 });
        splashAt(st.fx, st.stage, b.x + l.d.x * 0.8, b.z + l.d.z * 0.8, 0.3);
      }
      st.beat = t.beat;
    }

    // ── the Great Lighthouse, once, very far off in the haze, the way one of them points ──
    st.great = Math.max(0, Math.min(1, st.great + (t.beat === 'light' && t.t > 0.7 ? dt : -dt) / 1.6));
    const way = show.rocks.way;
    if (way && st.great > 0) {
      // (Told over the mist: a wash with its third number under -0.5, render/shaders/surface.ts.)
      st.cast.put('great', greatHazeMesh, place(l.high.x + way.x * GREAT.off, SEA_Y - 1.6, l.high.z + way.z * GREAT.off, 0, GREAT.tall, GREAT.tall, GREAT.tall, m), GREAT.strong * smooth(st.great), 0, -1);
    }

    // ── the barrels to try the cannon on ──
    for (const o of r.barrels) {
      if (o.hit === null) st.cast.put('mark', barrelMesh, fly(o.x, SEA_Y + 0.12 + 0.06 * Math.sin(now * 1.6 + o.x), o.z, o.x + 0.1 * Math.sin(now * 0.6), 0.1 * Math.sin(now * 1.2 + o.z), 0.12 * Math.sin(now * 1.4 + o.x), 2.1, m));
      else if (!st.hit.has(o)) {
        st.hit.add(o);
        splintersAt(st.fx, o.x, o.z, 10);
        splashAt(st.fx, st.stage, o.x, o.z, 0.8);
        soundAt(st.stage, 'hit-wood', o, { gain: 1.2, rate: 1.2 });
      }
    }
    st.ropes.end();
    st.cast.end();
  },
  dispose(st) {
    for (const h of st.still) h.release();
    st.men?.forEach((w) => w.release());
    st.cast.release();
    st.fx.release();
  },
});
