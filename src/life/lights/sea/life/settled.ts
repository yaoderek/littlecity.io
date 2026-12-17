// The sea's settled life near her (Life 01; redrawn by Look 03), drawn: each kind found by its cells (./residents.ts),
// the nearest few drawn, each keeping its own drawing while it is near (so nothing jumps from place to place) and
// handing it on to the next of its kind as she sails. What each does:
//
//   turtles      warm shoals: swim slowly round their spot under the water, a stroke of the long flippers and a
//                glide; every so often up to float a while, the shell's dome and the head out, and under again
//   reef fish    warm reefs: a school of six bright little fish under the surface, each swimming its own line
//                through the school's figure of eight, darting together now and then
//   seals        cold low rocks by the water: lying, chest up, breathing; the head turns to look about, and now
//                and then the nose goes up
//   floes        the coldest water: slabs of ice turning slowly, bobbing, pushed aside by her bow
//   gulls        every coast: the Free game's own gulls (./seabirds.ts), wheeling, gliding, sitting on the water
//   terns        mild and warm water: the same gull fishing: it circles higher, hangs beating over a fish, folds its
//                wings and drops in, and climbs away again
//   sheep        green islands: the Free game's own sheep, grazing (the body nods as it crops, on twos) and ambling
//                to fresh grass as they do on a meadow
//
// Puffins, crabs and goats are gone (Look 03): the Free game has no drawing of them, and at the helm's distance each
// was a speck. Only near her (each kind within its reach, at most its cap); only in water already explored.

import { CELL_H, SEA_Y } from '@/core/grid';
import { compose, rotationX, rotationY, translation, type Mat4, type Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import { MAT } from '@/core/world';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import { capFor, rough } from '@/life/lights/view';
import { angleDelta, clamp01, easeIn, easeInOut, glide, lerp } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import { floeMesh, reefFishMesh, SEAL_HINGE, sealHeadMesh, sealMesh, turtleFlipperMesh, turtleMesh, turtleUnderMesh } from './sealife.meshes';
import { Residents, type Resident, type ResidentKind } from './residents';
import { SeaGull } from './seabirds';
import { splash } from './splash';
import type { Waters } from './waters';

export const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M: Mat4 = new Array<number>(16).fill(0);
const M2: Mat4 = new Array<number>(16).fill(0);
const TAU = Math.PI * 2;

/** Land within `r` columns of a water column. */
function landNear(w: Waters, x: number, z: number, r: number): boolean {
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!w.water(x + dx, z + dz)) return true;
  return false;
}

/** The way from a land column to the water beside it (radians, a yaw), or null. */
function seaward(w: Waters, x: number, z: number): number | null {
  let sx = 0, sz = 0;
  for (let dz = -2; dz <= 2; dz++)
    for (let dx = -2; dx <= 2; dx++)
      if ((dx || dz) && w.water(x + dx, z + dz)) {
        sx += dx;
        sz += dz;
      }
  return sx || sz ? Math.atan2(sx, sz) : null;
}

/** Each kind: where it lives, how many are drawn and how far off. */
export const KINDS = {
  turtle: { cell: 9, chance: 0.4, tries: 6, reach: 30, cap: [4, 2, 1], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) > 0.25 && w.depth(x, z) >= 0.6 && w.open(x, z, 2) },
  reef: { cell: 7, chance: 0.5, tries: 6, reach: 24, cap: [5, 3, 0], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) > 0.3 && w.depth(x, z) >= 0.8 && w.open(x, z, 1) },
  seal: { cell: 8, chance: 0.55, tries: 30, reach: 34, cap: [6, 3, 2], suits: (w: Waters, x: number, z: number) => w.warmth(x, z) < -0.3 && w.coast(x, z) && w.level(x, z) <= 3 },
  floe: { cell: 6, chance: 0.45, tries: 4, reach: 40, cap: [10, 5, 3], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) < -0.55 && w.open(x, z, 1) },
  gulls: { cell: 22, chance: 0.6, tries: 20, reach: 40, cap: [2, 1, 1], suits: (w: Waters, x: number, z: number) => w.water(x, z) && landNear(w, x, z, 3) },
  tern: { cell: 16, chance: 0.5, tries: 6, reach: 34, cap: [3, 2, 0], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) > -0.3 && w.depth(x, z) >= 0.3 && w.open(x, z, 2) },
  sheep: { cell: 12, chance: 0.4, tries: 20, reach: 40, cap: [6, 3, 1], suits: (w: Waters, x: number, z: number) => w.warmth(x, z) > -0.3 && w.material(x, z) === MAT.grass && w.level(x, z) >= 1 && w.level(x, z) <= 5 && !w.coast(x, z) },
} as const;
export type KindName = keyof typeof KINDS;

