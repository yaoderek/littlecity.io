// The last battle as it is seen (Fighting 52): a gate of the wall or an outpost of the field coming down, and the horns. What it is and does: ./last-battle.rules.ts.
//
//   a gate   the leaf is cut into stones while it still stands (../../wonders/falling/stones.ts), its blocks are taken out as
//            the stones are drawn in their place, and all of it goes over, away from her and into the field, in one fall with
//            its dust and its water (../../lighthouses/fall). It never stands again: the way in is open as it falls.
//   outpost  the same: a mirror goes over whole, the broad works burst, one blast after another, and fall in.
//   again    what an old save says is down, and stands (the ring laid anew by a later version): taken out quietly.
//   a bar    the gate's own, once her guns count on it or it is hurt.

import { below, NO_CELL, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { rand } from '@/core/rand';
import { DARK_DAMAGE } from '@/style/damage';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { mischiefOf } from '@/life/mischief/director';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinStage } from '@/world/damage';
import { Falling } from '../../lighthouses/fall/falling';
import { tellDown } from '../../lighthouses/fall/falls';
import { landFrom } from '../../lighthouses/fall/land';
import { spareAlso } from '../../sea/missile/pilot';
import { soundAt } from '../../sound/hooks';
import { GATES, GENERATOR, MID, OUTPOSTS, placeOf } from '../../wonders/great-lighthouse.plan';
import { lumpsOf, type Mass } from '../../wonders/falling/stones';
import { Fx } from '../../sea/acts/gun.show';
import { addFoeBar } from '../bar/bar';
import { hitAt } from '../blast/hit';
import { lookingFrom } from '../sight';
import { gateFoe, leafOf } from './gate';
import lines from './last-battle.lines';
import lastBattle, { type LastBattle, type LastTold } from './last-battle.rules';
import { fieldFoe, hitsOfPost } from './last-field';
import { cellsOf, THINGS, thingOf, type Thing } from './things';

/** Seconds from the blocks going out to the fall, the longest it waits for them, from the fall to its dust rolling out, and how long its last dust and smoke are kept. */
const FALL = { crack: 0.12, most: 3, dust: 3.3, kept: 40 } as const;
/** Columns from where she looks within which a gate's fall is drawn, and its bar shown. */
const NEAR = 260, BAR = 62;
/** What she is this near is cut ready, one at a time; this far off, let go. */
const READY = { on: 60, off: 90 } as const;

interface Coming {
  of: Thing;
  fall: Falling;
  mass: Mass;
  cells: CellKey[];
  foot: { x: number; y: number; z: number; yaw: number };
  dir: readonly [number, number];
  /** ready: cut while she is near and it stands, so that it falls the moment it is broken. */
  phase: 'ready' | 'cut' | 'out' | 'down';
  t: number;
  gone: number;
  /** Its dust is rolling out. */
  rolled?: boolean;
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  told: WeakSet<LastTold>;
  coming: Coming[];
  /** Quiet work left to do, asked for again this many seconds from now. */
  again: number;
  fx: Fx;
  /** An outpost's own blasts to come. */
  bursts: { at: number; x: number; y: number; z: number; great: boolean }[];
  undo: (() => void)[];
  api: LastBattle | null;
}

/** It is broken: over it goes. */
function begin(st: State, g: Thing, from: { x: number; z: number } | undefined): void {
  const c = st.coming.find((q) => q.of === g) ?? cut(st, g);
  if (!c || !st.shape) return;
  // (Away from her: a gate into the field when she lies outside.)
  if (from && g.kind === 'gate') c.dir = Math.hypot(from.x - MID.x, from.z - MID.z) < Math.hypot(g.x - MID.x, g.z - MID.z) ? g.out : c.dir;
  else if (from) {
    const d = Math.hypot(g.x - from.x, g.z - from.z) || 1;
    c.dir = [(g.x - from.x) / d, (g.z - from.z) / d];
  }
  c.cells = cellsOf(st.shape.world, g.id);
  mischiefOf(st.stage).claim(c.cells);
  [c.phase, c.t] = ['cut', 0];
  const a = c.dir;
  c.fall.crack([-a[1], a[0]], g.wide * 0.9, g.foot + g.tall);
  if (g.kind === 'gate') return;
  // Its powder goes, here and there over it.
  const n = g.kind === 'mirror' ? 4 : 7;
  for (let i = 0; i < n; i++) st.bursts.push({ at: i * 0.17, x: g.x + (rand(i, g.id, 'x') - 0.5) * g.wide * 1.6, y: g.foot + g.tall * (g.kind === 'mirror' ? 0.15 + 0.25 * i : 0.4 + 0.7 * rand(i, g.id, 'y')), z: g.z + (rand(i, g.id, 'z') - 0.5) * g.wide * 1.6, great: i === 0 });
}
function cut(st: State, g: Thing): Coming | null {
  const shape = st.shape;
  if (!shape) return null;
  const cells = cellsOf(shape.world, g.id);
  if (!cells.length) return null;
  const own = new Set(cells), ids = [...new Set(cells.map((c) => shape.structureAt.get(c)).filter((id): id is StructureId => id !== undefined))];
  const dir = [-g.out[0], -g.out[1]] as const;
  const foot = { x: g.x, y: 0, z: g.z, yaw: 0 }, tall = g.foot + g.tall, step = 7;
  const stages = Array.from({ length: Math.ceil(tall / step) }, (_, i) => ({ name: `${i}`, y0: i * step, y1: (i + 1) * step, rings: 0, round: 0, r: 8, wall: 1 }));
  const mass: Mass = { stones: [], ids, cells: own, inside: DARK_DAMAGE.broken };
  const fall = new Falling(st.stage, lumpsOf(shape, [mass], [foot.x, 0, foot.z], g.bearing), { stages, scale: 1 }, foot, landFrom(shape, foot), g.bearing, () => {});
  const c: Coming = { of: g, fall, mass, cells, foot, dir, phase: 'ready', t: 0, gone: 0 };
  st.coming.push(c);
  return c;
}

