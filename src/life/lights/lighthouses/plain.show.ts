// A plain lighthouse while its price is being paid (Lighthouses 05): the contested look.
//
// Dead, a lighthouse is the finds' dark tower with gulls on its gallery; lit, their warm one with its fire and
// beam (src/life/lights/finds/finds.system.ts). Between the two, from the first boatload set down at its foot
// until it is relit, this draws that someone is at work there: lanterns lit on posts about its foot, a watch
// fire with a thin smoke, and what has been carried up standing on a working stage of planks on the side of its
// landing, where it counts by eye whatever the rock does: each cask of oil in a row, each boatload of blocks a
// course laid on the last (./price.ts `footLay`).
// Everything is drawn bigger than life (`FOOT`), so from 20 columns two casks are still two.
//
// It is also the slot's screen half (./slot.ts): every lighthouse in sight is told to its own drawing when it
// has one (`drawLighthouse`), and for that number this draws nothing. What has been given is read once from
// the save (`chain.given`) and kept up by the rules' `carried`; nothing here is saved.
// Caps: 12 casks and 8 courses drawn at one foot, 3 lanterns, 9 puffs of smoke.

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
import { Twos } from '@/life/motion/twos';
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
/** The watch fire's thin smoke: its puffs, how big one starts (columns), how high it rises, how far it draws away from the tower and leans with the wind, how long a puff lives, how thick. */
const SMOKE = { puffs: 9, size: 0.5, rise: 5.6, away: 2, lean: 1.2, seconds: 10 } as const;
/** A puff's size through its life: quickly there, dwindling to nothing as it rises (a drawn puff does not fade, it grows small). */
const thin = (a: number): number => Math.min(1, a / 0.1) * (1 - 0.85 * a * a);
/** How near (columns) a landing's steps must lie to be this tower's. */
const STEPS = 10;

/** What is drawn at one plain lighthouse's foot. */
interface Standing {
  things: InstanceHandle[];
  glows: { h: InstanceHandle; x: number; y: number; z: number; size: number; phase: number }[];
  puffs: { h: InstanceHandle; age: number; turn: number }[];
  fire: { x: number; y: number; z: number };
  /** The way the smoke draws: along the stage, away from the tower. */
  away: { x: number; z: number };
  twos: Twos;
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
  const s: Standing = { things: [], glows: [], puffs: [], fire: { x: foot.x, y: foot.y, z: foot.z }, away: { x: Math.cos(seen.front), z: -Math.sin(seen.front) }, twos: new Twos(0.3) };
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
  for (let i = 0; i < SMOKE.puffs; i++) s.puffs.push({ h: st.stage.spawnMesh(stageSmokeMesh(i), HIDDEN), age: i / SMOKE.puffs, turn: i * 1.7 });
  st.plain.set(n, s);
}

/** Every lighthouse of the chain, told to whoever draws it, when anything of it has changed. */
function look(st: State): void {
  const e = st.empire, host = findsOf(st.stage), shape = st.shape;
  if (!e || !host || !shape) return;
  const steps = seaOf(st.stage)?.steps ?? [];
  for (const l of e.lighthouses()) {
    const claim = drawingOf(l.n);
    let seen: LighthouseSeen | null = null;
    if (host.rules.status(l.id).found) {
      const foot = { x: Math.floor(l.x) + 0.5, y: Math.max(CELL_H, groundY(shape, l.x, l.z)), z: Math.floor(l.z) + 0.5 };
      // Its front is the side of its landing (the steps nearest it); with none in sight, the side of her berth.
      let to: { x: number; z: number } | null = null, best = STEPS;
      for (const p of steps) {
        const d = Math.hypot(p.x - foot.x, p.z - foot.z);
        if (d < best) [best, to] = [d, p];
      }
      to ??= seaOf(st.stage)?.voyage.berth ?? null;
      const front = to ? Math.atan2(to.x - foot.x, to.z - foot.z) : 0;
      seen = { n: l.n, id: l.id, state: l.state, given: { ...(st.given[l.id] ?? {}) }, owed: { ...(e.owed(l.id) ?? {}) }, foot, front };
    }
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
  create: (ctx) => ({ stage: ctx.stage, shape: null, empire: null, offs: [], given: {}, told: new Map(), plain: new Map(), own: new Map(), again: 0 }),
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
      // A thin smoke from the watch fire, leaning with the wind.
      const step = s.twos.tick(dt);
      if (step > 0) {
        const w = signals.wind(s.fire.x, s.fire.z);
        for (const q of s.puffs) {
          q.age = (q.age + step / SMOKE.seconds) % 1;
          const a = q.age;
          const sz = SMOKE.size * thin(a);
          const ox = s.away.x * SMOKE.away + w.dirX * SMOKE.lean, oz = s.away.z * SMOKE.away + w.dirZ * SMOKE.lean;
          q.h.setMatrix(place(s.fire.x + ox * a, s.fire.y + 0.6 + SMOKE.rise * easeOut(a), s.fire.z + oz * a, q.turn + a, sz, sz * 0.85, sz, M));
        }
      }
    }
  },
  dispose(st) {
    for (const off of st.offs) off();
    for (const n of [...st.plain.keys()]) clear(st, n);
    for (const d of st.own.values()) d.show(null, st.stage);
    st.own.clear();
  },
});
