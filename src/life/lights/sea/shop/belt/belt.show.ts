// Her belt in use (Sea 43), drawn from ./belt.rules.ts: the kite sail out ahead of her on its lines, the anchor's cable, the
// mines bobbing, the raft with its false sail, a bank of smoke round her, a rocket and its stars, the grapnels' lines hauled
// tight, the bell going down on its rope, and what still floats over a sunken ship for a bell to go to. Owner: Sea.
// Each is drawn only while it is there; nothing is made until it is first wanted, and nothing moves with none out.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { fitted } from '@/empire/lights/sea/gear';
import { craftUpKey } from '@/empire/lights/sea/upgrades';
import { directionOf, hullOf } from '@/empire/voyage/sailing';
import type { Empire } from '@/empire/lights-api';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { hitAt, joltShip, splashAt, starAt } from '@/life/lights/fighting/blast/hit';
import { Ropes } from '@/life/lights/fighting/harpooners/ropes.draw';
import { passLine } from '@/life/lights/tag/passing';
import { fly, place } from '@/life/motion/pose';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { Fx, splintersAt } from '../../acts/gun.show';
import { bubbleMesh } from '../../boatyard/submersible/under';
import { crownMesh } from '../../life/splash';
import { seaOf } from '../../show';
import lines from '../shop.lines';
import shop from '../shop.rules';
import { bellMesh, hookMesh, kiteMesh, KITE_TIES, lostMesh, mineMesh, raftMesh, rocketMesh, sparkMesh } from './belt.meshes';
import beltRules, { BELT, type Belt, type BeltTold } from './belt.rules';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** How far off a sunken ship's mast is drawn (columns). */
const SEEN = 70;
const LOST = 4;
const STARS = 44;

interface Her {
  x: number;
  z: number;
  fx: number;
  fz: number;
  yaw: number;
  long: number;
  beam: number;
  speed: number;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  ropes: Ropes | null;
  roped: boolean;
  t: number;
  at: number;
  her: Her;
  /** How far out the kite is (0 to 1), and the anchor: where it bit. */
  kite: number;
  hold: { x: number; z: number } | null;
  puff: number;
  bubble: number;
  flash: { x: number; y: number; z: number; t: number; stars: number; far: number; life: number } | null;
  sparks: InstanceHandle[];
  got: Map<string, InstanceHandle>;
  up: Set<string>;
  now: Set<string>;
  m: number[];
  p: { x: number; y: number; z: number }[];
}

/** One thing standing in the world this frame, by its name; what is not stood is put away at the frame's end. */
function stand(st: State, key: string, mesh: () => MeshData): InstanceHandle {
  let h = st.got.get(key);
  if (!h) st.got.set(key, (h = st.stage.spawnMesh(mesh(), HIDDEN)));
  st.now.add(key);
  return h;
}

function crown(st: State, x: number, z: number, wide: number, tall: number, delay = 0): void {
  st.fx.play('life-crown', () => crownMesh(6), 0.7, (t, o) => {
    const w = wide * (0.5 + t) * Math.min(1, (1 - t) * 3);
    place(x, SEA_Y - 0.03, z, x + z, w, Math.max(0.01, tall * Math.sin(Math.PI * t)), w, o);
  }, delay);
}

function bubbles(st: State, x: number, z: number, n: number, r: number): void {
  for (let i = 0; i < n; i++) {
    const a = (st.t * 3.1 + i * 2.4) % 6.283, d = r * (0.3 + 0.7 * ((i * 0.37 + st.t * 0.7) % 1)), bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, big = 0.16 + 0.1 * (i % 3);
    st.fx.play('boat-bubble', bubbleMesh, 1.5, (t, o) => {
      const w = big * Math.min(1, t * 6 + 0.2) * Math.min(1, (1 - t) * 6);
      place(bx, SEA_Y + 0.022, bz, 0, w, 1, w, o);
    }, i * 0.09);
  }
}