const out = (shape: ShapePlan, cells: readonly CellKey[]): boolean => cells.every((c) => ruinStage(shape.world.blocks.get(c)?.ruin) === 3 || !shape.world.blocks.has(c));

/** One frame of its fall; false: it is over, and nothing of it is drawn any more. */
function step(st: State, c: Coming, dt: number): boolean {
  const f = c.fall, g = c.of, id = `wonder:${g.id}`;
  c.t += dt;
  f.step(dt, false);
  if (c.phase === 'cut' && f.cutUp) {
    f.show();
    mischiefOf(st.stage).liftOut(c.cells);
    [c.phase, c.t] = ['out', 0];
  } else if (c.phase === 'out') {
    if (out(st.shape!, c.cells)) c.gone += dt;
    if (c.gone > FALL.crack || c.t >= FALL.most) {
      // (A gate and a mirror go over; what is broader than it is tall falls in.)
      const over = g.kind === 'gate' || g.kind === 'mirror' || g.kind === 'generator';
      f.topple({ stones: c.mass.stones, at: g.foot, mid: [0, 0], r: over ? 1 : 0, drop: !over }, c.dir);
      [c.phase, c.t] = ['down', 0];
      if (g.kind === 'gate') soundAt(st.stage, 'horn', c.foot, { gain: 1.6, rate: 0.5 });
    }
  } else if (c.phase === 'down' && c.t > (g.kind === 'gate' ? FALL.dust : FALL.dust * (g.kind === 'mirror' ? 0.7 : 0.25)) && !c.rolled) {
    c.rolled = true;
    f.billow(g.kind === 'gate' ? 5 : 3.4);
  } else if (c.phase === 'down' && c.t > FALL.kept) {
    f.release();
    tellDown(st.stage, id, null);
    return false;
  }
  if (c.phase === 'down') tellDown(st.stage, id, { id, foot: c.foot, tall: g.foot + g.tall, broke: 0, dir: c.dir, since: f.since, middle: f.middle, shake: f.shake });
  return true;
}

