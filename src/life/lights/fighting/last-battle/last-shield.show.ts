// The shield over the inner city as it is seen (Fighting 52, 55), drawn from ../blast/shield.ts and the battle's rules (./last-battle.rules.ts):
//
//   the dome    the lighthouse's own light held over all within the inner wall: bright along its rim and where it meets the water, clear between;
//               seen from far off, from the first minute, breathing a little
//   its root    a shaft of the same light up out of the greatest dome to the crown of it: where the generator is
//   a shimmer   where something of hers flies at it, before it is there: rings running in on the skin ahead of it
//   a ripple    where something bursts on it: rings of light running out over its skin, and the whole of it lit up a moment
//   it breaks   as the generator goes: from over the generator the dome cracks into panes, a wave of it across the whole sky, and
//               they turn, fall and go out

import { CELL_H, SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { facingCamera } from '@/life/lights/view';
import { clamp01, easeOut } from '@/life/motion/ease';
import { cached } from '@/parts/lights/art';
import { lampGlowMesh } from '@/parts/lights/lighthouse';
import { Fx } from '../../sea/acts/gun.show';
import { soundAt } from '../../sound/hooks';
import { noseOf } from '../../sea/missile/flight';
import { flownOn } from '../../sea/missile/pilot';
import { domeStruck, meetsDome, type DomeStruck } from '../blast/shield';
import { lookingFrom } from '../sight';
import { GENERATOR, SHIELD } from './city';
import { along, shaftMesh } from './light.art';
import lastBattle, { type LastTold } from './last-battle.rules';

/** Deeper than the lamp's own light: it is seen against a bright sky. */
const GOLD = '#ffb52e';
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const D = SHIELD, TAU = Math.PI * 2;
/** How squat it is, squared: the page works out its rim by it (../../../../render/shaders/surface.ts, param c -3). */
const SQUAT = (D.r / D.high) ** 2;
/** Columns from where she looks within which it is drawn. */
const NEAR = 420;
/** Columns ahead of what she flies in which it answers. */
const SHY = 60;
/** Its panes as it breaks: so many round, so many rows up; seconds the crack runs across it, and a pane falls. */
const PANES = { round: 27, rows: 8, runs: 1.7, falls: 4.4 } as const;

/** The dome, a unit wide and high; `inside`: its faces look in. How bright it is where, the page works out. */
const domeMesh = (inside: boolean): MeshData => cached(`last-dome-${inside}`, () => {
  const b = new MeshBuilder({ ink: 'last-dome' }), n = 40, rows = 10;
  b.setColor(GOLD).setPattern(PATTERN.beam).setInk('dome');
  const p = (i: number, j: number): [number, number, number] => {
    const a = (i / n) * TAU, u = (j / rows) * (Math.PI / 2);
    return [Math.cos(a) * Math.cos(u), Math.sin(u), Math.sin(a) * Math.cos(u)];
  };
  const e = (j: number): number => 0.02 + 0.76 * (1 - Math.exp(-(j / rows) * 9));
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)] as const, l = [e(j), e(j + 1), e(j + 1), e(j)] as [number, number, number, number];
    if (inside) b.quad(q[3], q[2], q[1], q[0], { edge: [l[3], l[2], l[1], l[0]] });
    else b.quad(q[0], q[1], q[2], q[3], { edge: l });
  }
  return b.build();
});
/** A ring of light on the skin, one across, in the plane of X and Z, bright at its crest; seen from both sides. */
const rippleMesh = (): MeshData => cached('last-ripple', () => {
  const b = new MeshBuilder({ ink: 'last-ripple' }), n = 36;
  b.setColor(GOLD).setPattern(PATTERN.beam).setInk('ripple');
  const p = (i: number, r: number): [number, number, number] => [Math.cos((i / n) * TAU) * r, 0, Math.sin((i / n) * TAU) * r];
  for (let i = 0; i < n; i++) for (const [r0, r1, e0, e1] of [[0.62, 0.92, 1, 0], [0.92, 1, 0, 1]] as const) {
    b.quad(p(i, r0), p(i, r1), p(i + 1, r1), p(i + 1, r0), { edge: [e0, e1, e1, e0] });
    b.quad(p(i + 1, r0), p(i + 1, r1), p(i, r1), p(i, r0), { edge: [e0, e1, e1, e0] });
  }
  return b.build();
});
/** A pane of it, one wide and one high about the origin, facing +Z and −Z: three looks, broken at the corners. */
/** (A shaft of light is dark close to its own origin on the page, for the lamps: a pane's lies this far under it, in its heights.) */
const UNDER = 2;
const paneMesh = (look: number): MeshData => cached(`last-pane-${look}`, () => {
  const b = new MeshBuilder({ ink: 'last-pane' }), n = 6;
  b.setColor(GOLD).setPattern(PATTERN.beam).setInk('pane');
  const p = (i: number): [number, number, number] => {
    const a = ((i % n) / n) * TAU + 0.4, r = 0.62 * (0.82 + 0.36 * rand(look, i % n, 'pane'));
    return [Math.cos(a) * r, UNDER + Math.sin(a) * r, 0];
  };
  for (let i = 0; i < n; i++) {
    b.tri([0, UNDER, 0], p(i), p(i + 1), { edge: [0.35, 0, 0] });
    b.tri([0, UNDER, 0], p(i + 1), p(i), { edge: [0.35, 0, 0] });
  }
  return b.build();
});