export interface Boat {
  x: number;
  z: number;
  yaw: number;
}

/** What a drawing is handed each frame. */
interface Frame {
  stage: LifeStage;
  fx: Fx;
  w: Waters;
  boat: Boat;
  t: number;
  dt: number;
  /** The rough levels: the cheaper, stiller form. */
  still: boolean;
}

/** One resident as drawn: made for a resident, handed to the next of its kind (and its variant) when that one is left behind. */
interface Drawing {
  draw(r: Resident, f: Frame): void;
  hide(): void;
  release(): void;
}

function turtle(stage: LifeStage, seed: number): Drawing {
  const shell = stage.spawnMesh(turtleMesh(), HIDDEN), under = stage.spawnMesh(turtleUnderMesh(), HIDDEN);
  const flippers = [stage.spawnMesh(turtleFlipperMesh(1), HIDDEN), stage.spawnMesh(turtleFlipperMesh(-1), HIDDEN)];
  const phase = rand(seed, 'turtle', 'twos');
  let a = NaN, sweep = 0.5, drawn = NaN, last = '';
  return {
    draw(r, f) {
      if (last !== r.id) {
        last = r.id;
        a = r.r * 50;
      }
      const dir = r.r > 0.5 ? 1 : -1;
      // A stroke and a glide: the long flippers sweep back (it surges), then come slowly forward again (it coasts).
      const STROKE = 2.8;
      const u = ((f.t + r.r * 9) / STROKE) % 1;
      const surge = f.still ? 0.5 : u < 0.3 ? easeInOut(u / 0.3) : 1 - easeInOut((u - 0.3) / 0.7) * 0.85;
      const R = 1.5 + r.r * 0.8;
      a += ((dir * (0.07 + 0.3 * surge)) / R) * f.dt;
      const x = r.x + Math.cos(a) * R, z = r.z + Math.sin(a) * R;
      const yaw = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir);
      // Up for air: sixteen seconds a breath, four of them afloat with its shell and its head out.
      const b = ((f.t + r.r * 31) / 16) % 1;
      const up = easeInOut(clamp01(Math.min(b / 0.1, (0.36 - b) / 0.1)));
      const q = onTwos(f.t, phase);
      if (q !== drawn) {
        drawn = q;
        sweep = u < 0.3 ? lerp(0.55, -0.75, easeInOut(u / 0.3)) : lerp(-0.75, 0.55, easeInOut((u - 0.3) / 0.7));
        if (f.still) sweep = 0;
      }
      const bob = Math.sin(f.t * 1.3 + r.r * 9) * 0.008;
      shell.setMatrix(up > 0.02 ? fly(x, SEA_Y - 0.14 * (1 - up) + bob, z, yaw, 0.1 * up, 0, 1.15, M) : HIDDEN);
      under.setMatrix(place(x, SEA_Y + 0.025, z, yaw, 1.15, 1, 1.15, M));
      under.setParams(0.36 - 0.1 * up);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? 1 : -1;
        const lx = side * 0.13 * 1.15, lz = 0.13 * 1.15;
        flippers[i]!.setMatrix(place(x + lx * c + lz * s, SEA_Y + 0.026, z - lx * s + lz * c, yaw - side * sweep, 1.15, 1, 1.15, M));
        flippers[i]!.setParams(0.36 - 0.1 * up);
      }
    },
    hide() {
      for (const h of [shell, under, ...flippers]) h.setMatrix(HIDDEN);
    },
    release() {
      for (const h of [shell, under, ...flippers]) h.release();
    },
  };
}

