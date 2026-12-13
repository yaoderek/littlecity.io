// A plain lighthouse while its price is being paid (Lighthouses 05): the contested look.
//
// Dead, a lighthouse is the finds' dark tower with gulls on its gallery; lit, their warm one with its fire and
// beam (src/life/lights/finds/finds.system.ts). Between the two, from the first boatload set down at its foot
// until it is relit, this draws that someone is at work there: lanterns lit on posts about its foot, a watch
// fire with a thin wisp of smoke, and what has been carried up standing on a working stage of planks on the side of its
// landing, where it counts by eye whatever the rock does: each cask of oil in a row, each boatload of blocks a
// course laid on the last (./price.ts `footLay`).
// Everything is drawn bigger than life (`FOOT`), so from 20 columns two casks are still two.
//
// It is also the slot's screen half (./slot.ts): every lighthouse in sight is told to its own drawing when it
// has one (`drawLighthouse`), and for that number this draws nothing. What has been given is read once from
// the save (`chain.given`) and kept up by the rules' `carried`; nothing here is saved.
// The smoke is the game's soft wash (the MIST pattern, as a chimney's), told of over the mist so it shows from
// the helm at 20 columns by day and by night (the overlay's own word for it: param c = -2, surface.ts).
// It is a thin wisp (Lighthouses 06): a third of a column wide at the fire, never higher than the tower's lamp.
// Caps: 12 casks and 8 courses drawn at one foot, 3 lanterns, 9 soft puffs in the one wisp of smoke.

import { CELL_H } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { findsOf } from '@/life/lights/finds/finds';
import { groundY } from '@/life/lights/paths';
import { seaOf } from '@/life/lights/sea/show';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { blockCourseMesh, caskMesh, footLanternMesh, lanternGlowMesh, stageDeckMesh, stagePostMesh, stageSmokeMesh } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { FOOT, footLay, type Paid } from './price';
import { drawingOf, type LighthouseDrawing, type LighthouseSeen, tell } from './slot';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** Seconds between looks at the chain (a change in the rules is looked at at once). */
const LOOK = 0.5;
/** The lights at the foot, drawn to be seen from 20 columns: a lantern's light and the watch fire's (times the glow mesh's size). */
const GLOW = { lantern: 1.8, fire: 2.4 } as const;
/**
 * The watch fire's smoke, a thin warm wisp: its puffs (long and narrow and lying well over one another, so it
 * is one thread and never a line of dots or rings), how wide one is as it leaves the fire and at the top
 * (columns), how many times taller than wide, how high it rises (its top fades out under the height of the
 * tower's lamp), how far it draws away from the tower and leans with the wind, how long a puff lives (slow: it
 * drifts, it does not climb), and how thick the wash is laid.
 */
const SMOKE = { puffs: 9, low: 0.3, high: 0.75, tall: 2.6, rise: 2.5, away: 0.45, lean: 0.6, seconds: 24, strong: 0.34 } as const;
/** How thick a puff is through its life: coming on softly, thinning away over its upper half. */
const thick = (a: number): number => {
  const k = Math.max(0, Math.min(1, (a - 0.4) / 0.6));
  return Math.min(1, a / 0.12) * (1 - k * k * (3 - 2 * k));
};

/** One wisp of watch smoke: its puffs, each with how far through its life it is. */
export type Wisp = { h: InstanceHandle; age: number; turn: number }[];

/** A wisp's puffs, not yet shown (`driftWisp` places them each frame; release each `h` to take it away). */
export function spawnWisp(stage: LifeStage): Wisp {
  const puffs: Wisp = [];
  for (let i = 0; i < SMOKE.puffs; i++) puffs.push({ h: stage.spawnMesh(stageSmokeMesh(), HIDDEN), age: i / SMOKE.puffs, turn: i * 1.7 });
  return puffs;
}

/**
 * The wisp a frame on: rising from the fire at `at`, drawing a little `away` from the tower and leaning with
 * the wind (`wind`: the way it blows); each puff widens and thins as it rises.
 */
export function driftWisp(puffs: Wisp, at: { x: number; y: number; z: number }, away: { x: number; z: number }, wind: { dirX: number; dirZ: number }, dt: number): void {
  const ox = away.x * SMOKE.away + wind.dirX * SMOKE.lean, oz = away.z * SMOKE.away + wind.dirZ * SMOKE.lean;
  for (const q of puffs) {
    q.age = (q.age + dt / SMOKE.seconds) % 1;
    const a = q.age, up = easeOut(a);
    const sz = SMOKE.low + (SMOKE.high - SMOKE.low) * up;
    q.h.setMatrix(place(at.x + ox * a * a, at.y + 0.45 + SMOKE.rise * (0.5 * a + 0.5 * up), at.z + oz * a * a, q.turn, sz, sz * SMOKE.tall, sz, M));
    q.h.setParams(SMOKE.strong * thick(a), q.turn, -2);
  }
}
/** How near (columns) a landing's steps must lie to be this tower's. */
const STEPS = 10;