/** The rocket up from her deck, and its stars. */
function rocket(st: State, x: number, z: number): void {
  const top = SEA_Y + 6.4, rise = 0.75;
  st.fx.play('belt-rocket', rocketMesh, rise, (t, o) => {
    const y = SEA_Y + 0.9 + (top - SEA_Y - 0.9) * (1 - (1 - t) ** 2);
    place(x + Math.sin(t * 20) * 0.05, y, z, t * 6, 1.1, 1.1, 1.1, o);
  });
  for (let i = 0; i < 9; i++) {
    const u = i / 9, y = SEA_Y + 0.9 + (top - SEA_Y - 0.9) * (1 - (1 - u) ** 2);
    st.fx.play(`smoke${i % 4}`, () => powderSmokeMesh(i), 1.5, (t, o) => {
      const s = 0.42 * (0.5 + t) * Math.min(1, (1 - t) * 2.2);
      place(x + Math.sin(i * 2) * 0.1, y - 0.3, z, i, s, s, s, o);
    }, u * rise);
  }
  st.flash = { x, y: top, z, t: -rise, stars: STARS, far: 3.4, life: 1.7 };
}

/** The stars of a rocket, or the gold light the figurehead throws: every one its own way over a ball, slowing, then falling as it dies. */
function sparks(st: State, dt: number): void {
  const f = st.flash;
  if (!f) return;
  f.t += dt;
  const t = f.t / f.life, gone = t >= 1;
  for (let i = 0; i < STARS; i++) {
    if (t < 0 && !st.sparks.length) return;
    const h = (st.sparks[i] ??= st.stage.spawnMesh(sparkMesh(i % 3), HIDDEN));
    if (gone || t < 0 || i >= f.stars) {
      h.setMatrix(HIDDEN);
      continue;
    }
    const up = 1 - (2 * (i + 0.5)) / f.stars, r = Math.sqrt(1 - up * up), a = i * 2.39996, far = f.far * (0.72 + (i % 4) * 0.1);
    const out = far * (1 - (1 - t) ** 3), fall = 1.9 * t * t, go = 3 * far * (1 - t) ** 2, vy = up * go - 3.8 * t;
    fly(f.x + Math.cos(a) * r * out, f.y + up * out - fall, f.z + Math.sin(a) * r * out, Math.PI / 2 - a, Math.atan2(vy, Math.max(0.01, r * go)), 0, 1, st.m);
    // (Its tail as long as it is quick.)
    const long = 0.25 + Math.min(1.3, Math.hypot(go, vy) * 0.16);
    st.m[8]! *= long;
    st.m[9]! *= long;
    st.m[10]! *= long;
    h.setMatrix(st.m);
    h.setParams(Math.min(1, (1 - t) * 2.4) * (t > 0.55 && (i + Math.floor(t * 40)) % 3 === 0 ? 0.35 : 1));
  }
  if (gone) st.flash = null;
}

