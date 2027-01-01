// The salvage barge's lift (Sea 43), drawn from ./raise.rules.ts: where a ship of hers went down a broken mast stands out of the
// water with a rag on it, her dark shape under it. The crane's chain goes down to it, the water boils, the shape comes up, and
// she breaks the surface streaming water beside the barge. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { splashAt } from '@/life/lights/fighting/blast/hit';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { Ropes } from '@/life/lights/fighting/harpooners/ropes.draw';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { place } from '@/life/motion/pose';
import { stick } from '@/parts/actors/boats/hull';
import { CRANE } from '@/parts/actors/ships/boats/salvager/salvager';
import { cached, lyingSoft } from '@/parts/lights/art';
import { RAMPS } from '@/style/palette';
import { Fx } from '../../acts/gun.show';
import { LIFE_LOOK } from '../../life/sealife.meshes';
import { crownMesh } from '../../life/splash';
import { seaOf } from '../../show';
import raise from './raise.rules';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const SEEN = 90;

/** A ship's shape under the water, one long and one wide. */
function shapeMesh(): MeshData {
  return cached('raise-shape', () => {
    const b = new MeshBuilder({ ink: 'raise-shape' });
    b.setColor(LIFE_LOOK.under).setPattern(MIST).setInk('under');
    // (Look 09) Whole to her stern, rounded there, and gone into the water at its rim: it was cut off square, a slab of blue.
    const side: [number, number][] = [[0.1, 0.52], [0.24, 0.42], [0.4, 0.27], [0.5, 0.08], [0.53, -0.12], [0.49, -0.32], [0.38, -0.46], [0.2, -0.54]];
    lyingSoft(b, [0, -0.04], [[0, 0.56], ...side, ...side.map(([x, z]): [number, number] => [-x, z]).reverse()], 0.3);
    return b.build();
  });
}

/** What still stands out of the water: a leaning topmast, its yard hanging, a torn rag of sail. */
function mastMesh(): MeshData {
  return cached('raise-mast', () => {
    const b = new MeshBuilder({ ink: 'raise-mast' });
    b.with({ color: RAMPS.wood[2]!, ink: 'mast' }, () => {
      stick(b, [0, -0.5, 0], [0.42, 1.5, 0.1], 0.09, 0.055);
      stick(b, [-0.25, 1.3, 0.3], [0.85, 0.72, -0.1], 0.05);
    });
    b.with({ color: '#efe7d6', pattern: PATTERN.none, ink: 'rag' }, () => {
      const a: [number, number, number] = [0.02, 1.14, 0.2], c: [number, number, number] = [0.72, 0.78, -0.06], d: [number, number, number] = [0.6, 0.3, 0.02], e: [number, number, number] = [0.28, 0.5, 0.14];
      b.quad(a, c, d, e);
      b.quad(e, d, c, a);
    });
    return b.build();
  });
}

interface Mark {
  shape: InstanceHandle;
  mast: InstanceHandle;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  marks: Map<number, Mark>;
  ropes: Ropes | null;
  taut: boolean;
  boil: number;
  n: number;
  t: number;
  m: number[];
  seen: WeakSet<object>;
}

export default defineSystem<State>({
  id: 'lights.sea.raise-ship',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), marks: new Map(), ropes: null, taut: false, boil: 0, n: 0, t: 0, m: [...HIDDEN], seen: new WeakSet() }),
  update(st, dt) {
    st.fx.step(dt);
    st.t += dt;
    const e = empireOf(st.stage), r = e ? contentOf(e, raise) : null, v = seaOf(st.stage)?.voyage;
    if (!e || !r || (!r.lost.length && !st.marks.size && !r.told.length)) return;
    const b = v?.boat;
    for (const l of r.lost) {
      const near = !!b && Math.hypot(b.x - l.x, b.z - l.z) < SEEN;
      let k = st.marks.get(l.id);
      if (!near) {
        if (k) drop(st, l.id, k);
        continue;
      }
      if (!k) st.marks.set(l.id, (k = { shape: st.stage.spawnMesh(shapeMesh(), HIDDEN), mast: st.stage.spawnMesh(mastMesh(), HIDDEN) }));
      const up = r.raising?.id === l.id ? r.raising.share : 0, yaw = (l.heading * Math.PI) / 180 + Math.PI, [long, beam] = drawnHullOf(l.kind);
      const s = 0.82 + 0.25 * up;
      k.shape.setMatrix(place(l.x, SEA_Y + 0.02, l.z, yaw, beam * s * 1.1, 1, long * s, st.m));
      k.mast.setMatrix(place(l.x, SEA_Y + Math.sin(st.t * 1.1 + l.id) * 0.03 + up * 0.9, l.z, yaw + Math.sin(st.t * 0.6 + l.id) * 0.04, 1.15, 1.15, 1.15, st.m));
    }
    for (const [id, k] of st.marks) if (!r.lost.some((l) => l.id === id)) drop(st, id, k);
    const on = r.raising && r.lost.find((l) => l.id === r.raising!.id), ship = v?.craft.ship, hull = on && typeof ship === 'number' ? drawnHull(st.stage, ship) : null;
    if (on && hull) {
      const m = hull.m, [x, y, z] = CRANE, a = { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
      const ropes = (st.ropes ??= new Ropes(st.stage, 20));
      ropes.begin();
      for (const s of [0.6, -0.6]) ropes.lay(a, { x: on.x + s, y: SEA_Y - 0.02, z: on.z + s * 0.4 }, 0, { n: 6, hum: r.raising!.share, t: st.t, wide: 1.8 });
      ropes.end();
      st.taut = true;
      if ((st.boil -= dt) <= 0) {
        const n = st.n++, q = n * 2.4, far = 0.4 + 1.6 * ((n * 0.37) % 1), s0 = 0.4 + 0.7 * r.raising!.share;
        st.boil = 0.09;
        st.fx.play('life-crown', () => crownMesh(6), 0.6, (t, o) => {
          const s = s0 * (0.5 + t) * Math.min(1, (1 - t) * 3);
          place(on.x + Math.cos(q) * far, SEA_Y - 0.03, on.z + Math.sin(q) * far, q, s, Math.max(0.01, s * Math.sin(Math.PI * t)), s, o);
        });
        if (n % 5 === 0) wakeRing(st.stage, on.x, on.z, 0.6, 3.2, 1.6);
      }
    } else if (st.taut) {
      st.ropes!.begin();
      st.ropes!.end();
      st.taut = false;
    }
    for (const q of r.told) {
      if (st.seen.has(q)) continue;
      st.seen.add(q);
      if (v) contentOf(e, fleet)?.layClear(q.id, q.x, q.z, v.boat.heading, v.boat);
      splashAt(st.fx, st.stage, q.x, q.z, 2.4);
      for (let i = 0; i < 6; i++) splashAt(st.fx, st.stage, q.x + Math.cos(i * 1.05) * 2, q.z + Math.sin(i * 1.05) * 2, 0.9 + (i % 2) * 0.3);
      for (let i = 0; i < 3; i++) wakeRing(st.stage, q.x, q.z, 1 + i, 5 + i * 1.5, 1.8 + i * 0.4);
    }
  },
  dispose(st) {
    for (const [id, k] of st.marks) drop(st, id, k);
    st.ropes?.release();
    st.fx.release();
  },
});

function drop(st: State, id: number, k: Mark): void {
  k.shape.release();
  k.mast.release();
  st.marks.delete(id);
}
