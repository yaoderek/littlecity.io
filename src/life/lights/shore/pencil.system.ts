// Pencil on the ground (discovery-a proposal 8), as the town draws it (./pencil.ts). Owner: Shore.

import { columnIndex, inColumnBounds, keyX, keyZ, CELL_H } from '@/core/grid';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import type { Empire } from '@/empire/lights-api';
import { pencilMesh } from '@/parts/lights/shore';
import type { ShapePlan } from '@/resolve/plan';
import { place } from '../../motion/pose';
import { empireOf, type TownEmpire } from '../empire';
import { isLand } from '../paths';
import { clearLandOf } from './clear';
import { footprintOf, PENCIL_FOR, pencilStrength, placeBeside, setPencilSource, type Pencil } from './pencil';

/** The rules' seam asked for (docs/lights/requests/shore.md): the outline, so a building made inside it in time pays more. */
type PencilEmpire = TownEmpire & Partial<Pick<Empire, 'suggestions'>> & { pencil?(p: (Pencil & { until: number }) | null): void };

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  empire: TownEmpire | null;
  off: () => void;
  now: (Pencil & { age: number; h: InstanceHandle }) | null;
}

const M = new Array<number>(16).fill(0);

function drop(st: State): void {
  st.now?.h.release();
  st.now = null;
}

function mark(st: State, at: number, discovered: string): void {
  const e = st.empire as PencilEmpire | null, shape = st.shape;
  if (!e || !shape) return;
  const next = e.suggestions?.().find((s) => s.entry !== discovered)?.entry;
  if (!next) return;
  const foot = footprintOf(next);
  if (!foot) return;
  const taken = new Set<number>();
  for (const c of shape.kinds.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
  for (const c of shape.world.floors.keys()) taken.add(keyX(c) * 4096 + keyZ(c));
  const clear = clearLandOf(st.stage);
  const height = (x: number, z: number): number => (inColumnBounds(x, z) ? (shape.facts.terrain.height[columnIndex(x, z)] ?? 0) : -99);
  const free = (x: number, z: number): boolean => inColumnBounds(x, z) && !taken.has(x * 4096 + z) && isLand(shape, x + 0.5, z + 0.5) && (!clear || clear(x, z));
  const r = placeBeside(keyX(at), keyZ(at), foot.w, foot.d, free, height);
  if (!r) return;
  drop(st);
  const y = height(r.x0, r.z0) * CELL_H;
  const h = st.stage.spawnMesh(pencilMesh(r.x1 - r.x0 + 1, r.z1 - r.z0 + 1), place(r.x0, y, r.z0, 0, 1, 1, 1, M));
  h.setParams(0);
  st.now = { entry: next, ...r, y, age: 0, h };
  e.pencil?.({ entry: next, ...r, y, until: PENCIL_FOR });
}

export default defineSystem<State>({
  id: 'lights.shore.pencil',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, empire: null, off: () => {}, now: null };
    setPencilSource(ctx.stage, () => (st.now ? { entry: st.now.entry, x0: st.now.x0, z0: st.now.z0, x1: st.now.x1, z1: st.now.z1, y: st.now.y, strength: pencilStrength(st.now.age) } : null));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, _signals, ctx) {
    const e = empireOf(ctx.stage);
    if (e !== st.empire) {
      st.off();
      st.off = () => {};
      drop(st);
      st.empire = e;
      if (e)
        st.off = e.on('discovered', (d) => {
          // That building made: its outline goes (fading); then the next is marked beside it.
          if (st.now && st.now.entry === d.entry) st.now.age = Math.max(st.now.age, PENCIL_FOR - 10);
          if (!st.now || st.now.age >= PENCIL_FOR - 10) mark(st, d.at, d.entry);
        });
    }
    const p = st.now;
    if (!p) return;
    p.age += dt;
    if (p.age >= PENCIL_FOR) {
      drop(st);
      (st.empire as PencilEmpire | null)?.pencil?.(null);
      return;
    }
    p.h.setParams(0.85 * pencilStrength(p.age));
  },
  dispose(st) {
    st.off();
    drop(st);
    setPencilSource(st.stage, null);
  },
});