interface State {
  stage: LifeStage;
  fx: Fx;
  out: InstanceHandle | null;
  in: InstanceHandle | null;
  /** The shaft from the generator up to its crown. */
  root: InstanceHandle | null;
  seen: number;
  told: WeakSet<LastTold>;
  /** How bright a blow has it now, 0 to 1. */
  lit: number;
  /** Its strength as drawn: it is there, or it is not. */
  up: number;
  time: number;
  /** How near what she flies is to it (0 to 1), and seconds to the next ring ahead of that. */
  shy: number;
  due: number;
}

/** A frame at `at` whose Y is the way out of the skin there, `s` wide. */
function onSkin(x: number, y: number, z: number, s: number, m: number[]): void {
  let nx = (x - SHIELD.x) / (D.r * D.r), ny = y / (D.high * D.high), nz = (z - SHIELD.z) / (D.r * D.r);
  const l = Math.hypot(nx, ny, nz) || 1;
  [nx, ny, nz] = [nx / l, ny / l, nz / l];
  // (Along the skin: level, and up it.)
  const f = Math.hypot(nx, nz) || 1, tx = -nz / f, tz = nx / f, ux = ny * tz, uy = nz * tx - nx * tz, uz = -ny * tx;
  m[0] = tx * s; m[1] = 0; m[2] = tz * s; m[3] = 0;
  m[4] = nx * s; m[5] = ny * s; m[6] = nz * s; m[7] = 0;
  m[8] = ux * s; m[9] = uy * s; m[10] = uz * s; m[11] = 0;
  m[12] = x + nx * 0.25; m[13] = y + ny * 0.25; m[14] = z + nz * 0.25; m[15] = 1;
}

function ripple(st: State, q: DomeStruck): void {
  st.lit = Math.min(1, st.lit + 0.75 * q.power + 0.1);
  // (Wider than the ball of fire that made it.)
  const wide = 7 + 45 * q.power ** 1.5;
  for (let i = 0; i < 3; i++) st.fx.play('ripple', rippleMesh, 1.5 + 1.3 * q.power, (t, m) => onSkin(q.x, q.y, q.z, wide * (0.08 + 0.92 * easeOut(t)) * (1 - 0.12 * i), m), i * 0.17 * (1 + q.power), (t) => 1.5 * (1 - t) ** 1.6, -1);
  st.fx.play('spark', lampGlowMesh, 0.6, (t, m) => void facingCamera(q.x, q.y, q.z, (3 + 7 * q.power) * (0.4 + easeOut(t)), m), 0, (t) => 0.95 * (1 - t) ** 1.5, -2);
  soundAt(st.stage, 'bell', q, { gain: 0.7 + 0.8 * q.power, rate: 0.42, exact: true });
}