function told(st: State, e: object, t: BeltTold): void {
  const { stage, fx, her } = st;
  switch (t.what) {
    case 'kite':
      for (let i = 0; i < 3; i++) crown(st, t.x - her.fx * (her.long / 2 + i * 0.5), t.z - her.fz * (her.long / 2 + i * 0.5), 0.7, 0.8, i * 0.08);
      break;
    case 'mine':
      crown(st, t.x, t.z, 0.6, 0.7);
      wakeRing(stage, t.x, t.z, 0.4, 2.2, 1.3);
      break;
    case 'raft-gone':
      splintersAt(fx, t.x, t.z, 7);
      splashAt(fx, stage, t.x, t.z, 0.6);
      break;
    case 'blast': {
      const f = (e as Partial<Pick<Empire, 'foes'>>).foes?.().find((q) => q.id === t.foe);
      splashAt(fx, stage, t.x, t.z, 2.3);
      for (let i = 0; i < 4; i++) splashAt(fx, stage, t.x + Math.cos(i * 1.6) * 1.2, t.z + Math.sin(i * 1.6) * 1.2, 1);
      hitAt(fx, stage, t.x, SEA_Y + 0.6, t.z, { kill: !f || f.taken >= f.hits });
      break;
    }
    case 'ram':
      splintersAt(fx, t.x, t.z, 12, SEA_Y + 0.5);
      starAt(fx, t.x, SEA_Y + 0.7, t.z, 1.5);
      hitAt(fx, stage, t.x, SEA_Y + 0.55, t.z);
      joltShip(stage, her.x, her.z, 1.1);
      for (const s of [1, -1]) crown(st, t.x - her.fz * s * 0.8, t.z + her.fx * s * 0.8, 0.8, 1.1, 0.05);
      break;
    case 'rocket':
      rocket(st, t.x, t.z);
      break;
    case 'dive':
      crown(st, t.x - her.fz * (her.beam / 2 + 0.7), t.z + her.fx * (her.beam / 2 + 0.7), 0.8, 0.9, 0.35);
      break;
    case 'bell':
      crown(st, her.x - her.fz * (her.beam / 2 + 0.7), her.z + her.fx * (her.beam / 2 + 0.7), 0.7, 0.6);
      break;
    case 'plunder':
      splintersAt(fx, t.x, t.z, 6);
      break;
    case 'saved': {
      // Gold light off her, and rings of it over the water.
      st.flash = { x: t.x, y: SEA_Y + 1, z: t.z, t: 0, stars: 26, far: 2.6, life: 1.4 };
      for (let i = 0; i < 3; i++) wakeRing(stage, t.x, t.z, 1 + i * 0.5, 2.4, 1.5 + i * 0.3);
      starAt(fx, t.x, SEA_Y + 1.4, t.z, 2);
      passLine(stage, { key: 'belt-saved', text: lines.line('shop.saved'), life: 3.4 });
      break;
    }
  }
}

function kite(st: State, b: Belt, dt: number): void {
  st.kite = Math.max(0, Math.min(1, st.kite + (b.kite ? dt * 2.6 : -dt * 2.2)));
  if (st.kite <= 0) return;
  const h = st.her, k = st.kite * st.kite * (3 - 2 * st.kite), sway = Math.sin(st.t * 1.7) * 0.35 * k, bob = Math.sin(st.t * 2.6) * 0.16 * k;
  const out = h.long / 2 + 0.3 + 2.7 * k, x = h.x + h.fx * out - h.fz * sway, z = h.z + h.fz * out + h.fx * sway, y = SEA_Y + 0.9 + 2.2 * k + bob, s = 0.25 + 0.75 * k;
  // (Its nose up into the wind, rolled a little as it sways.)
  fly(x, y, z, h.yaw, 0.35 + bob * 0.5, sway * 0.5, s, st.m);
  stand(st, 'kite', kiteMesh).setMatrix(st.m);
  const m = st.m, ropes = (st.ropes ??= new Ropes(st.stage, 60)), bow = h.long * 0.44;
  KITE_TIES.forEach(([tx, ty, tz], i) => {
    const a = st.p[0]!, c = st.p[1]!, side = i < 2 ? -0.12 : 0.12;
    a.x = h.x + h.fx * bow + h.fz * side;
    a.y = SEA_Y + 0.62;
    a.z = h.z + h.fz * bow - h.fx * side;
    c.x = m[0]! * tx + m[4]! * ty + m[8]! * tz + m[12]!;
    c.y = m[1]! * tx + m[5]! * ty + m[9]! * tz + m[13]!;
    c.z = m[2]! * tx + m[6]! * ty + m[10]! * tz + m[14]!;
    ropes.lay(a, c, 0.04, { n: 3, wide: 0.55 });
  });
}