function reef(stage: LifeStage, colour: number): Drawing {
  const N = capFor(6, 4, 3);
  const fish = Array.from({ length: N }, () => stage.spawnMesh(reefFishMesh(colour), HIDDEN));
  let clock = 0, dart = 0, next = 3;
  return {
    draw(r, f) {
      // The school swims a figure of eight round its spot; now and then all dart at once and ease off again.
      next -= f.dt;
      if (next <= 0) {
        next = 3.5 + ((r.r * 71) % 1) * 4;
        dart = 1;
      }
      dart = Math.max(0, dart - f.dt / 0.9);
      clock += f.dt * (1 + 2.4 * easeIn(dart));
      const at = (tt: number): [number, number] => {
        const a = r.r * 50 + tt * 0.5;
        return [r.x + Math.sin(a) * 1.2, r.z + Math.sin(a * 2) * 0.6];
      };
      const q = onTwos(f.t, r.r);
      for (let i = 0; i < N; i++) {
        // Each a little behind the one before and off to one side: a loose line that bends through the turns.
        const lag = i * 0.28 + ((i * 0.37 + r.r) % 1) * 0.12;
        const [x0, z0] = at(clock - lag), [x1, z1] = at(clock - lag + 0.05);
        const yaw = Math.atan2(x1 - x0, z1 - z0);
        const off = ((i % 3) - 1) * 0.16 + 0.05 * Math.sin(clock * 1.7 + i * 2.2);
        const wig = f.still ? 0 : 0.28 * Math.sin(q * 15 + i * 1.9);
        fish[i]!.setMatrix(place(x0 + Math.cos(yaw) * off, SEA_Y + 0.03, z0 - Math.sin(yaw) * off, yaw + wig, 1.5, 1, 1.5, M));
        fish[i]!.setParams(0.82 + 0.18 * Math.max(0, Math.sin(f.t * 1.3 + r.r * 50 + i)));
      }
    },
    hide() {
      for (const h of fish) h.setMatrix(HIDDEN);
    },
    release() {
      for (const h of fish) h.release();
    },
  };
}

/** How big a seal is drawn (its drawing is 0.8 long). */
const SEAL = 1.4;

function seal(stage: LifeStage, seed: number): Drawing {
  const body = stage.spawnMesh(sealMesh(), HIDDEN), head = stage.spawnMesh(sealHeadMesh(), HIDDEN);
  const phase = rand(seed, 'seal', 'twos');
  let drawn = NaN, last = '', n = 0;
  // Its head: where it looks (a turn, and its nose up), eased from one look to the next.
  let from = [0, 0] as [number, number], to = [0, 0] as [number, number], at = 1, wait = 2;
  return {
    draw(r, f) {
      if (last !== r.id) {
        last = r.id;
        drawn = NaN;
        wait = 1 + r.r * 5;
      }
      wait -= f.dt;
      if (wait <= 0 && at >= 1 && !f.still) {
        const k = rand(seed, 'seal', r.id, n++);
        from = to;
        // A look to one side, a look to the other, its nose up to the sky, or back to rest.
        to = k < 0.3 ? [0.85, 0.05] : k < 0.6 ? [-0.85, 0.05] : k < 0.78 ? [0.1, 0.6] : [0, 0];
        at = 0;
        wait = 2.2 + 5 * rand(seed, 'seal', r.id, 'wait', n);
      }
      at = Math.min(1, at + f.dt / 0.9);
      const q = onTwos(f.t, phase);
      if (q === drawn) return; // a seal lying on its rock is one drawing until the next
      drawn = q;
      const cx = Math.floor(r.x), cz = Math.floor(r.z);
      const face = seaward(f.w, cx, cz) ?? r.r * TAU;
      const k = easeInOut(at);
      const turn = lerp(from[0], to[0], k), lift = lerp(from[1], to[1], k);
      // Breathing: its chest rises a little and falls.
      const breath = f.still ? 0 : 0.5 + 0.5 * Math.sin(q * 1.6 + r.r * 20);
      const m = fly(r.x, f.w.level(cx, cz) * CELL_H + 0.005, r.z, face, 0.03 * breath + 0.1 * lift, 0, SEAL, M);
      body.setMatrix(m);
      head.setMatrix(mulInto(M2, m, compose(translation(SEAL_HINGE[0], SEAL_HINGE[1], SEAL_HINGE[2]), rotationY(turn), rotationX(-0.75 * lift - 0.04 * breath))));
    },
    hide() {
      drawn = NaN;
      body.setMatrix(HIDDEN);
      head.setMatrix(HIDDEN);
    },
    release() {
      body.release();
      head.release();
    },
  };
}

