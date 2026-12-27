// The hulk as it is seen (Fighting, order 02b), drawn from her rules (./hulk.rules.ts) and nothing else: a burnt
// longship adrift, her planking burnt down to a ragged edge, black ribs standing over it, the stump of her mast
// and a headless stem, a thin wisp of warm smoke still rising from her. Told from a live longship (no sail, no
// shields, no head, no oars) and from the sea's wrecks (those lie broken on a reef, bleached; she floats, black).
//
// Each hit shows on her: the first tears a pale hole in her side, the second another and she lists, the third
// sinks her: down by the bow in three seconds. Her timber floats where she sank as long as the rules say it does
// (order 02c): taken aboard (the rules pay its blocks then), it flies to her deck and the blocks' cards fly to the
// count; left too long, it goes under. Her name is said once as she comes in reach; "Sunk! Sail over the wood to pick it up."
// once where she went down, and "Wood aboard: 4 Blocks" as it is taken.
// Caps: one hulk, one sinking, five floating timbers, four wisps.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like, Vec3 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { riseTo } from '@/life/lights/gold.system';
import gun from '@/life/lights/sea/acts/gun.rules';
import { Fx, sayKept, splashAt } from '@/life/lights/sea/acts/gun.show';
import { hullOf } from '@/life/lights/sea/boat.system';
import { seaOf } from '@/life/lights/sea/show';
import { rough } from '@/life/lights/view';
import { Turn } from '@/life/turns';
import { arc, easeInOut } from '@/life/motion/ease';
import { fly } from '@/life/motion/pose';
import { face, hullShape, stick, unit } from '@/parts/actors/boats/hull';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { powderSmokeMesh, splashMesh, timberMesh } from '@/parts/lights/battle';
import { LONGSHIP, LONGSHIP_SPEC } from '@/parts/raid/longship';
import lines from './hulk.lines';
import hulk from './hulk.rules';
import { joltOf } from '@/life/lights/fighting/blast/hit';

/** (Fighting 19) Her shake, read afresh each frame into one object. */
const JOLT_SWELL = { heave: 0, roll: 0, pitch: 0 };

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** She is drawn the size of the raiders' longship (the battle's `LONG_SIZE`). */
const SIZE = 0.72;
/** Burnt wood: warm and dark, never black or grey. Raw wood where a ball has torn her. */
const CHAR = '#43332a', CHAR_DEEP = '#2e2420', SCORCHED = '#6d4c33', FLOOR = '#51402f', RAW = '#e2c597';
/** Where along her the balls tear her (stations, stern 0 to bow 1): the first, then the second. */
const HOLES = [0.63, 0.33] as const;
/** How far along her a ball's bite reaches each way (stations). */
const BITE = 0.085;
/** Seconds she takes to go down, how far she lists after the second hit (radians), seconds her timber takes to go under. */
const DOWN = 3, LIST = 0.2, UNDER = 1.6;
/** The floating timbers: where each lies from the middle (columns) and its turn. */
const TIMBERS: readonly (readonly [number, number, number])[] = [[-0.5, 0.2, 0.4], [0.3, -0.35, 1.9], [0.55, 0.4, 2.8], [-0.15, -0.6, 4.1], [0, 0.1, 5.3]];

