// The enemy's guns at her planes, as they are seen and heard (Fighting 49); what they do is ./guns.ts. Owner: Fighting.
//
//   a gun       every armed ship near her has one for the sky on its after deck, which turns and lifts to her, and to the spot it
//               is laid on; a fort's own cannons swing round too (../fighting/wonder-guns). Laid, its muzzle glints, and a short
//               glow points the way its shell will go, gone long before it is there
//   a ring      where the shell will burst, on her way: jaws that close and beat, turned to the eye; small ones for a curtain
//   a shell     hot, with its trail, coming up at the ring; a crack as it goes by
//   a burst     dark billows with a flash in them, splinters, light (`airBurst`, the small blast's own room)
//
// All of it is made a piece a frame while she stands or runs, so nothing is made as they fire.

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { airBurst, airEye } from '@/life/lights/fighting/blast/small/small.show';
import { starAt } from '@/life/lights/fighting/blast/hit';
import { soonAt, soundAt } from '@/life/lights/sound/hooks';
import { fly } from '@/life/motion/pose';
import { Fx } from '../sea/acts/gun.show';
import { barrelsMesh, footMesh, glintMesh, glowMesh, jawsMesh, ringletMesh, shardMesh, shellMesh } from './guns.art';
import { GUNNERY, type Gunner, type Round } from './guns';
import { setAloft } from './hook';
import { flyingOn, type Aloft } from './pilot';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** How large a ring is as it is laid and as it closes, a share of how far off the eye is (so that it is seen to close, though she nears it), and never less (columns); a small one's share; how quick it beats. */
const RING = { from: 0.2, to: 0.06, least: 0.62, small: 0.45, beats: 5 } as const;
const MOUNTS = { most: 8, near: 52, over: 0.42, long: 0.98, slews: 7 } as const;
const GLOW = { share: 0.42, most: 11, wide: 0.7 } as const;
const LAID = 8;

interface Mount {
  foot: InstanceHandle;
  barrels: InstanceHandle;
  gun: string | null;
  yaw: number;
  pitch: number;
  out: number;
  kick: number;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  jaws: InstanceHandle[];
  ringlets: InstanceHandle[];
  shells: InstanceHandle[];
  glows: InstanceHandle[];
  glints: InstanceHandle[];
  mounts: Mount[];
  todo: (() => void)[];
  ready: boolean;
  drawn: boolean;
  fired: number;
  burst: number;
  /** Shells that have gone by her already. */
  past: Set<number>;
  clock: number;
  m: number[];
}
/** Laid at (x, y, z), its face (+Z) to the eye, turned `roll` about it. */
const faces = (st: State, h: InstanceHandle, x: number, y: number, z: number, eye: readonly [number, number, number], size: number, roll: number): void => {
  const dx = eye[0] - x, dy = eye[1] - y, dz = eye[2] - z;
  h.setMatrix(fly(x, y, z, Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)), roll, size, st.m));
};
const turned = (from: number, to: number, k: number): number => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** Made ahead, a few a frame. */
function readies(st: State): void {
  st.ready = true;
  const make = (into: InstanceHandle[], n: number, mesh: () => MeshData): void => {
    for (let i = 0; i < n; i++) st.todo.push(() => into.push(st.stage.spawnMesh(mesh(), HIDDEN)));
  };
  make(st.jaws, LAID, jawsMesh);
  make(st.ringlets, GUNNERY.most, ringletMesh);
  make(st.shells, GUNNERY.most, shellMesh);
  make(st.glows, LAID, glowMesh);
  make(st.glints, LAID, glintMesh);
  for (let i = 0; i < MOUNTS.most; i++) st.todo.push(() => st.mounts.push({ foot: st.stage.spawnMesh(footMesh(), HIDDEN), barrels: st.stage.spawnMesh(barrelsMesh(), HIDDEN), gun: null, yaw: 0, pitch: 0.5, out: 0, kick: 0 }));
  st.todo.push(() => st.fx.warm('flak-shard', shardMesh));
  for (const g of ['guns', 'blast', 'hits'] as const) soonAt(st.stage, g);
}