function floe(stage: LifeStage, shape: number): Drawing {
  const h = stage.spawnMesh(floeMesh(shape), HIDDEN);
  return {
    draw(r, f) {
      // Turning slowly where it floats; pushed aside where her hull comes.
      const ph = r.r * 50, t = f.t;
      let x = r.x + Math.sin(t * 0.05 + ph) * 0.6, z = r.z + Math.cos(t * 0.04 + ph) * 0.6;
      const dx = x - f.boat.x, dz = z - f.boat.z, d = Math.hypot(dx, dz);
      const near = 3.2;
      if (d < near && d > 0.01) {
        const push = (near - d) * 0.9;
        x += (dx / d) * push;
        z += (dz / d) * push;
      }
      const size = 0.65 + r.r * 0.8;
      h.setMatrix(fly(x, SEA_Y - 0.02 + Math.sin(t * 1.1 + ph) * 0.025, z, ph + t * 0.03, Math.sin(t * 0.9 + ph) * 0.03, Math.cos(t * 0.8 + ph) * 0.03, size, M));
    },
    hide: () => h.setMatrix(HIDDEN),
    release: () => h.release(),
  };
}

function gulls(stage: LifeStage, seed: number): Drawing {
  const n = capFor(3, 2, 1);
  const flock = Array.from({ length: n }, (_, i) => new SeaGull(stage, seed + i * 7919, i, n));
  return {
    draw(r, f) {
      for (const g of flock) g.wheel(r.x, r.z, f.dt, {}, f.still);
    },
    hide() {
      for (const g of flock) g.hide();
    },
    release() {
      for (const g of flock) g.release();
    },
  };
}

/** A gull fishing: how high it circles over a harbour gull's height, and the seconds of its hover, its drop, its time under. */
const DIVE = { lift: 0.9, hover: 0.9, drop: 0.5, under: 0.55 } as const;

function tern(stage: LifeStage, seed: number): Drawing {
  const g = new SeaGull(stage, seed);
  let next = 4 + rand(seed, 'tern', 'first') * 6, k = -1, n = 0;
  let hx = 0, hy = 0, hz = 0, yaw = 0;
  return {
    draw(r, f) {
      // Circling; then it hangs beating over a fish, folds up and drops in, and climbs away again.
      if (k < 0) {
        g.wheel(r.x, r.z, f.dt, { sits: false, lift: DIVE.lift, wide: 1.15 }, f.still);
        next -= f.dt;
        if (next <= 0 && !f.still) {
          k = 0;
          ({ x: hx, y: hy, z: hz, yaw } = g.at);
        }
        return;
      }
      k += f.dt;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      if (k < DIVE.hover) {
        // It slows to a stop on the air, tail down, beating hard.
        const u = k / DIVE.hover;
        const on = 0.5 * (1 - (1 - u) ** 2);
        g.flyTo(hx + fx * on, hy + 0.1 * Math.sin(u * Math.PI), hz + fz * on, f.dt, true);
      } else if (k < DIVE.hover + DIVE.drop) {
        const u = (k - DIVE.hover) / DIVE.drop;
        const fall = easeIn(u);
        g.plunge(hx + fx * (0.5 + 0.35 * fall), lerp(hy, SEA_Y - 0.05, fall), hz + fz * (0.5 + 0.35 * fall), -1.35 * Math.min(1, u * 3));
      } else if (k < DIVE.hover + DIVE.drop + DIVE.under) {
        if (k - f.dt < DIVE.hover + DIVE.drop) splash(f.fx, f.stage, hx + fx * 0.85, hz + fz * 0.85, 0.3);
        g.hide();
      } else {
        // Up out of the water a little way on, and back to its circle with a flurry of beats.
        g.riseFrom(hx + fx * 1.2, SEA_Y + 0.05, hz + fz * 1.2, yaw);
        wakeRing(f.stage, hx + fx * 1.2, hz + fz * 1.2, 0.12, 2.2, 0.8);
        k = -1;
        next = 7 + rand(seed, 'tern', 'next', n++) * 9;
      }
    },
    hide() {
      g.hide();
      k = -1;
    },
    release: () => g.release(),
  };
}