function anchor(st: State, b: Belt, dt: number): void {
  const h = st.her;
  if (!b.dragging) {
    if (st.hold) splashAt(st.fx, st.stage, st.hold.x, st.hold.z, 0.5);
    st.hold = null;
    return;
  }
  if (!st.hold) {
    // It bites off her bow, on the side she is turning to or straight ahead of her.
    st.hold = { x: h.x + h.fx * (h.long / 2 + 1.1), z: h.z + h.fz * (h.long / 2 + 1.1) };
    splashAt(st.fx, st.stage, st.hold.x, st.hold.z, 0.9);
  }
  const d = Math.hypot(st.hold.x - h.x, st.hold.z - h.z), most = h.long / 2 + 2.4;
  // (Out of rope: it is dragged along.)
  if (d > most) {
    st.hold.x = h.x + ((st.hold.x - h.x) * most) / d;
    st.hold.z = h.z + ((st.hold.z - h.z) * most) / d;
  }
  const a = st.p[0]!, c = st.p[1]!, ropes = (st.ropes ??= new Ropes(st.stage, 60));
  a.x = h.x + h.fx * h.long * 0.45;
  a.y = SEA_Y + 0.6;
  a.z = h.z + h.fz * h.long * 0.45;
  c.x = st.hold.x;
  c.y = SEA_Y - 0.1;
  c.z = st.hold.z;
  ropes.lay(a, c, 0.02, { n: 6, wide: 1.5, hum: 1, t: st.t });
  if ((st.bubble -= dt) <= 0) {
    st.bubble = 0.12;
    // Her stern swings: white water flung off it.
    const s = Math.sin(st.t * 9) * 0.4;
    crown(st, h.x - h.fx * h.long * 0.45 - h.fz * s, h.z - h.fz * h.long * 0.45 + h.fx * s, 0.6, 0.6);
  }
}

function smoke(st: State, dt: number): void {
  if ((st.puff -= dt) > 0) return;
  st.puff = 0.085;
  const h = st.her, n = Math.floor(st.t * 11.7), a = n * 2.39996, d = Math.sqrt(((n * 7) % 10) / 10), look = n % 4;
  const ox = h.x, oz = h.z, sx = h.fx * Math.cos(a) * (h.long / 2 + 0.7) * d - h.fz * Math.sin(a) * (h.beam / 2 + 1.1) * d, sz = h.fz * Math.cos(a) * (h.long / 2 + 0.7) * d + h.fx * Math.sin(a) * (h.beam / 2 + 1.1) * d;
  const big = 2.1 + (n % 3) * 0.35;
  st.fx.play(`smoke${look}`, () => powderSmokeMesh(look), 2.5, (t, o) => {
    // It goes along with her, less and less, so she is in it as long as it is made and leaves a bank of it behind.
    const go = 0.75, s = big * (0.35 + 0.65 * Math.min(1, t * 3.2)) * Math.min(1, (1 - t) * 2.6);
    place(ox + (st.her.x - ox) * go + sx * (1 + 0.35 * t), SEA_Y - 0.25 + 0.5 * t, oz + (st.her.z - oz) * go + sz * (1 + 0.35 * t), n, Math.max(0.01, s), Math.max(0.01, s * 0.72), Math.max(0.01, s), o);
  });
}

