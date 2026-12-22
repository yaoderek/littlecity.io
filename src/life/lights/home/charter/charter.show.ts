// A settlement's charter, seen (Home 18, part 2): its standard by the building that founded it, undyed till a charter is
// chosen; then the new cloth drops from the bar and, one after another, a pennant of it goes up on every roof there.
// Changed for gold, the colours change the same way. The card: src/ui/lights/works/charter-ui.ts. Owner: Home.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationY, scaling, translation } from '@/core/mat4';
import { rand } from '@/core/rand';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { fxOf } from '@/life/fx/fx';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { pennantMesh, STANDARD, standardMesh, type CharterCloth } from '@/parts/lights/charter';
import type { ShapePlan } from '@/resolve/plan';
import { empireOf } from '../../empire';
import { MeshPool } from '../../view';
import { roofsOf, standardSpot, type Roof } from './spot';

const spots = new WeakMap<LifeStage, Map<string, CellKey | null>>();
/** Where a settlement's standard stands (null: no bare ground by it now). */
export const standardAt = (stage: LifeStage, town: string): CellKey | null => spots.get(stage)?.get(town) ?? null;

/** Seconds: the standard's drop, the cloth's unrolling, between one roof's pennant and the next, a pennant's rise. */
const DROP = 0.45, ROLL = 0.55, EACH = 0.16, RISE = 0.4;

interface Town {
  cloth: CharterCloth;
  /** When its standard was put up, and its cloth last changed (this system's clock; long ago for what a save brought). */
  put: number;
  dyed: number;
  dusted: boolean;
  roofs: Roof[];
}
interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  pool: MeshPool;
  towns: Map<string, Town>;
  first: boolean;
  clock: number;
  again: boolean;
}

const settle = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : easeOut(t) + 0.12 * Math.sin(t * Math.PI));

export default defineSystem<State>({
  id: 'lights.home.charter',
  create: (ctx) => ({ stage: ctx.stage, seed: ctx.seed, shape: null, pool: new MeshPool(ctx.stage), towns: new Map(), first: true, clock: 0, again: true }),
  sync(st, next: { shape: ShapePlan }) {
    st.shape = next.shape;
    st.again = true;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
    if (!e?.realm || !st.shape) return;
    st.clock += dt;
    const list = e.realm.settlements();
    let map = spots.get(st.stage);
    if (!map) spots.set(st.stage, (map = new Map()));
    for (const s of list) {
      const cloth: CharterCloth = s.charter ?? 'none', was = st.towns.get(s.id);
      if (!was || st.again) {
        map.set(s.id, standardSpot(st.shape, s.x, s.z, map.get(s.id) ?? null));
        const roofs = roofsOf(st.shape, s.x, s.z, list.filter((o) => o.id !== s.id));
        if (was) was.roofs = roofs;
        else st.towns.set(s.id, { cloth, put: st.first ? -99 : st.clock, dyed: -99, dusted: st.first, roofs });
      }
      const t = st.towns.get(s.id)!;
      if (t.cloth !== cloth) [t.cloth, t.dyed] = [cloth, st.clock];
    }
    st.again = false;
    st.first = false;
    st.pool.begin();
    for (const s of list) {
      const t = st.towns.get(s.id)!, at = map.get(s.id) ?? null;
      if (at !== null) {
        const x = keyX(at) + 0.5, y = keyY(at) * CELL_H, z = keyZ(at) + 0.5;
        const d = (st.clock - t.put) / DROP, up = d < 1 ? 1.4 * (1 - d * d) : 0;
        // The new cloth unrolls: the whole standard gives a little as it falls open.
        const k = (st.clock - t.dyed) / ROLL, sy = k < 1 ? 0.9 + 0.1 * settle(k) : d >= 1 && d < 1.8 ? 1 - 0.05 * Math.sin(((d - 1) / 0.8) * Math.PI) : 1;
        st.pool.draw(`standard-${t.cloth}`, () => standardMesh(t.cloth), compose(translation(x, y + up, z), rotationY(Math.PI / 4), scaling(1, sy, 1)));
        if (d >= 1 && !t.dusted) {
          t.dusted = true;
          puffs(st, x, y, z);
        }
      }
      if (t.cloth === 'none') continue;
      t.roofs.forEach((r, i) => {
        const k = settle((st.clock - t.dyed - 0.3 - i * EACH) / RISE);
        if (k <= 0) return;
        const turn = Math.PI / 4 + (rand(st.seed, 'pennant', r.id) - 0.5) * 0.5;
        st.pool.draw(`pennant-${t.cloth}`, () => pennantMesh(t.cloth), compose(translation(r.x, r.y, r.z), rotationY(turn), scaling(1, k, 1)));
      });
    }
    st.pool.end();
  },
  dispose(st) {
    st.pool.release();
    spots.delete(st.stage);
  },
});

/** The standard's top over the ground it stands on. */
export const STANDARD_TOP = STANDARD.top + 0.15;

function puffs(st: State, x: number, y: number, z: number): void {
  const fx = fxOf(st.stage);
  for (let i = 0; i < 7; i++) {
    const a = ((i + rand(st.seed, 'standard', i)) / 7) * Math.PI * 2, k = 0.24 + 0.14 * rand(st.seed, 'standard-s', i);
    fx.play({ actor: 'puff', variant: 'dust', params: { look: i % 4 } }, 0.8, (t, m) => {
      const s = k * (t < 0.2 ? 0.5 + 2.5 * t : 1 - 0.85 * ((t - 0.2) / 0.8) ** 2);
      place(x + Math.cos(a) * (0.3 + 0.45 * easeOut(t)), y + 0.1 + 0.25 * easeOut(t), z + Math.sin(a) * (0.3 + 0.45 * easeOut(t)), a, s, s, s, m);
    }, { smooth: true });
  }
}