/** Columns a second a sheep ambles (the meadow sheep's own pace). */
const AMBLE = 0.22;

function sheep(stage: LifeStage, seed: number, look: number): Drawing {
  let h: InstanceHandle | null = null;
  try {
    h = stage.spawn({ actor: 'sheep', params: { look } }, HIDDEN);
  } catch {
    h = null;
  }
  const phase = rand(seed, 'sheep', 'twos');
  let last = '', x = 0, z = 0, yaw = 0, wait = 0, n = 0, drawn = NaN;
  let walk: { fx: number; fz: number; tx: number; tz: number; t: number; len: number } | null = null;
  return {
    draw(r, f) {
      if (!h) return;
      if (last !== r.id) {
        last = r.id;
        x = r.x;
        z = r.z;
        yaw = r.r * TAU;
        wait = 3 + r.r * 12;
        walk = null;
        drawn = NaN;
      }
      const level = f.w.level(Math.floor(r.x), Math.floor(r.z));
      // As on a meadow: it crops a while (the body nods, on twos), then ambles to fresh grass on the same ground.
      if (!walk) {
        wait -= f.dt;
        if (wait <= 0 && !f.still) {
          const k = n++;
          const a = rand(seed, 'sheep', r.id, 'dir', k) * TAU, d = 0.8 + 1.4 * rand(seed, 'sheep', r.id, 'far', k);
          const tx = x + Math.sin(a) * d, tz = z + Math.cos(a) * d;
          const ok = Math.hypot(tx - r.x, tz - r.z) < 2.4 && f.w.level(Math.floor(tx), Math.floor(tz)) === level && f.w.material(Math.floor(tx), Math.floor(tz)) === MAT.grass;
          if (ok) walk = { fx: x, fz: z, tx, tz, t: 0, len: d };
          else wait = 1 + 2 * rand(seed, 'sheep', r.id, 'retry', k);
        }
      }
      if (walk) {
        walk.t = Math.min(1, walk.t + (AMBLE * f.dt) / walk.len);
        const u = easeInOut(walk.t);
        x = walk.fx + (walk.tx - walk.fx) * u;
        z = walk.fz + (walk.tz - walk.fz) * u;
        yaw += angleDelta(yaw, Math.atan2(walk.tx - walk.fx, walk.tz - walk.fz)) * glide(3, f.dt);
        if (walk.t >= 1) {
          walk = null;
          wait = 6 + 14 * rand(seed, 'sheep', r.id, 'graze', n);
        }
      }
      const p = onTwos(f.t, phase);
      const nod = walk || f.still ? 0 : 0.06 * Math.max(0, Math.sin(p * 5 + phase * 9));
      // Only a changed drawing is sent: a sheep standing still costs nothing.
      const key = x * 7.1 + z * 3.3 + yaw * 5.9 + nod * 13.1;
      if (key === drawn) return;
      drawn = key;
      h.setMatrix(fly(x, level * CELL_H, z, yaw, nod, 0, 1, M));
    },
    hide() {
      drawn = NaN;
      h?.setMatrix(HIDDEN);
    },
    release: () => h?.release(),
  };
}

/** A kind's drawings that differ (a floe's shape, a school's colour, a sheep's coat): a freed one goes only to its like. */
function variantOf(name: KindName, r: Resident): number {
  return name === 'floe' || name === 'reef' ? Math.floor(r.r * 3) : name === 'sheep' ? Math.floor(r.r * 4) : 0;
}

function make(stage: LifeStage, name: KindName, r: Resident, seed: number): Drawing {
  const own = Math.floor(rand(seed, 'settled', r.id) * 1e9);
  switch (name) {
    case 'turtle':
      return turtle(stage, own);
    case 'reef':
      return reef(stage, variantOf(name, r));
    case 'seal':
      return seal(stage, own);
    case 'floe':
      return floe(stage, variantOf(name, r));
    case 'gulls':
      return gulls(stage, own);
    case 'tern':
      return tern(stage, own);
    case 'sheep':
      return sheep(stage, own, variantOf(name, r));
  }
}