/** What she flies comes at it: the skin ahead of it answers, the harder the nearer. */
function shimmer(st: State, dt: number): void {
  const o = flownOn(st.stage);
  let near = 0;
  if (o?.phase === 'flight') {
    const [nx, ny, nz] = noseOf(o.f), q = meetsDome((u) => [o.f.x + nx * SHY * u, o.f.y + ny * SHY * u, o.f.z + nz * SHY * u]);
    if (q) {
      near = 1 - q.u;
      st.due -= dt;
      if (st.due <= 0) {
        st.due = 0.26 - 0.12 * near;
        const s = 7 + 13 * (1 - near), b = 0.35 + 0.9 * near;
        st.fx.play('ripple', rippleMesh, 0.7, (t, m) => onSkin(q.x, q.y, q.z, s * (1.25 - easeOut(t)), m), 0, (t) => b * Math.sin(Math.PI * t), -1);
      }
    }
  }
  st.shy += (near - st.shy) * Math.min(1, dt * 6);
}

function breaks(st: State): void {
  const g = { x: GENERATOR.x, z: GENERATOR.z }, ga = Math.atan2(g.z - SHIELD.z, g.x - SHIELD.x);
  st.up = 0;
  soundAt(st.stage, 'blast-great', g, { gain: 1.6, rate: 0.6 });
  soundAt(st.stage, 'bell', { ...g, y: 40 }, { gain: 1.8, rate: 0.3, exact: true });
  st.fx.play('spark', lampGlowMesh, 1.6, (t, m) => void facingCamera(g.x, 16, g.z, 60 * easeOut(Math.min(1, t * 2)), m), 0, (t) => (1 - t) ** 1.4, -2);
  for (let j = 0; j < PANES.rows; j++) {
    const u = ((j + 0.5) / PANES.rows) * (Math.PI / 2), n = Math.max(5, Math.round(PANES.round * Math.cos(u)));
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * (j % 2)) / n) * TAU, x0 = SHIELD.x + Math.cos(a) * Math.cos(u) * D.r, y0 = Math.sin(u) * D.high, z0 = SHIELD.z + Math.sin(a) * Math.cos(u) * D.r;
      const wide = (TAU * D.r * Math.cos(u)) / n, high = ((Math.PI / 2) * Math.hypot(D.r * Math.sin(u), D.high * Math.cos(u))) / PANES.rows, look = (i + j) % 3;
      // (The crack runs from over the generator to the far side.)
      const off = Math.acos(Math.max(-1, Math.min(1, Math.cos(a - ga) * Math.cos(u)))) / Math.PI, waits = off * PANES.runs, all = PANES.falls + waits, r = rand(i, j, 'fall'), spin = (r - 0.5) * 3.2, push = 5 + 9 * r;
      const nx = Math.cos(a), nz = Math.sin(a), tilt = u;
      st.fx.play(`pane${look}`, () => paneMesh(look), all, (t, m) => {
        const s = Math.max(0, t * all - waits), k = 1 - 0.55 * clamp01(s / PANES.falls), p = tilt - s * (0.35 + 0.5 * r), c = Math.cos(p), sn = Math.sin(p), w = spin * s * 0.35, cw = Math.cos(w), sw = Math.sin(w);
        // Its own frame: across (level), up the skin, out of it; turned about across as it falls, and about out.
        const tx = -nz, tz = nx, ox = nx * c, oy = sn, oz = nz * c, vx = -nx * sn, vy = c, vz = -nz * sn, W = wide * k, H = high * k;
        m[0] = (tx * cw + vx * sw) * W; m[1] = vy * sw * W; m[2] = (tz * cw + vz * sw) * W; m[3] = 0;
        m[4] = (vx * cw - tx * sw) * H; m[5] = vy * cw * H; m[6] = (vz * cw - tz * sw) * H; m[7] = 0;
        m[8] = ox; m[9] = oy; m[10] = oz; m[11] = 0;
        m[12] = x0 + nx * push * s * 0.6; m[13] = Math.max(SEA_Y - 2, y0 + 1.5 * s - 5.2 * s * s * (0.6 + 0.5 * r)); m[14] = z0 + nz * push * s * 0.6; m[15] = 1;
        for (let q = 0; q < 3; q++) m[12 + q] = m[12 + q]! - UNDER * m[4 + q]!;
      }, 0, (t) => {
        const s = t * all - waits;
        return s < 0 ? 0.4 + 1.2 * clamp01(1 + s * 5) : 1.6 * (1 - (s / PANES.falls) ** 1.7);
      }, -1);
    }
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.last-shield',
  order: 49,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage, 220), out: null, in: null, root: null, seen: domeStruck().at(-1)?.n ?? 0, told: new WeakSet(), lit: 0, up: 0, time: 0, shy: 0, due: 0 }),
  update(st, dt) {
    const e = empireOf(st.stage), api = e ? contentOf(e, lastBattle) : null;
    if (!api) return;
    const at = lookingFrom(st.stage), d = at ? Math.hypot(at.x - SHIELD.x, at.z - SHIELD.z) : Infinity;
    st.time += dt;
    for (const t of api.told) {
      if (t.what !== 'shield' || st.told.has(t)) continue;
      st.told.add(t);
      if (d < NEAR) breaks(st);
    }
    for (const q of domeStruck()) {
      if (q.n <= st.seen) continue;
      st.seen = q.n;
      if (d < NEAR) ripple(st, q);
    }
    st.lit = Math.max(0, st.lit - dt * 0.9);
    const there = api.shield && d < NEAR;
    st.up = there ? Math.min(1, st.up + dt) : 0;
    if (there) shimmer(st, dt);
    if (there && !st.out) [st.root, st.out, st.in] = [st.stage.spawnMesh(shaftMesh(), HIDDEN), st.stage.spawnMesh(domeMesh(false), HIDDEN), st.stage.spawnMesh(domeMesh(true), HIDDEN)];
    if (st.root) {
      st.root.setMatrix(st.up > 0 ? along([GENERATOR.x, GENERATOR.top * CELL_H, GENERATOR.z], [SHIELD.x, SHIELD.high * 0.99, SHIELD.z], 2.4 + 0.3 * Math.sin(st.time * 2.3)) : HIDDEN);
      st.root.setParams(st.up * (0.9 + 0.1 * Math.sin(st.time * 5.1)), 0, -1);
    }
    if (st.out && st.in) {
      const m = [D.r, 0, 0, 0, 0, D.high, 0, 0, 0, 0, D.r, 0, SHIELD.x, 0, SHIELD.z, 1];
      const a = st.up * (0.85 + 0.05 * Math.sin(st.time * 0.9) + 0.5 * Math.max(st.lit, st.shy));
      // (Its far side is seen through its near one: one of the two is enough, but for under it.)
      const under = d < D.r;
      st.out.setMatrix(st.up > 0 && !under ? m : HIDDEN);
      st.out.setParams(a, SQUAT, -3);
      st.in.setMatrix(st.up > 0 && under ? m : HIDDEN);
      st.in.setParams(a * 0.8, SQUAT, -3);
    }
    st.fx.step(dt);
  },
  dispose(st) {
    st.root?.release();
    st.out?.release();
    st.in?.release();
    st.fx.release();
  },
});