export default defineSystem<State>({
  id: 'lights.fighting.last-battle',
  order: 47,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, told: new WeakSet(), coming: [], again: 0, fx: new Fx(ctx.stage), bursts: [], undo: [], api: null };
    // (A blast scorches a gate, a mirror or the foundry that stands, and takes nothing out of it.)
    let leaf: Set<CellKey> | null = null, of: ShapePlan | null = null;
    st.undo.push(spareAlso((cell) => {
      if (!st.api?.there || !st.shape) return false;
      if (of !== st.shape) {
        of = st.shape;
        leaf = new Set([...GATES, GENERATOR, ...OUTPOSTS.filter((o) => hitsOfPost(o) > 0)].filter((g) => !st.api!.broken(g.id)).flatMap((g) => cellsOf(of!.world, g.id)));
      }
      return leaf!.has(cell);
    }));
    st.undo.push(addFoeBar(ctx.stage, () => {
      const at = st.api?.on ? lookingFrom(st.stage) : null;
      if (!at) return null;
      const g = st.api!.gates().find((q) => !q.down && (q.open || q.taken > 0) && Math.hypot(leafOf(q.gate).x - at.x, leafOf(q.gate).z - at.z) <= BAR);
      const o = g ? undefined : OUTPOSTS.filter((q) => hitsOfPost(q) > 0 && !st.api!.broken(q.id) && st.api!.post(q.id).taken > 0 && Math.hypot(placeOf(q).x - at.x, placeOf(q).z - at.z) <= BAR).sort((a, b) => Math.hypot(placeOf(a).x - at.x, placeOf(a).z - at.z) - Math.hypot(placeOf(b).x - at.x, placeOf(b).z - at.z))[0];
      if (o) {
        const h = st.api!.post(o.id);
        return { id: 'last-post', ships: [{ id: fieldFoe(o), name: lines.line(o.kind === 'mirror' ? 'last-battle.mirror' : 'last-battle.foundry'), ...placeOf(o), left: h.of - h.taken, of: h.of, sunk: false }] };
      }
      const core = st.api!.post(GENERATOR.id), p = placeOf(GENERATOR);
      if (!g && core.taken > 0 && !st.api!.broken(GENERATOR.id) && Math.hypot(p.x - at.x, p.z - at.z) <= BAR) return { id: 'last-shield', ships: [{ id: 'last-shield-generator', name: lines.line('last-battle.generator'), ...p, left: core.of - core.taken, of: core.of, sunk: false }] };
      if (!g) return null;
      const l = leafOf(g.gate);
      return { id: 'last-gate', ships: [{ id: gateFoe(g.gate), name: lines.line('last-battle.bar'), x: l.x, z: l.z, left: g.of - g.taken, of: g.of, sunk: false }] };
    }));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage), api = e ? contentOf(e, lastBattle) : null;
    st.api = api;
    if (!api?.there || !st.shape) return;
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.lastBattle !== api) lc.lastBattle = api;
    if (lc) lc.lastFall = st.coming;
    const at = lookingFrom(st.stage);
    for (const t of api.told) {
      if (st.told.has(t)) continue;
      st.told.add(t);
      const g = thingOf(t.id);
      if ((t.what === 'gate' || t.what === 'post') && g && at && Math.hypot(g.x - at.x, g.z - at.z) < NEAR) begin(st, g, t.from);
      else if (t.what === 'out' && at) {
        // (From the wall over her.)
        soundAt(st.stage, 'horn', { x: at.x * 0.7 + MID.x * 0.3, z: at.z * 0.7 + MID.z * 0.3 }, { gain: 1.5, rate: t.id === 'iron' ? 0.55 : t.id === 'grey' ? 0.72 : 0.9 });
      }
    }
    for (const b of st.bursts) b.at -= dt;
    for (const b of st.bursts.filter((q) => q.at <= 0)) {
      hitAt(st.fx, st.stage, b.x, b.y, b.z, { kill: true });
      soundAt(st.stage, b.great ? 'blast-great' : 'missile-boom', b, { gain: b.great ? 1 : 0.7, rate: 0.9 + 0.3 * rand(b.x, b.z) });
    }
    st.bursts = st.bursts.filter((q) => q.at > 0);
    st.fx.step(dt);
    const far = (g: Thing): number => (at ? Math.hypot(g.x - at.x, g.z - at.z) : Infinity);
    if (!st.coming.some((c) => c.phase === 'ready' || c.phase === 'cut')) {
      // (The nearest that can come down now. One with guns is cut as its last one goes: the others are gone from it.)
      const g = THINGS.filter((q) => !api.broken(q.id) && (q.kind === 'gate' ? api.act > 2 || !q.id.startsWith('inner') : q.kind === 'generator' ? api.act > 2 : api.act > 1 && (q.kind === 'mirror' || q.kind === 'foundry')) && far(q) < READY.on).sort((a, b) => far(a) - far(b))[0];
      if (g) cut(st, g);
    }
    st.coming = st.coming.filter((c) => {
      if (c.phase !== 'ready' || far(c.of) < READY.off) return step(st, c, dt);
      c.fall.release();
      return false;
    });
    if ((st.again -= dt) > 0) return;
    st.again = 0.7;
    const left = api.again(), d = mischiefOf(st.stage);
    if (d.blowing) return;
    const cells = left.things.filter((id) => !st.coming.some((c) => c.of.id === id)).slice(0, 1).flatMap((id) => cellsOf(st.shape!.world, id));
    for (const g of left.guns.slice(0, 6)) {
      const under = below(g.cell);
      cells.push(g.cell, ...(under === NO_CELL ? [] : [under]));
    }
    if (cells.length) d.liftOut(cells);
  },
  dispose(st) {
    for (const c of st.coming) {
      c.fall.release();
      tellDown(st.stage, `wonder:${c.of.id}`, null);
    }
    st.coming = [];
    st.fx.release();
    for (const u of st.undo) u();
  },
});