/** What is drawn at one plain lighthouse's foot. */
interface Standing {
  things: InstanceHandle[];
  glows: { h: InstanceHandle; x: number; y: number; z: number; size: number; phase: number }[];
  puffs: Wisp;
  fire: { x: number; y: number; z: number };
  /** The way the smoke draws: along the stage, away from the tower. */
  away: { x: number; z: number };
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  empire: Empire | null;
  offs: (() => void)[];
  given: Record<string, Paid>;
  /** What each number was last drawn (or told) as. */
  told: Map<number, string>;
  plain: Map<number, Standing>;
  own: Map<number, LighthouseDrawing>;
  again: number;
}

function clear(st: State, n: number): void {
  const s = st.plain.get(n);
  if (!s) return;
  for (const h of [...s.things, ...s.glows.map((g) => g.h), ...s.puffs.map((p) => p.h)]) h.release();
  st.plain.delete(n);
}

/** The plain contested look at one foot (nothing while it is dead, lit or out of sight). */
function drawPlain(st: State, seen: LighthouseSeen | null, n: number): void {
  clear(st, n);
  const shape = st.shape;
  if (!seen || seen.state !== 'contested' || !shape) return;
  const { foot } = seen;
  const lay = footLay(foot.x, foot.z, seen.front, { oil: Math.min(12, seen.given.oil ?? 0), blocks: Math.min(80, seen.given.blocks ?? 0) });
  const s: Standing = { things: [], glows: [], puffs: [], fire: { x: foot.x, y: foot.y, z: foot.z }, away: { x: Math.cos(seen.front), z: -Math.sin(seen.front) } };
  // The stage is level with the tower's foot (lifted over a rock that stands higher under its middle), on legs
  // down to whatever lies under each corner: the rock is seldom flat, and what is carried must stand in sight.
  const g = lay.stage, y = Math.max(foot.y, groundY(shape, g.x, g.z)) + 0.1;
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
  s.things.push(st.stage.spawnMesh(stageDeckMesh(), place(g.x, y, g.z, g.yaw, g.wide, 1, g.deep, M)));
  for (const side of [-1, 1]) for (const out of [-1, 1]) {
    const px = g.x + fz * side * (g.wide / 2 - 0.08) + fx * out * (g.deep / 2 - 0.08), pz = g.z - fx * side * (g.wide / 2 - 0.08) + fz * out * (g.deep / 2 - 0.08);
    const drop = y - 0.12 - groundY(shape, px, pz);
    if (drop > 0.05) s.things.push(st.stage.spawnMesh(stagePostMesh(), place(px, y - 0.12, pz, g.yaw, 1, drop + 0.15, 1, M)));
  }
  for (const c of lay.casks) s.things.push(st.stage.spawnMesh(caskMesh(), place(c.x, y, c.z, c.yaw, FOOT.cask, FOOT.cask, FOOT.cask, M)));
  for (const c of lay.courses) s.things.push(st.stage.spawnMesh(blockCourseMesh(c.up % 2 === 1), place(c.x, y + c.up * 0.29 * FOOT.course, c.z, c.yaw, FOOT.course, FOOT.course, FOOT.course, M)));
  lay.lanterns.forEach((l, i) => {
    // The two on the stage stand on its planks; the one behind the tower on the ground there (none when that is water).
    let p = { x: l.x, y, z: l.z };
    if (i >= 2) {
      const gy = groundY(shape, l.x, l.z);
      if (gy < CELL_H * 0.99) return;
      p = { x: l.x, y: gy, z: l.z };
    }
    const k = FOOT.lantern;
    s.things.push(st.stage.spawnMesh(footLanternMesh(), place(p.x, p.y, p.z, l.yaw, k, k, k, M)));
    // Its light hangs in the frame at the bracket's end (the mesh's +X, turned by its yaw).
    const at = { x: p.x + Math.cos(l.yaw) * 0.2 * k, y: p.y + 0.73 * k, z: p.z - Math.sin(l.yaw) * 0.2 * k };
    s.glows.push({ h: st.stage.spawnMesh(lanternGlowMesh(), HIDDEN), ...at, size: k * GLOW.lantern, phase: i * 2.1 });
  });
  s.fire = { x: lay.fire.x, y, z: lay.fire.z };
  s.glows.push({ h: st.stage.spawnMesh(lanternGlowMesh(), HIDDEN), x: s.fire.x, y, z: s.fire.z, size: GLOW.fire, phase: 0.7 });
  s.puffs = spawnWisp(st.stage);
  st.plain.set(n, s);
}

/** A lighthouse's foot and its front: the side of its landing (the steps nearest it); with none in sight, the side of her berth. */
function footOf(st: State, shape: ShapePlan, l: { x: number; z: number }): Pick<LighthouseSeen, 'foot' | 'front'> {
  const foot = { x: Math.floor(l.x) + 0.5, y: Math.max(CELL_H, groundY(shape, l.x, l.z)), z: Math.floor(l.z) + 0.5 };
  let to: { x: number; z: number } | null = null, best = STEPS;
  for (const p of seaOf(st.stage)?.steps ?? []) {
    const d = Math.hypot(p.x - foot.x, p.z - foot.z);
    if (d < best) [best, to] = [d, p];
  }
  to ??= seaOf(st.stage)?.voyage.berth ?? null;
  return { foot, front: to ? Math.atan2(to.x - foot.x, to.z - foot.z) : 0 };
}