/** The ships' guns: run out as she comes near, turned to her or to where they are laid. */
function mounts(st: State, o: Aloft, guns: readonly Gunner[], dt: number): void {
  const p = o.p, near = guns.filter((g) => g.deck && Math.hypot(g.x - p.x, g.z - p.z) < MOUNTS.near);
  for (const m of st.mounts) if (m.gun && !near.some((g) => g.id === m.gun)) m.gun = null;
  for (const g of near) if (!st.mounts.some((m) => m.gun === g.id)) {
    const free = st.mounts.find((m) => !m.gun);
    if (free) Object.assign(free, { gun: g.id, out: 0, yaw: Math.atan2(p.x - g.x, p.z - g.z), pitch: 0.4 });
  }
  for (const m of st.mounts) {
    const g = m.gun ? near.find((q) => q.id === m.gun) : null;
    if (!g) {
      m.foot.setMatrix(HIDDEN);
      m.barrels.setMatrix(HIDDEN);
      continue;
    }
    const r = o.flak.rounds.find((q) => q.gun === g.id && q.t < q.bursts), tx = r ? r.bx : p.x, ty = r ? r.by : p.y, tz = r ? r.bz : p.z, k = 1 - Math.exp(-dt * MOUNTS.slews);
    m.out = Math.min(1, m.out + dt * 2.5);
    m.kick = Math.max(0, m.kick - dt * 5);
    m.yaw = turned(m.yaw, Math.atan2(tx - g.x, tz - g.z), k);
    m.pitch += (Math.max(-0.1, Math.atan2(ty - g.y, Math.hypot(tx - g.x, tz - g.z))) - m.pitch) * k;
    const s = m.out * (2 - m.out) * 1.25, back = m.kick * 0.22, c = Math.cos(m.pitch);
    m.foot.setMatrix(fly(g.x, g.y - MOUNTS.over * s, g.z, m.yaw, 0, 0, s, st.m));
    m.barrels.setMatrix(fly(g.x - Math.sin(m.yaw) * c * back, g.y - Math.sin(m.pitch) * back, g.z - Math.cos(m.yaw) * c * back, m.yaw, m.pitch, 0, s, st.m));
  }
}
/** The mouth a round leaves by: a ship's gun is as long as its barrels. */
function mouth(st: State, r: Round): [number, number, number] {
  const m = st.mounts.find((q) => q.gun === r.gun);
  if (!m) return [r.x, r.y, r.z];
  const l = MOUNTS.long * 1.25, c = Math.cos(m.pitch);
  return [r.x + Math.sin(m.yaw) * c * l, r.y + Math.sin(m.pitch) * l, r.z + Math.cos(m.yaw) * c * l];
}