export default defineSystem<State>({
  id: 'lights.sea.belt',
  order: 48,
  create: (ctx) => ({
    stage: ctx.stage, fx: new Fx(ctx.stage), ropes: null, roped: false, t: 0, at: -Infinity,
    her: { x: 0, z: 0, fx: 0, fz: 1, yaw: 0, long: 3, beam: 1, speed: 0 },
    kite: 0, hold: null, puff: 0, bubble: 0, flash: null, sparks: [], got: new Map(), up: new Set(), now: new Set(), m: [...HIDDEN], p: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
  }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage), b = e ? contentOf(e, beltRules) : null, v = seaOf(st.stage)?.voyage;
    if (!e || !b || !v) return;
    st.t += dt;
    const h = st.her, boat = v.boat, [fx, fz] = directionOf(boat.heading), [long, beam] = hullOf(v.craft.kind);
    Object.assign(h, { x: boat.x, z: boat.z, fx, fz, yaw: Math.atan2(fx, fz), long, beam, speed: boat.speed });
    for (const t of b.told) if (t.at > st.at) told(st, e, t);
    if (b.told.length) st.at = Math.max(st.at, b.told[b.told.length - 1]!.at);

    sparks(st, dt);
    st.ropes?.begin();
    kite(st, b, dt);
    anchor(st, b, dt);
    if (b.smoking) smoke(st, dt);
    for (const m of b.mines) {
      const y = SEA_Y + 0.02 + Math.sin(st.t * 1.9 + m.n) * 0.07, tilt = Math.sin(st.t * 1.3 + m.n * 2) * 0.14;
      fly(m.x, y, m.z, m.n * 1.3, tilt, tilt * 0.7, 1, st.m);
      stand(st, `mine${m.n % BELT.mines}`, mineMesh).setMatrix(st.m);
    }
    if (b.raft) {
      const r = b.raft, [rx, rz] = directionOf(r.heading), rock = Math.sin(st.t * 1.5) * 0.07;
      fly(r.x, SEA_Y + Math.sin(st.t * 1.8) * 0.04, r.z, Math.atan2(rx, rz), rock * 0.6, rock, 1.15, st.m);
      stand(st, 'raft', raftMesh).setMatrix(st.m);
    }
    const g = b.grapple;
    if (g) {
      const ropes = (st.ropes ??= new Ropes(st.stage, 60)), dx = g.x - h.x, dz = g.z - h.z, d = Math.hypot(dx, dz) || 1, throwing = Math.min(1, g.share * 5), slack = Math.max(0, 0.5 - g.share);
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 0.75, a = st.p[0]!, c = st.p[1]!;
        a.x = h.x + fx * off + (dx / d) * beam * 0.4;
        a.y = SEA_Y + 0.75;
        a.z = h.z + fz * off + (dz / d) * beam * 0.4;
        const tx = g.x + fx * off * 0.8 - (dx / d) * 0.45, tz = g.z + fz * off * 0.8 - (dz / d) * 0.45;
        c.x = a.x + (tx - a.x) * throwing;
        c.y = SEA_Y + 0.8 + Math.sin(throwing * Math.PI) * 1.2;
        c.z = a.z + (tz - a.z) * throwing;
        ropes.lay(a, c, slack, { n: 8, wide: 0.8, hum: g.share > 0.5 ? 1 : 0, t: st.t + i });
        fly(c.x, c.y, c.z, Math.atan2(dx, dz), -0.3, 0, 1, st.m);
        stand(st, `hook${i}`, hookMesh).setMatrix(st.m);
      }
    }
    const dive = b.diving;
    if (dive) {
      // Over her side on its rope: down, a while below, and up again.
      const ropes = (st.ropes ??= new Ropes(st.stage, 60)), side = beam / 2 + 0.7, x = h.x - fz * side, z = h.z + fx * side, u = dive.share;
      const down = u < 0.18 ? u / 0.18 : u > 0.86 ? (1 - u) / 0.14 : 1, y = SEA_Y + 0.9 - 2.2 * down;
      fly(x, y, z, h.yaw, 0, Math.sin(st.t * 2) * 0.05, 1, st.m);
      stand(st, 'bell', bellMesh).setMatrix(st.m);
      const a = st.p[0]!, c = st.p[1]!;
      a.x = h.x;
      a.y = SEA_Y + 2.4;
      a.z = h.z;
      c.x = x;
      c.y = Math.max(SEA_Y - 0.05, y + 0.8);
      c.z = z;
      ropes.lay(a, c, 0, { n: 5, wide: 1.1 });
      if (down === 1 && (st.bubble -= dt) <= 0) {
        st.bubble = 0.24;
        bubbles(st, x, z, 3, 0.5);
      }
    }
    // What floats over each sunken ship, for one with a bell aboard.
    if (b.below.length && fitted(contentOf(e, shop)?.bag, craftUpKey(v.craft), 'bell')) {
      let n = 0;
      for (const w of b.below) {
        if (n >= LOST || Math.hypot(w.x - h.x, w.z - h.z) > SEEN) continue;
        const rock = Math.sin(st.t * 1.1 + w.x) * 0.06;
        fly(w.x, SEA_Y + Math.sin(st.t * 1.4 + w.z) * 0.05, w.z, w.x * 1.7, rock, rock, 1.1, st.m);
        stand(st, `lost${n++}`, lostMesh).setMatrix(st.m);
      }
    }
    st.ropes?.end();
    for (const k of st.up) if (!st.now.has(k)) st.got.get(k)!.setMatrix(HIDDEN);
    [st.up, st.now] = [st.now, st.up];
    st.now.clear();
  },
  dispose(st) {
    for (const h of st.got.values()) h.release();
    for (const h of st.sparks) h.release();
    st.ropes?.release();
    st.fx.release();
  },
});