const states = new WeakMap<LifeStage, State>();

/**
 * Where the rower stands to set down what he carries up to the lighthouse `id` (the sea's boat.system.ts walks
 * him there): on dry ground beside its working stage: the first side whose ground lies within a step of the planks' height
 * (the tower's side first, in plain sight), or failing that the side whose ground lies nearest it.
 * Null when it is none of the chain or nothing is known of the ground yet (he goes to the tower's foot).
 */
export function setDownAt(stage: LifeStage, id: string): { x: number; z: number } | null {
  const st = states.get(stage), shape = st?.shape;
  const l = st?.empire?.lighthouses().find((q) => q.id === id);
  if (!st || !shape || !l) return null;
  const { foot, front } = footOf(st, shape, l);
  const g = footLay(foot.x, foot.z, front, { oil: Math.min(12, st.given[id]?.oil ?? 0), blocks: Math.min(80, st.given[id]?.blocks ?? 0) }).stage;
  const y = Math.max(foot.y, groundY(shape, g.x, g.z)) + 0.1;
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
  // The tower's side first, then each end, then the seaward side.
  let best: { x: number; z: number } | null = null, miss = Infinity;
  for (const [out, side] of [[-(g.deep / 2 + 0.3), 0], [0, -(g.wide / 2 + 0.3)], [0, g.wide / 2 + 0.3], [g.deep / 2 + 0.3, 0]] as const) {
    const x = g.x + fx * out + fz * side, z = g.z + fz * out - fx * side;
    const gy = groundY(shape, x, z);
    const off = Math.abs(gy - y);
    if (gy < CELL_H * 0.99) continue;
    if (off < 0.8) return { x, z };
    if (off < miss - 0.05) [best, miss] = [{ x, z }, off];
  }
  return best;
}

/** Every lighthouse of the chain, told to whoever draws it, when anything of it has changed. */
function look(st: State): void {
  const e = st.empire, host = findsOf(st.stage), shape = st.shape;
  if (!e || !host || !shape) return;
  for (const l of e.lighthouses()) {
    const claim = drawingOf(l.n);
    let seen: LighthouseSeen | null = null;
    if (host.rules.status(l.id).found) seen = { n: l.n, id: l.id, state: l.state, given: { ...(st.given[l.id] ?? {}) }, owed: { ...(e.owed(l.id) ?? {}) }, ...footOf(st, shape, l) };
    // Its own drawing speaks for its number and the plain one steps aside there (./slot.ts `tell`); else the plain one.
    if (claim) st.own.set(l.n, claim);
    else st.own.delete(l.n);
    tell(st.told, l.n, seen, st.stage, (s) => drawPlain(st, s, l.n));
  }
}

function listen(st: State, e: Empire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  st.given = {};
  st.told.clear();
  st.again = 0;
  if (!e) return;
  // What stood there when the game was opened: the save's own record (an old save has none).
  const saved = (e.snapshot() as { chain?: { given?: Record<string, Paid> } }).chain?.given;
  if (saved && typeof saved === 'object') for (const [id, g] of Object.entries(saved)) st.given[id] = { ...g };
  st.offs.push(
    e.on('carried', (p) => {
      (st.given[p.id] ??= {})[p.what] = p.given;
      st.again = 0;
    }),
    e.on('relit', () => (st.again = 0)),
  );
}

export default defineSystem<State>({
  id: 'lights.lighthouses.plain',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, empire: null, offs: [], given: {}, told: new Map(), plain: new Map(), own: new Map(), again: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.again = 0;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) listen(st, e);
    if (!e) return;
    if ((st.again -= dt) <= 0) {
      st.again = LOOK;
      look(st);
    }
    const seconds = signals.time.seconds;
    for (const s of st.plain.values()) {
      // The lanterns' lights waver a little; the watch fire's more.
      for (const g of s.glows) {
        const k = g.size * (1 + 0.07 * Math.sin(seconds * 7 + g.phase) + 0.04 * Math.sin(seconds * 13.1 + g.phase * 2));
        g.h.setMatrix(place(g.x, g.y, g.z, seconds * 0.3 + g.phase, k, k, k, M));
        g.h.setParams(1);
      }
      // A thin wisp from the watch fire, drifting up and leaning with the wind.
      driftWisp(s.puffs, s.fire, s.away, signals.wind(s.fire.x, s.fire.z), dt);
    }
  },
  dispose(st) {
    states.delete(st.stage);
    for (const off of st.offs) off();
    for (const n of [...st.plain.keys()]) clear(st, n);
    for (const d of st.own.values()) d.show(null, st.stage);
    st.own.clear();
  },
});
