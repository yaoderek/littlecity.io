// What is broken in her town, as it is seen, and her builders' Automend (Fighting 30).
//
//   smoke      a slow column of the Free game's own smoke, dark at its foot and pale above, stands over every broken place till its scaffolding is up: seen from afar
//   Automend   bought and on (./mending.rules.ts): what is broken is paid for one building at a time, what earned most
//              first; her builders put its scaffolding up and see it through (src/life/mischief), then the next
//
// The tags over them, the word at the top with "Mend all", the Missions row and Automend's switch: src/ui/lights/works/mending-ui.ts.

import { CELL_H, type CellKey } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { lookingFrom } from '@/life/lights/fighting/sight';
import { mischiefOf } from '@/life/mischief/director';
import { smokeMesh } from '@/life/mischief/meshes';
import { place } from '@/life/motion/pose';
import type { ShapePlan } from '@/resolve/plan';
import { brokenIn, type Broken } from './broken';
import rules, { type Mending } from './mending.rules';

/** Broken places that smoke at once, puffs in a column, seconds a puff rises, how high, and how far off they are drawn. */
const SMOKE = { most: 12, puffs: 8, life: 7, high: 5.6, near: 170 } as const;
/** Seconds between looks for the next to mend. */
const NEXT = 1.2;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const NONE: readonly Broken[] = [];

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  api: Mending | null;
  list: readonly Broken[];
  lostWas: unknown;
  stale: boolean;
  puffs: InstanceHandle[];
  nextIn: number;
  m: Mat4;
}
const states = new WeakMap<LifeStage, State>();

/** Her broken buildings now, what earned most first. */
export const brokenOf = (stage: LifeStage): readonly Broken[] => states.get(stage)?.list ?? NONE;

/** Pays for mending the building at `cell` and has its scaffolding put up. Null: done; else why not. */
export function mendNow(stage: LifeStage, cell: CellKey): string | null {
  const d = mischiefOf(stage);
  const why = d.gate?.('mend', cell) ?? null;
  if (why === null) d.mend(cell);
  return why;
}

/** One look: her builders take the next in hand (nothing while one is, or in a raid: Mend waits). */
export function takeNext(list: readonly Broken[], pays: (cell: CellKey) => boolean): boolean {
  if (list.some((b) => b.paid)) return false;
  return list.some((b) => pays(b.cell));
}

export default defineSystem<State>({
  id: 'lights.mending',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, api: null, list: NONE, lostWas: null, stale: true, puffs: [], nextIn: 0, m: new Array<number>(16).fill(0) };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.stale = true;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage);
    st.api = e ? contentOf(e, rules) : null;
    if (!e || !st.api || !st.shape) return;
    st.nextIn -= dt;
    // (The rules look a moment after the town changes: read again when what is lost changes, and once a look.)
    if (st.stale || st.lostWas !== st.api.lost || (st.nextIn <= 0 && st.list.length > 0)) {
      st.stale = false;
      st.lostWas = st.api.lost;
      st.list = brokenIn(st.shape, st.api.ruins(), st.api.lost);
    }
    if (st.nextIn <= 0) {
      st.nextIn = NEXT;
      if (st.api.auto.on && st.list.length > 0 && (e as { raiding?: number | null }).raiding == null) takeNext(st.list, (c) => mendNow(st.stage, c) === null);
    }
    smoke(st, signals.time.seconds, signals.wind);
  },
  dispose(st) {
    for (const h of st.puffs) h.release();
    states.delete(st.stage);
  },
});

function smoke(st: State, t: number, wind: (x: number, z: number) => { dirX: number; dirZ: number; strength: number }): void {
  if (st.list.length === 0 && st.puffs.length === 0) return;
  const from = st.list.length > 0 ? lookingFrom(st.stage) : null;
  let n = 0, places = 0;
  for (const b of st.list) {
    if (b.paid || places >= SMOKE.most || !from || Math.hypot(b.x - from.x, b.z - from.z) > SMOKE.near) continue;
    places++;
    const w = wind(b.x, b.z);
    // The nth puff since the start is `up` steps up the column: each step has its own shade, so a puff pales as it climbs.
    const beat = (t / SMOKE.life) * SMOKE.puffs + b.id * 0.37, whole = Math.floor(beat);
    for (let up = 0; up < SMOKE.puffs; up++) {
      const h = (st.puffs[n] ??= st.stage.spawnMesh(smokeMesh(up === SMOKE.puffs - 1, 0, up < 3 ? 0 : up < 5 ? 1 : 2), HIDDEN));
      const k = (up + beat - whole) / SMOKE.puffs, own = whole - up;
      // Out of the roof small, swelling as it climbs and leans off downwind, thinning away to nothing.
      const size = (0.75 + 1.35 * k) * Math.min(1, (1 - k) * 4) * Math.min(1, k * 9), lean = k * k * (1 + 2.4 * w.strength);
      h.setMatrix(place(b.x + w.dirX * lean + Math.sin(own * 2.1) * 0.22 * (0.4 + k), (b.top + 0.6) * CELL_H + k * SMOKE.high, b.z + w.dirZ * lean + Math.cos(own * 3.3) * 0.18, own * 1.7, size, size * 0.92, size, st.m));
      n++;
    }
  }
  for (let i = n; i < st.puffs.length; i++) st.puffs[i]!.setMatrix(HIDDEN);
  if (st.list.length === 0) {
    for (const h of st.puffs) h.release();
    st.puffs = [];
  }
}