export default defineSystem<State>({
  id: 'lights.sky-guns',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), jaws: [], ringlets: [], shells: [], glows: [], glints: [], mounts: [], todo: [], ready: false, drawn: false, fired: 0, burst: 0, past: new Set(), clock: 0, m: [...HIDDEN] }),
  update(st, dt) {
    const o = flyingOn(st.stage);
    st.fx.step(dt);
    setAloft(st.stage, o?.phase === 'flight' ? o.p : null);
    if (!o) {
      if (!st.drawn) return;
      st.drawn = false;
      airEye(st.stage, null);
      st.past.clear();
      for (const l of [st.jaws, st.ringlets, st.shells, st.glows, st.glints]) for (const h of l) h.setMatrix(HIDDEN);
      for (const m of st.mounts) for (const h of [m.foot, m.barrels]) h.setMatrix(HIDDEN);
      for (const m of st.mounts) m.gun = null;
      return;
    }
    st.drawn = true;
    st.clock += dt;
    if (!st.ready) readies(st);
    st.todo.splice(0, 3).forEach((f) => f());
    mounts(st, o, o.guns, dt);
    const p = o.p, eye = o.eye;
    airEye(st.stage, eye);
    let jaw = 0, small = 0, shell = 0, glow = 0;
    for (const r of o.flak.rounds) {
      const k = Math.min(1, r.t / r.bursts), left = r.bursts - r.t;
      // The ring: wide, then closing, faster as it nears; it beats the quicker the nearer.
      const beat = 1 + (0.05 + 0.13 * k * k) * Math.max(0, Math.sin(st.clock * RING.beats * (1.4 + 3.2 * k) * 2)), opens = Math.min(1, r.t / 0.13);
      const off = Math.hypot(r.bx - eye[0], r.by - eye[1], r.bz - eye[2]), wide = Math.max(RING.least, Math.min(5, off * (RING.to + (RING.from - RING.to) * (1 - k ** 1.25)))) * beat * opens;
      const h = r.i === 0 ? st.jaws[jaw++] : st.ringlets[small++];
      // (The small ones only once the great one has closed off them, so that the way between is seen.)
      if (h) faces(st, h, r.bx, r.by, r.bz, eye, r.i === 0 ? wide : wide * RING.small * Math.max(0, Math.min(1, (k - 0.32) / 0.14)), r.i === 0 ? 1.9 * k * k : -1.2 * k);
      const at = mouth(st, r), dx = r.bx - at[0], dy = r.by - at[1], dz = r.bz - at[2], l = Math.hypot(dx, dy, dz) || 1, yaw = Math.atan2(dx, dz), up = Math.atan2(dy, Math.hypot(dx, dz));
      if (r.t < r.fires) {
        if (r.i > 0) continue;
        // Laid: it glints, and glows toward where it will shoot, the stronger the sooner.
        const soon = 1 - (r.fires - r.t) / r.fires, star = st.glints[glow], g = st.glows[glow++];
        if (star) faces(st, star, at[0], at[1], at[2], eye, (0.9 + 1.7 * Math.sin(Math.min(1, r.t / 0.22) * Math.PI * 0.5) * (0.75 + 0.25 * Math.sin(st.clock * 34))) * (0.7 + 0.6 * soon), st.clock * 1.4);
        if (g) {
          const m = fly(at[0], at[1], at[2], yaw, up, 0, 1, st.m), w = GLOW.wide * (0.45 + 0.55 * soon) * (0.88 + 0.12 * Math.sin(st.clock * 41)), long = Math.min(GLOW.most, l * GLOW.share) * (0.5 + 0.5 * soon);
          for (let c = 0; c < 3; c++) {
            m[c]! *= w;
            m[4 + c]! *= w;
            m[8 + c]! *= long;
          }
          g.setMatrix(m);
        }
        continue;
      }
      // Fired: up at the ring, in time with it.
      if (r.n > st.fired) {
        st.fired = r.n;
        starAt(st.fx, at[0], at[1], at[2], 1.5);
        const mount = st.mounts.find((q) => q.gun === r.gun);
        if (mount) mount.kick = 1;
        if (r.i < 3) soundAt(st.stage, r.crew === 'small' ? 'swivel' : 'cannon', { x: at[0], y: at[1], z: at[2] }, { gain: r.i ? 0.55 : 0.95, rate: 1.25 + 0.1 * r.i });
      }
      const u = Math.min(1, (r.t - r.fires) / Math.max(0.05, r.bursts - r.fires)), x = at[0] + dx * u, y = at[1] + dy * u, z = at[2] + dz * u, s = st.shells[shell++];
      s?.setMatrix(fly(x, y, z, yaw, up, 0, (0.75 + 0.35 * u) * Math.min(1, Math.hypot(x - eye[0], y - eye[1], z - eye[2]) / 7), st.m));
      if (left < 0.2 && !st.past.has(r.n) && Math.hypot(x - p.x, y - p.y, z - p.z) < 6) {
        st.past.add(r.n);
        soundAt(st.stage, 'ball-past', { x, y, z }, { gain: 0.8, rate: 1.3 });
      }
    }
    for (let i = jaw; i < st.jaws.length; i++) st.jaws[i]!.setMatrix(HIDDEN);
    for (let i = small; i < st.ringlets.length; i++) st.ringlets[i]!.setMatrix(HIDDEN);
    for (let i = shell; i < st.shells.length; i++) st.shells[i]!.setMatrix(HIDDEN);
    for (let i = glow; i < st.glows.length; i++) for (const h of [st.glows[i]!, st.glints[i]]) h?.setMatrix(HIDDEN);
    for (const b of o.flak.bursts) {
      if (b.n <= st.burst && st.burst - b.n < 200 && b.t > dt) continue;
      if (b.t > dt * 1.5) continue;
      st.burst = Math.max(st.burst, b.n);
      airBurst(st.stage, b.x, Math.max(SEA_Y + 0.4, b.y), b.z, 1);
      soundAt(st.stage, 'blast', { x: b.x, y: b.y, z: b.z }, { gain: 0.45 + 0.6 * b.felt, rate: 1.5 + 0.25 * rand(b.n, 'flak') });
      if (b.felt > 0.62) soundAt(st.stage, 'snap', null, { gain: 0.5 * b.felt, rate: 1.2 });
      for (let i = 0; i < 6; i++) {
        const a = rand(b.n, 'a', i) * Math.PI * 2, e = Math.asin(rand(b.n, 'e', i) * 1.7 - 0.85), v = 9 + 7 * rand(b.n, 'v', i), vx = Math.sin(a) * Math.cos(e) * v, vy = Math.sin(e) * v, vz = Math.cos(a) * Math.cos(e) * v, life = 0.5 + 0.25 * rand(b.n, 'l', i);
        st.fx.play('flak-shard', shardMesh, life, (t, m) => {
          const s = t * life, way = 1 - 0.35 * t, dy = vy - 9 * s;
          const x = b.x + vx * s * way, y = b.y + vy * s * way - 4.5 * s * s, z = b.z + vz * s * way;
          fly(x, y, z, Math.atan2(vx, vz), Math.atan2(dy, Math.hypot(vx, vz)), 0, 1.4 * (1 - t * t) * Math.min(1, Math.hypot(x - o.eye[0], y - o.eye[1], z - o.eye[2]) / 8), m);
        });
      }
    }
  },
  dispose(st) {
    setAloft(st.stage, null);
    st.fx.release();
    for (const h of [...st.jaws, ...st.ringlets, ...st.shells, ...st.glows, ...st.glints, ...st.mounts.flatMap((m) => [m.foot, m.barrels])]) h.release();
  },
});
