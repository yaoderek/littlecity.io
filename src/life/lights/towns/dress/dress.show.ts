// The small things of the composed towns, as they are seen (World 21): the nets, racks, crane and boats their recipes name
// (./things.ts), one still mesh a place; the shepherd's flock; the smokehouse's smoke; and at dusk the lamps' light on
// the quay and lying on the water. Drawn while her boat is within SHOW columns, let go past HIDE. A thing whose ground or
// quay was blown from under it is gone with it. Owner: World.

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { hash, rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import { driftWisp, spawnWisp, type Wisp } from '@/life/lights/lighthouses/wisp';
import { useWarmLight } from '@/render/warmlight';
import type { ShapePlan } from '@/resolve/plan';
import { ruinStage } from '@/world/damage';
import { laidPoint, nearPlace, type LaidAt, type NearPlace, type NearThing } from '@/world/big/near-places';
import { empireOf } from '../../empire';
import { seaOf } from '../../sea/show';
import { lampGlowMesh } from '@/parts/lights/lighthouse';
import { facingCamera, MeshPool, rough } from '../../view';
import { Walker } from '../../walker';
import { townsOf } from '../show';
import { gleamMesh, sheepMesh, thingsMesh } from './things';

/** Columns from her boat within which a town's things are drawn, and past which they are let go; within which its lamps light the page. */
const SHOW = 120, HIDE = 150, GLOW = 80;
/** Seconds between two looks at where she is. */
const LOOK = 0.4;
/** The lamps: how dark it is when the first is lit and when all are, how bright their light lies on the water, how strong it is on the walls, how wide a lantern's glow is and how strong. */
const LAMPS = { from: 0.28, full: 0.62, water: 0.62, walls: 0.62, halo: 0.95, round: 0.6 } as const;
/** A sheep: how far it strays (columns), the seconds between its walks and how long one takes. */
const SHEEP = { stray: 0.8, every: 11, walk: 2.6 } as const;

interface Sheep {
  h: InstanceHandle;
  x: number;
  y: number;
  z: number;
  seed: number;
  step: number;
}
interface Dressed {
  at: LaidAt;
  of: NearPlace;
  /** Which of its things stand, as last drawn. */
  stand: string;
  still: InstanceHandle | null;
  gleam: InstanceHandle | null;
  sheep: Sheep[];
  shepherd: Walker | null;
  /** Its quay lamps' lanterns (world units), for the glow round each. */
  lamps: { x: number; y: number; z: number }[];
  wisps: { w: Wisp; x: number; y: number; z: number }[];
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  /** The town's things need looking at again (the world changed). */
  stale: boolean;
  out: Map<string, Dressed[]>;
  in: number;
  lit: number;
  /** The town whose lamps light the page. */
  by: string | null;
  halos: MeshPool;
  m: Mat4;
}

/** How high a column stands: its ground, and what is laid on it of stone or boards (levels). */
function levelOf(height: number, has: (y: number) => boolean): number {
  let y = height;
  while (y < height + 3 && has(y)) y++;
  return y;
}
const FLOORS = new Set(['marble', 'dock', 'arch']);

/** What a recipe says a thing stands on (a level; 0: the water). */
function toldLevel(p: NearPlace, t: { x: number; z: number }): number {
  const x = Math.floor(t.x), z = Math.floor(t.z);
  const on = floorsOf(p);
  return levelOf(p.height[x + z * p.across] ?? 0, (y) => on.has(key(x, y, z)));
}
const floors = new WeakMap<NearPlace, Set<number>>();
function floorsOf(p: NearPlace): Set<number> {
  let s = floors.get(p);
  if (!s) floors.set(p, (s = new Set(p.blocks.filter(([, b]) => FLOORS.has(b.kind)).map(([c]) => c))));
  return s;
}

/** A thing where it stands in the world, or null: what it stood on is gone or broken. */
function standing(shape: ShapePlan, d: { at: LaidAt; of: NearPlace }, t: NearThing): (NearThing & { y: number }) | null {
  const told = toldLevel(d.of, t), p = laidPoint(d.at, t.x, t.z), x = Math.floor(p.x), z = Math.floor(p.z), { world, terrain } = shape;
  const size = Math.round(Math.sqrt(terrain.height.length));
  const now = levelOf(terrain.height[x + z * size] ?? 0, (y) => FLOORS.has(world.blocks.get(key(x, y, z))?.kind ?? ''));
  if (now !== told) return null;
  const under = told > 0 ? world.blocks.get(key(x, told - 1, z)) : undefined;
  if (under && ruinStage(under.ruin) >= 2) return null;
  return { ...t, ...p, y: told > 0 ? told * CELL_H : SEA_Y, yaw: (t.yaw ?? 0) - (d.at.turn * Math.PI) / 2 };
}

const STILL = place(0, 0, 0);

function redraw(st: State, d: Dressed): void {
  const shape = st.shape!;
  const up = (d.of.things ?? []).map((t) => standing(shape, d, t)), sig = up.map((t) => (t ? 1 : 0)).join('');
  if (sig === d.stand) return;
  d.stand = sig;
  d.still?.release();
  const now = up.filter((t) => t !== null);
  d.still = now.length ? st.stage.spawnMesh(thingsMesh(now), STILL) : null;
  d.lamps = now.filter((t) => t.kind === 'lamp').map((t) => ({ x: t.x, y: t.y + 1.16, z: t.z }));
  for (const q of d.wisps) for (const p of q.w) p.h.release();
  d.wisps = now.filter((t) => t.kind === 'smokehouse').map((t) => ({ w: spawnWisp(st.stage), x: t.x, y: t.y + 1.85, z: t.z }));
}

function dress(st: State, at: LaidAt): Dressed {
  const of = nearPlace(at.kind);
  const d: Dressed = { at, of, stand: '-', still: null, gleam: null, sheep: [], shepherd: null, lamps: [], wisps: [] };
  (of.flock ?? []).forEach(([fx, fz], i) => {
    const p = laidPoint(at, fx, fz), y = toldLevel(of, { x: fx, z: fz }) * CELL_H;
    d.sheep.push({ h: st.stage.spawnMesh(sheepMesh(), place(p.x, y, p.z, i * 2.4)), ...p, y, seed: hash(at.x, at.z, i), step: -1 });
  });
  if (of.shepherd) {
    const p = laidPoint(at, of.shepherd.x, of.shepherd.z), look = laidPoint(at, of.shepherd.x, of.shepherd.z - 1);
    d.shepherd = new Walker(st.stage, 0x5e9d, 71);
    d.shepherd.still = 'stand';
    d.shepherd.at({ ...p, y: toldLevel(of, of.shepherd) * CELL_H }, Math.atan2(look.x - p.x, look.z - p.z));
  }
  if (of.gleams?.length) {
    const o = laidPoint(at, 0, 0);
    d.gleam = st.stage.spawnMesh(gleamMesh(of.gleams), place(o.x, SEA_Y + 0.05, o.z, (-at.turn * Math.PI) / 2));
    d.gleam.setVisible(false);
  }
  return d;
}

function undress(d: Dressed): void {
  d.still?.release();
  d.gleam?.release();
  d.shepherd?.release();
  for (const s of d.sheep) s.h.release();
  for (const q of d.wisps) for (const p of q.w) p.h.release();
}

/** The flock at a moment: each stands grazing, and now and then walks a little way in short hops. */
function graze(st: State, d: Dressed, seconds: number): void {
  for (const s of d.sheep) {
    const t = seconds + rand(s.seed, 'phase') * SHEEP.every, n = Math.floor(t / SHEEP.every), into = Math.min(1, (t - n * SHEEP.every) / SHEEP.walk);
    const now = into >= 1 ? n * 2 + 1 : -1;
    // (Standing still it costs nothing.)
    if (now === s.step && now !== -1) continue;
    s.step = now;
    const spot = (k: number): [number, number] => {
      const a = rand(s.seed, 'a', k) * Math.PI * 2, r = rand(s.seed, 'r', k) * SHEEP.stray;
      return [s.x + Math.cos(a) * r, s.z + Math.sin(a) * r];
    };
    const [x0, z0] = spot(n - 1), [x1, z1] = spot(n);
    s.h.setMatrix(place(x0 + (x1 - x0) * into, s.y + (into < 1 ? 0.05 * Math.abs(Math.sin(into * Math.PI * 6)) : 0), z0 + (z1 - z0) * into, Math.atan2(x1 - x0, z1 - z0), 1, 1, 1, st.m));
  }
}

export default defineSystem<State>({
  id: 'lights.towns.dress',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, shape: null, stale: false, out: new Map(), in: 0, lit: -1, by: null, halos: new MeshPool(ctx.stage), m: new Array<number>(16).fill(0) }),
  sync(st, next) {
    if (st.shape?.world !== next.shape.world) st.stale = true;
    st.shape = next.shape;
  },
  update(st, dt, signals, ctx) {
    if (!st.shape || !empireOf(ctx.stage)) return;
    if ((st.in -= dt) <= 0) {
      st.in = LOOK;
      const boat = seaOf(st.stage)?.voyage?.boat;
      let least = GLOW, by: string | null = null;
      for (const t of townsOf(st.stage)?.towns ?? []) {
        if (!t.laid) continue;
        const far = boat ? Math.hypot(t.x - boat.x, t.z - boat.z) : 0, had = st.out.get(t.id);
        if (far < SHOW && !had) {
          st.out.set(t.id, t.laid.map((at) => dress(st, at)));
          st.stale = true;
          st.lit = -1;
        } else if (far > HIDE && had) {
          had.forEach(undress);
          st.out.delete(t.id);
        }
        if (far < least) [least, by] = [far, t.id];
      }
      if (by !== st.by) [st.by, st.lit] = [by, -1];
    }
    if (st.stale) {
      st.stale = false;
      for (const all of st.out.values()) for (const d of all) redraw(st, d);
    }
    const seconds = signals.time.seconds;
    const k = Math.max(0, Math.min(1, (1 - signals.time.light - LAMPS.from) / (LAMPS.full - LAMPS.from))), lit = Math.round(k * k * (3 - 2 * k) * 100) / 100;
    for (const all of st.out.values()) for (const d of all) {
      graze(st, d, seconds);
      d.shepherd?.update(dt);
      for (const q of d.wisps) driftWisp(q.w, q, { x: 0.4, z: 0.2 }, signals.wind(q.x, q.z), dt);
      if (lit !== st.lit && d.gleam) {
        d.gleam.setVisible(lit > 0 && !rough());
        d.gleam.setParams(LAMPS.water * lit, 0, -2);
      }
    }
    // The glow round each lantern, turned to the eye (those of the town she is by).
    if (st.halos.live || lit > 0) {
      st.halos.begin();
      if (lit > 0 && st.by && !rough()) for (const d of st.out.get(st.by) ?? []) for (const l of d.lamps) st.halos.draw('halo', lampGlowMesh, facingCamera(l.x, l.y, l.z, LAMPS.halo, st.m as number[])).setParams(LAMPS.round * lit, 0, -2);
      st.halos.end();
    }
    if (lit === st.lit) return;
    st.lit = lit;
    const main = st.by ? st.out.get(st.by)?.[0] : undefined, g = main?.of.glow;
    const p = g ? laidPoint(main!.at, g.x, g.z) : null;
    useWarmLight(2, g && p && lit > 0 ? { x: p.x, y: g.y, z: p.z, reach: g.reach, strength: LAMPS.walls * lit } : null);
  },
  dispose(st) {
    for (const all of st.out.values()) all.forEach(undress);
    st.out.clear();
    st.halos.release();
    if (st.by) useWarmLight(2, null);
  },
});