interface Kind {
  name: KindName;
  res: Residents;
  reach: number;
  cap: number;
  /** Drawn now: by resident id. */
  drawn: Map<string, { r: Resident; d: Drawing; v: number }>;
  /** Freed drawings, by variant. */
  free: Map<number, Drawing[]>;
  near: Resident[];
}

export interface Settled {
  seed: number;
  kinds: Kind[];
  /** Seconds to the next look for who is near. */
  look: number;
}

export function makeSettled(seed: number): Settled {
  const kinds: Kind[] = (Object.keys(KINDS) as KindName[]).map((name) => {
    const k = KINDS[name];
    const kind: ResidentKind = { name, cell: k.cell, chance: k.chance, tries: k.tries, suits: k.suits };
    return { name, res: new Residents(kind, seed), reach: k.reach, cap: capFor(k.cap[0], k.cap[1], k.cap[2]), drawn: new Map(), free: new Map(), near: [] };
  });
  return { seed, kinds, look: 0 };
}

/** Who is near her now: each kind's nearest, their drawings kept, the rest let go. */
function refresh(stage: LifeStage, set: Settled, w: Waters, x: number, z: number, seen: ((x: number, z: number) => boolean) | undefined): void {
  for (const k of set.kinds) {
    if (k.cap <= 0) continue;
    k.res.near(w, x, z, k.reach, k.cap + 4, k.near);
    if (seen) k.near = k.near.filter((r) => seen(Math.floor(r.x), Math.floor(r.z)));
    if (k.near.length > k.cap) k.near.length = k.cap;
    const keep = new Set(k.near.map((r) => r.id));
    for (const [id, d] of k.drawn) {
      if (keep.has(id)) continue;
      d.d.hide();
      const pool = k.free.get(d.v) ?? [];
      // (A few spare of each: the rest are let go, so a long voyage keeps no more than it draws.)
      if (pool.length < 3) pool.push(d.d);
      else d.d.release();
      k.free.set(d.v, pool);
      k.drawn.delete(id);
    }
    for (const r of k.near) {
      if (k.drawn.has(r.id)) continue;
      const v = variantOf(k.name, r);
      k.drawn.set(r.id, { r, d: k.free.get(v)?.pop() ?? make(stage, k.name, r, set.seed), v });
    }
  }
}

/** Lets every instance go. */
export function dropSettled(set: Settled): void {
  for (const k of set.kinds) {
    for (const d of k.drawn.values()) d.d.release();
    for (const pool of k.free.values()) for (const d of pool) d.release();
    k.drawn.clear();
    k.free.clear();
  }
}

/** Hides every one (she is not afloat, or no chart). */
export function hideSettled(set: Settled): void {
  for (const k of set.kinds) for (const d of k.drawn.values()) d.d.hide();
}

/** How many of each kind are drawn now (tests, pictures). */
export function settledCounts(set: Settled): Record<KindName, number> {
  const out = {} as Record<KindName, number>;
  for (const k of set.kinds) out[k.name] = k.drawn.size;
  return out;
}

const frame: Frame = { stage: null as unknown as LifeStage, fx: null as unknown as Fx, w: null as unknown as Waters, boat: { x: 0, z: 0, yaw: 0 }, t: 0, dt: 0, still: false };

/** Draws every settled one near her this frame. */
export function drawSettled(stage: LifeStage, set: Settled, fx: Fx, w: Waters, boat: Boat, t: number, dt: number, seen?: (x: number, z: number) => boolean): void {
  set.look -= dt;
  if (set.look <= 0) {
    set.look = 0.5;
    refresh(stage, set, w, boat.x, boat.z, seen);
  }
  frame.stage = stage;
  frame.fx = fx;
  frame.w = w;
  frame.boat = boat;
  frame.t = t;
  frame.dt = dt;
  frame.still = rough();
  for (const k of set.kinds) for (const d of k.drawn.values()) d.d.draw(d.r, frame);
}
