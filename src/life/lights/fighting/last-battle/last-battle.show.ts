// The last battle as it is seen (Fighting 52): a gate of the wall coming down, and the wall's horns. What it is and does: ./last-battle.rules.ts.
//
//   a gate   the leaf is cut into stones while it still stands (../../wonders/falling/stones.ts), its blocks are taken out as
//            the stones are drawn in their place, and all of it goes over, away from her and into the field, in one fall with
//            its dust and its water (../../lighthouses/fall). It never stands again: the way in is open as it falls.
//   again    what an old save says is down, and stands (the ring laid anew by a later version): taken out quietly.
//   a bar    the gate's own, once her guns count on it or it is hurt.

import { CELL_H, below, NO_CELL, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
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
import { MID, type Gate } from '../../wonders/great-lighthouse.plan';
import { lumpsOf, type Mass } from '../../wonders/falling/stones';
import { addFoeBar } from '../bar/bar';
import { lookingFrom } from '../sight';
import { gateFoe, leafCells, leafOf } from './gate';
import lines from './last-battle.lines';
import lastBattle, { OUTER_GATES, type LastBattle, type LastTold } from './last-battle.rules';

/** Seconds from the blocks going out to the fall, the longest it waits for them, from the fall to its dust rolling out, and how long its last dust and smoke are kept. */
const FALL = { crack: 0.12, most: 3, dust: 3.3, kept: 40 } as const;
/** Columns from where she looks within which a gate's fall is drawn, and its bar shown. */
const NEAR = 260, BAR = 62;
/** A gate she is this near is cut ready, one at a time; this far off, let go. */
const READY = { on: 75, off: 110 } as const;

interface Coming {
  gate: Gate;
  fall: Falling;
  mass: Mass;
  cells: CellKey[];
  foot: { x: number; y: number; z: number; yaw: number };
  dir: readonly [number, number];
  tall: number;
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
  undo: (() => void)[];
  api: LastBattle | null;
}

/** It is broken: over it goes. */
function begin(st: State, g: Gate, from: { x: number; z: number } | undefined): void {
  const c = st.coming.find((q) => q.gate === g) ?? cut(st, g);
  if (!c || !st.shape) return;
  // (Away from her: into the field when she lies outside.)
  if (from && Math.hypot(from.x - MID.x, from.z - MID.z) < g.leaf[0]) c.dir = leafOf(g).out;
  c.cells = leafCells(st.shape.world, g);
  mischiefOf(st.stage).claim(c.cells);
  [c.phase, c.t] = ['cut', 0];
  const a = c.dir;
  c.fall.crack([-a[1], a[0]], g.half * 0.9, c.tall);
}
function cut(st: State, g: Gate): Coming | null {
  const shape = st.shape;
  if (!shape) return null;
  const cells = leafCells(shape.world, g), l = leafOf(g);
  if (!cells.length) return null;
  const own = new Set(cells), ids = [...new Set(cells.map((c) => shape.structureAt.get(c)).filter((id): id is StructureId => id !== undefined))];
  const dir = [-l.out[0], -l.out[1]] as const;
  const foot = { x: l.x, y: 0, z: l.z, yaw: 0 }, tall = g.top * CELL_H, step = 7;
  const stages = Array.from({ length: Math.ceil(tall / step) }, (_, i) => ({ name: `${i}`, y0: i * step, y1: (i + 1) * step, rings: 0, round: 0, r: 8, wall: 1 }));
  const mass: Mass = { stones: [], ids, cells: own };
  const fall = new Falling(st.stage, lumpsOf(shape, [mass], [foot.x, 0, foot.z], g.bearing), { stages, scale: 1 }, foot, landFrom(shape, foot), g.bearing, () => {});
  const c: Coming = { gate: g, fall, mass, cells, foot, dir, tall, phase: 'ready', t: 0, gone: 0 };
  st.coming.push(c);
  return c;
}

const out = (shape: ShapePlan, cells: readonly CellKey[]): boolean => cells.every((c) => ruinStage(shape.world.blocks.get(c)?.ruin) === 3 || !shape.world.blocks.has(c));

/** One frame of a gate's fall; false: it is over, and nothing of it is drawn any more. */
function step(st: State, c: Coming, dt: number): boolean {
  const f = c.fall, id = `wonder:${c.gate.id}`;
  c.t += dt;
  f.step(dt, false);
  if (c.phase === 'cut' && f.cutUp) {
    f.show();
    mischiefOf(st.stage).liftOut(c.cells);
    [c.phase, c.t] = ['out', 0];
  } else if (c.phase === 'out') {
    if (out(st.shape!, c.cells)) c.gone += dt;
    if (c.gone > FALL.crack || c.t >= FALL.most) {
      f.topple({ stones: c.mass.stones, at: 0, mid: [0, 0], r: 1, drop: false }, c.dir);
      [c.phase, c.t] = ['down', 0];
      soundAt(st.stage, 'horn', c.foot, { gain: 1.6, rate: 0.5 });
    }
  } else if (c.phase === 'down' && c.t > FALL.dust && !c.rolled) {
    c.rolled = true;
    f.billow(5);
  } else if (c.phase === 'down' && c.t > FALL.kept) {
    f.release();
    tellDown(st.stage, id, null);
    return false;
  }
  if (c.phase === 'down') tellDown(st.stage, id, { id, foot: c.foot, tall: c.tall, broke: 0, dir: c.dir, since: f.since, middle: f.middle, shake: f.shake });
  return true;
}

export default defineSystem<State>({
  id: 'lights.fighting.last-battle',
  order: 47,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, told: new WeakSet(), coming: [], again: 0, undo: [], api: null };
    // (A blast scorches a gate that stands, and takes nothing out of it.)
    let leaf: Set<CellKey> | null = null, of: ShapePlan | null = null;
    st.undo.push(spareAlso((cell) => {
      if (!st.api?.there || !st.shape) return false;
      if (of !== st.shape) {
        of = st.shape;
        leaf = new Set(OUTER_GATES.filter((g) => !st.api!.broken(g.id)).flatMap((g) => leafCells(of!.world, g)));
      }
      return leaf!.has(cell);
    }));
    st.undo.push(addFoeBar(ctx.stage, () => {
      const at = st.api?.on ? lookingFrom(st.stage) : null;
      if (!at) return null;
      const g = st.api!.gates().find((q) => !q.down && (q.open || q.taken > 0) && Math.hypot(leafOf(q.gate).x - at.x, leafOf(q.gate).z - at.z) <= BAR);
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
      const g = OUTER_GATES.find((q) => q.id === t.id);
      if (t.what === 'gate' && g && at && Math.hypot(leafOf(g).x - at.x, leafOf(g).z - at.z) < NEAR) begin(st, g, t.from);
      else if (t.what === 'out' && at) {
        // (From the wall over her.)
        soundAt(st.stage, 'horn', { x: at.x * 0.7 + MID.x * 0.3, z: at.z * 0.7 + MID.z * 0.3 }, { gain: 1.5, rate: t.id === 'iron' ? 0.55 : t.id === 'grey' ? 0.72 : 0.9 });
      }
    }
    const far = (g: Gate): number => (at ? Math.hypot(leafOf(g).x - at.x, leafOf(g).z - at.z) : Infinity);
    if (!st.coming.length) {
      const g = OUTER_GATES.find((q) => !api.broken(q.id) && far(q) < READY.on);
      if (g) cut(st, g);
    }
    st.coming = st.coming.filter((c) => {
      if (c.phase !== 'ready' || far(c.gate) < READY.off) return step(st, c, dt);
      c.fall.release();
      return false;
    });
    if ((st.again -= dt) > 0) return;
    st.again = 0.7;
    const left = api.again(), d = mischiefOf(st.stage);
    if (d.blowing) return;
    const cells = left.gates.filter((g) => !st.coming.some((c) => c.gate === g)).slice(0, 1).flatMap((g) => leafCells(st.shape!.world, g));
    for (const g of left.guns.slice(0, 6)) {
      const under = below(g.cell);
      cells.push(g.cell, ...(under === NO_CELL ? [] : [under]));
    }
    if (cells.length) d.liftOut(cells);
  },
  dispose(st) {
    for (const c of st.coming) {
      c.fall.release();
      tellDown(st.stage, `wonder:${c.gate.id}`, null);
    }
    st.coming = [];
    for (const u of st.undo) u();
  },
});