/** The burnt longship in the longship's own frame (+Z her bow, y = 0 the waterline), with `holes` balls' holes in her. */
export function hulkMesh(holes: number): MeshData {
  return cached(`fighting-hulk:${holes}`, () => {
    const b = new MeshBuilder({ ink: `hulk-${holes}` });
    const spec = LONGSHIP_SPEC;
    const hull = hullShape(spec);
    const n = 28, S = 5;
    const yOf = (t: number, f: number): number => -hull.keel(t) + (hull.sheer(t) + hull.keel(t)) * f;
    const P = (side: number, t: number, f: number, inset = 0): Vec3 => {
      const y = yOf(t, f);
      return [side * Math.max(0, hull.outer(t, y) - inset), y, hull.z(t, y)];
    };
    const N = (side: number, t: number, f: number): Vec3 => {
      const e = 0.004;
      const a = P(1, Math.min(1, t + e), f), c = P(1, Math.max(0, t - e), f);
      const u = P(1, t, Math.min(1, f + 0.02)), d = P(1, t, Math.max(0, f - 0.02));
      const along: Vec3 = [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
      const up: Vec3 = [u[0] - d[0], u[1] - d[1], u[2] - d[2]];
      const nn = unit([up[1] * along[2] - up[2] * along[1], up[2] * along[0] - up[0] * along[2], up[0] * along[1] - up[1] * along[0]]);
      const out: Vec3 = nn[0] < 0 ? [-nn[0], -nn[1], -nn[2]] : nn;
      return [side * out[0], out[1], out[2]];
    };
    // How high her planking still stands at each station (0 her keel, 1 her sheer): burnt to a ragged edge,
    // each side its own, whole only at her ends; a ball's hole is a bite out of it down to the water.
    /** Where the water lies on her side at a station (0 her keel, 1 her sheer). */
    const water = (t: number): number => hull.keel(t) / (hull.sheer(t) + hull.keel(t));
    const top = (side: number, t: number): number => {
      const q = side > 0 ? t : 1.07 - t;
      const ends = Math.max(0, Math.abs(t - 0.5) * 2 - 0.72) / 0.28;
      let f = 0.74 + 0.15 * Math.sin(q * 37) + 0.1 * Math.sin(q * 83 + 1.3) + ends * 0.4;
      for (let k = 0; k < holes; k++) {
        const d = Math.abs(t - HOLES[k]!) / BITE;
        if (d < 1) f = Math.min(f, water(t) + 0.1 + d * d * 0.55);
      }
      return Math.max(0.2, Math.min(1, f));
    };
    for (const side of [1, -1]) {
      for (let j = 0; j < S; j++) {
        const f0 = j / S, f1 = (j + 1) / S;
        b.with({ ink: `strake${side}${j}`, color: j < 2 ? CHAR_DEEP : j % 2 ? SCORCHED : CHAR, pattern: PATTERN.none }, () => {
          for (let i = 0; i < n; i++) {
            const t0 = i / n, t1 = (i + 1) / n;
            const a0 = Math.max(f0, Math.min(f1, top(side, t0))), a1 = Math.max(f0, Math.min(f1, top(side, t1)));
            if (a0 <= f0 && a1 <= f0) continue;
            // Her outside, and her inside (she is open: both are seen).
            face(b, [P(side, t0, f0), P(side, t1, f0), P(side, t1, a1), P(side, t0, a0)], [N(side, t0, f0), N(side, t1, f0), N(side, t1, a1), N(side, t0, a0)]);
            const inN = (t: number, f: number): Vec3 => {
              const q = N(side, t, f);
              return [-q[0], -q[1], -q[2]];
            };
            face(b, [P(side, t0, f0, 0.035), P(side, t1, f0, 0.035), P(side, t1, a1, 0.035), P(side, t0, a0, 0.035)], [inN(t0, f0), inN(t1, f0), inN(t1, a1), inN(t0, a0)]);
          }
        });
      }
      // Her ribs: black, standing over what is left of her planking, some burnt short.
      for (let i = 0; i < 9; i++) {
        const t = 0.16 + i * 0.085;
        const tall = [0.3, 0.14, 0.34, 0.22, 0.08, 0.3, 0.18, 0.32, 0.12][(i + (side > 0 ? 0 : 4)) % 9]!;
        const sheer = hull.sheer(t);
        const at = (f: number): Vec3 => P(side, t, f, 0.05);
        const head = P(side, t, 1, 0.05);
        // A rib in a ball's way is broken off short, raw at the break.
        if (HOLES.slice(0, holes).some((h) => Math.abs(t - h) < BITE * 0.6)) {
          b.with({ ink: `rib${side}${i}`, color: CHAR_DEEP, pattern: PATTERN.none }, () => tube(b, [at(0.1), at(0.22), at(0.3)], [0.04, 0.04, 0.034], { seg: 5 }));
          b.with({ ink: `break${side}${i}`, color: RAW, pattern: PATTERN.none }, () => stick(b, at(0.3), P(side, t + 0.012, 0.42, 0.07), 0.034, 0.012));
          continue;
        }
        b.with({ ink: `rib${side}${i}`, color: CHAR_DEEP, pattern: PATTERN.none }, () =>
          tube(b, [at(0.15), at(0.5), at(0.85), head, [head[0] * 0.97, sheer + tall * 0.6, head[2]], [head[0] * 0.86, sheer + tall, head[2] + 0.02]], [0.04, 0.04, 0.038, 0.036, 0.032, 0.02], { seg: 5 }),
        );
      }
      // A ball's hole: the torn edge of the bite shows raw wood, outside and in, and splinters stand round it.
      for (let k = 0; k < holes; k++) {
        const t = HOLES[k]!;
        b.with({ ink: `hole${side}${k}`, color: RAW, pattern: PATTERN.none }, () => {
          for (let i = 0; i < n; i++) {
            const t0 = i / n, t1 = (i + 1) / n;
            if (Math.min(Math.abs(t0 - t), Math.abs(t1 - t)) >= BITE * 1.25) continue;
            const a0 = top(side, t0), a1 = top(side, t1);
            const b0 = Math.max(water(t0) + 0.02, a0 - 0.3), b1 = Math.max(water(t1) + 0.02, a1 - 0.3);
            face(b, [P(side, t0, b0, -0.016), P(side, t1, b1, -0.016), P(side, t1, a1, -0.016), P(side, t0, a0, -0.016)], [N(side, t0, b0), N(side, t1, b1), N(side, t1, a1), N(side, t0, a0)]);
            const inN = (tt: number, f: number): Vec3 => {
              const q = N(side, tt, f);
              return [-q[0], -q[1], -q[2]];
            };
            face(b, [P(side, t0, b0, 0.052), P(side, t1, b1, 0.052), P(side, t1, a1, 0.052), P(side, t0, a0, 0.052)], [inN(t0, b0), inN(t1, b1), inN(t1, a1), inN(t0, a0)]);
          }
          // Broken planks standing up round it.
          for (let q = 0; q < 5; q++) {
            const dt = (q - 2) * 0.036, f = Math.min(0.9, top(side, t + dt));
            const a = P(side, t + dt, f - 0.06, -0.01), tip = P(side, t + dt * 1.3, f + 0.3 + (q % 2) * 0.16, -0.07 - (q % 3) * 0.04);
            stick(b, a, tip, 0.075, 0.026);
          }
        });
      }
    }
    // What is left of her floor, and three of her beams.
    b.with({ ink: 'floor', color: FLOOR, pattern: PATTERN.planks }, () => {
      for (let i = 2; i < n - 2; i++) {
        const t0 = i / n, t1 = (i + 1) / n, y = spec.sole ?? 0.07;
        const w0 = hull.inner(t0, y), w1 = hull.inner(t1, y);
        const up: Vec3 = [0, 1, 0];
        face(b, [[-w0, y, hull.z(t0, y)], [w0, y, hull.z(t0, y)], [w1, y, hull.z(t1, y)], [-w1, y, hull.z(t1, y)]], [up, up, up, up]);
      }
    });
    b.with({ ink: 'beams', color: CHAR, pattern: PATTERN.none }, () => {
      for (const t of [0.3, 0.47, 0.7]) {
        const y = hull.sheer(t) * 0.62, w = hull.inner(t, y), z = hull.z(t, y);
        stick(b, [-w, y, z], [w, y, z], 0.05, 0.04);
      }
    });
    // The stump of her mast, leaning a little, split at the break.
    const mz = LONGSHIP.mastZ, sole = spec.sole ?? 0.07;
    b.with({ ink: 'stump', color: CHAR_DEEP, pattern: PATTERN.none }, () => {
      tube(b, [[0, sole, mz], [0.03, 0.55, mz + 0.02], [0.09, 1.05, mz + 0.05]], [0.085, 0.075, 0.06], { seg: 6 });
      tube(b, [[0.07, 1.0, mz + 0.05], [0.06, 1.34, mz + 0.03]], [0.035, 0.004], { seg: 4 });
      tube(b, [[0.12, 1.0, mz + 0.06], [0.17, 1.22, mz + 0.09]], [0.03, 0.004], { seg: 4 });
    });
    // Her stem and her stern post, following her ends up out of the water: the necks stand, the head and the tail are gone.
    const post = (t: number, up: number, curl: number): void => {
      const y1 = hull.sheer(t), y0 = -hull.keel(t) - 0.02;
      const z = (y: number): number => hull.z(t, y);
      const rake = (z(y1) - z(y1 * 0.5)) / (y1 * 0.5 || 1);
      tube(b, [[0, y0, z(y0)], [0, y1 * 0.5, z(y1 * 0.5)], [0, y1, z(y1)], [0, y1 + up * 0.55, z(y1) + rake * up * 0.45], [0.02, y1 + up, z(y1) + rake * up * 0.45 - curl]], [0.075, 0.07, 0.065, 0.055, 0.028], { seg: 6 });
    };
    b.with({ ink: 'posts', color: CHAR_DEEP, pattern: PATTERN.none }, () => {
      post(1, 0.72, 0.1);
      post(0, 0.34, -0.08);
    });
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  fx: Fx;
  /** What it has said (taken back when it is disposed). */
  back: (() => void)[];
  /** One drawing for each count of holes in her (0, 1, 2). */
  hulls: (InstanceHandle | null)[];
  /** How far she has listed (0 to 1), and the hulk whose name has been said. */
  list: number;
  named: string | null;
  /** Where she was last drawn, for her sinking. */
  was: { x: number; z: number; yaw: number } | null;
  /** The sinking seen last (its time in the rules), or undefined before the first frame. */
  lastAt: number | null | undefined;
  sinking: { x: number; z: number; yaw: number; t: number } | null;
  /** Her timber on the water: seconds it has floated, and seconds since it was taken aboard or began to go under (null: not yet). */
  timber: { x: number; z: number; t: number; taken: number | null; under: number | null; blocks: number } | null;
  /** The timber taken aboard and the timber sunk seen last (their times in the rules), or undefined before the first frame. */
  tookAt: number | null | undefined;
  lostAt: number | null | undefined;
  planks: InstanceHandle[];
  /** How many of MAKES are made. */
  made: number;
  wisp: number;
  time: number;
  n: number;
  m: number[];
}

/** What she will need, in the order it is seen: her hulls, her timber, her wisps, the splash of her going down. */
const MAKES: readonly ((st: State) => void)[] = [
  ...[0, 1, 2].map((k) => (st: State) => void (st.hulls[k] ??= st.stage.spawnMesh(hulkMesh(k), HIDDEN))),
  ...TIMBERS.map((_, i) => (st: State) => void (st.planks[i] ??= st.stage.spawnMesh(timberMesh(i), HIDDEN))),
  ...[0, 1, 2, 3].map((look) => (st: State) => st.fx.warm(`wisp${look}`, () => powderSmokeMesh(look))),
  (st: State) => st.fx.warm('splash', splashMesh),
];
const making = new Turn(2);

export default defineSystem<State>({
  id: 'lights.fighting.hulk',
  order: 44,
  create: (ctx) => ({
    stage: ctx.stage, fx: new Fx(ctx.stage), back: [], hulls: [null, null, null], list: 0, named: null, was: null, lastAt: undefined, tookAt: undefined, lostAt: undefined, sinking: null, timber: null, planks: [], made: 0,
    wisp: 0, time: 0, n: 0, m: new Array<number>(16).fill(0),
  }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const h = empire ? contentOf(empire, hulk) : null;
    st.fx.step(dt);
    st.time += dt;
    const show = (i: number, m: Mat4Like): void => {
      for (let k = 0; k < st.hulls.length; k++) {
        if (k !== i) st.hulls[k]?.setMatrix(HIDDEN);
        else (st.hulls[k] ??= st.stage.spawnMesh(hulkMesh(k), HIDDEN)).setMatrix(m);
      }
    };
    if (!h) {
      show(-1, HIDDEN);
      for (const p of st.planks) p.setMatrix(HIDDEN);
      return;
    }
    // (A sinking from before this was opened is not played again.)
    if (st.lastAt === undefined) st.lastAt = h.last?.at ?? null;
    if (st.tookAt === undefined) st.tookAt = h.took?.at ?? null;
    if (st.lostAt === undefined) st.lostAt = h.lost?.at ?? null;
    // As she is first drawn, all she will need is made ready: her holed hulls, her timber, her wisps and the
    // splash of her going down (a drawing's first use costs a long frame; not at the hit, not at the sinking).
    // (Platform 33) A piece or two a frame: all of it in the frame she takes the helm in was 7 ms of it.
    if ((h.at || h.timber) && st.made < MAKES.length) {
      making.begin();
      while (st.made < MAKES.length && making.room()) MAKES[st.made++]!(st);
    }
    const voyage = seaOf(st.stage)?.voyage;
    const boat = hullOf(st.stage);

    // ── she is sunk: down by the bow from where she lay, her timber left on the water ──
    if (h.last && h.last.at !== st.lastAt) {
      st.lastAt = h.last.at;
      const yaw = st.was && Math.hypot(st.was.x - h.last.x, st.was.z - h.last.z) < 1 ? st.was.yaw : 0;
      st.sinking = { x: h.last.x, z: h.last.z, yaw, t: 0 };
      if (h.timber) st.timber = { x: h.timber.x, z: h.timber.z, t: -DOWN * 0.55, taken: null, under: null, blocks: h.timber.blocks };
      sayKept(st.back, st.stage, { ui: 'hulk-sunk', text: lines.line('hulk.sunk'), x: h.last.x, y: SEA_Y + 2.4, z: h.last.z, life: 3.2 });
      splashAt(st.fx, st.stage, h.last.x + Math.sin(yaw) * 1.2, h.last.z + Math.cos(yaw) * 1.2, 0.9);
    }

    // ── afloat: adrift, rocking a little, a wisp of smoke off her; each hit on her ──
    if (h.at) {
      const [fx, fz] = directionOf(h.heading);
      const yaw = Math.atan2(fx, fz);
      st.was = { x: h.at.x, z: h.at.z, yaw };
      st.list = Math.max(0, Math.min(1, st.list + (h.taken >= 2 ? dt : -dt) / 0.8));
      const t = st.time;
      const list = LIST * easeInOut(st.list);
      // (Fighting 19) A hit shakes her.
      const j = joltOf(st.stage, h.at.x, h.at.z, signals.time.seconds, ((JOLT_SWELL.heave = 0), (JOLT_SWELL.roll = 0), (JOLT_SWELL.pitch = 0), JOLT_SWELL));
      show(Math.min(2, h.taken), fly(h.at.x, SEA_Y - 0.02 - list * 0.2 + 0.025 * Math.sin(t * 1.1) + j.heave, h.at.z, yaw, 0.025 * Math.sin(t * 0.7) + j.pitch, list + 0.035 * Math.sin(t * 0.9) + j.roll, SIZE, st.m));
      st.wisp -= dt;
      if (st.wisp <= 0 && !rough()) {
        st.wisp = 1.3;
        const w = signals.wind(h.at.x, h.at.z);
        const look = st.n++ % 4, x = h.at.x, z = h.at.z, k = (st.n % 5) / 5;
        st.fx.play(`wisp${look}`, () => powderSmokeMesh(look), 3, (u, m) => {
          const s = (0.14 + u * 0.26) * (1 - Math.max(0, u - 0.6) * 2.4);
          fly(x + w.dirX * u * u * 1.2 + Math.sin(u * 5 + k * 6) * 0.08, SEA_Y + 0.5 + u * 1.5, z + w.dirZ * u * u * 1.2, k * 6, 0, 0, Math.max(0.01, s), m);
        });
      }
      // Her name, once, as she comes within the gun's reach at the helm.
      const g = empire ? contentOf(empire, gun) : null;
      if (h.id && st.named !== h.id && voyage?.helm && g && g.state(h.id) !== 'far') {
        st.named = h.id;
        sayKept(st.back, st.stage, { ui: 'hulk-name', text: lines.line('hulk.name'), x: h.at.x, y: SEA_Y + 3.1, z: h.at.z, life: 4, name: true });
      }
    } else if (!st.sinking) show(-1, HIDDEN);

    if (st.sinking) {
      const s = st.sinking;
      s.t += dt;
      const u = Math.min(1, s.t / DOWN);
      // Her bow goes under and her stern lifts, then all of her slides down.
      const tip = easeInOut(Math.min(1, u * 1.6));
      show(2, fly(s.x, SEA_Y - 0.1 - 2.3 * u * u, s.z, s.yaw, -0.7 * tip, LIST * (1 - u * 0.5), SIZE, st.m));
      if (u < 1 && Math.floor(s.t / 0.7) !== Math.floor((s.t - dt) / 0.7)) wakeRing(st.stage, s.x + Math.sin(s.yaw) * 0.8, s.z + Math.cos(s.yaw) * 0.8, 0.5, 2.4, 1.6);
      if (u >= 1) {
        st.sinking = null;
        st.list = 0;
        if (!h.at) show(-1, HIDDEN);
      }
    }

    // ── her timber: floating where she sank while the rules say so; taken aboard, or gone under ──
    // (Afloat in a game opened again: it lies there already.)
    if (h.timber && !st.timber && !st.sinking) st.timber = { x: h.timber.x, z: h.timber.z, t: 10, taken: null, under: null, blocks: h.timber.blocks };
    if (h.took && h.took.at !== st.tookAt) {
      st.tookAt = h.took.at;
      if (st.timber && st.timber.taken === null) st.timber.taken = 0;
      else if (boat) riseTo(st.stage, boat.x, boat.y + 0.6, boat.z, h.took.blocks, { card: 'blocks' });
      const at = boat ?? { x: h.took.x, y: SEA_Y, z: h.took.z };
      sayKept(st.back, st.stage, { ui: 'hulk-aboard', text: lines.line('hulk.aboard', { n: h.took.blocks }), x: at.x, y: SEA_Y + 2.4, z: at.z, life: 3.2 });
    }
    if (h.lost && h.lost.at !== st.lostAt) {
      st.lostAt = h.lost.at;
      if (st.timber && st.timber.taken === null) st.timber.under = 0;
    }
    const tb = st.timber;
    if (!tb) {
      for (const p of st.planks) p.setMatrix(HIDDEN);
      return;
    }
    tb.t += dt;
    if (tb.taken !== null) tb.taken += dt;
    if (tb.under !== null && (tb.under += dt) >= UNDER) {
      st.timber = null;
      for (const p of st.planks) p.setMatrix(HIDDEN);
      return;
    }
    let left = 0;
    TIMBERS.forEach(([ox, oz, turn], i) => {
      const p = (st.planks[i] ??= st.stage.spawnMesh(timberMesh(i), HIDDEN));
      if (tb.t < i * 0.12) return void p.setMatrix(HIDDEN);
      // It comes up as she goes down, and lies rocking on the water.
      const up = Math.min(1, (tb.t - i * 0.12) / 0.5);
      // Left too long, it goes under: slowly, one piece after another.
      const down = tb.under === null ? 0 : easeInOut(Math.max(0, Math.min(1, (tb.under - i * 0.15) / (UNDER - 0.6))));
      const x = tb.x + ox, z = tb.z + oz, y = SEA_Y + 0.03 - (1 - up) * 0.3 - down * 0.35 + 0.02 * Math.sin(st.time * 1.6 + i * 1.7);
      const lift = tb.taken === null ? -1 : (tb.taken - i * 0.14) / 0.55;
      if (lift >= 1 || !boat) {
        if (lift >= 1 || (!boat && tb.taken !== null)) return void p.setMatrix(HIDDEN);
        left++;
        return void p.setMatrix(fly(x, y, z, turn + st.time * 0.05, 0, 0.06 * Math.sin(st.time * 1.3 + i), 2.2, st.m));
      }
      left++;
      if (lift <= 0) return void p.setMatrix(fly(x, y, z, turn + st.time * 0.05, 0, 0.06 * Math.sin(st.time * 1.3 + i), 2.2, st.m));
      // Taken aboard: one arc from the water to her deck.
      const e = easeInOut(lift);
      p.setMatrix(fly(x + (boat.x - x) * e, y + (boat.y + 0.35 - y) * e + arc(lift) * 0.8, z + (boat.z - z) * e, turn + lift * 3, 0, lift * 2, 2.2 - 0.8 * e, st.m));
    });
    if (tb.taken !== null && left === 0) {
      if (boat) riseTo(st.stage, boat.x, boat.y + 0.6, boat.z, tb.blocks, { card: 'blocks' });
      st.timber = null;
    }
  },
  dispose(st) {
    st.fx.release();
    for (const b of st.back.splice(0)) b();
    for (const h of st.hulls) h?.release();
    for (const p of st.planks) p.release();
  },
});
