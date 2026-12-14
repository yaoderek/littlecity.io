// A town joining, as it is seen (Neighbours 05): her people come out down her pier, stand along it facing the sea
// and cheer and wave while her banner is hauled down and your Flag's colours run up her pole
// (./towns.system.ts), then go back up into the town. Asked by ./join.ts (`takeJoins`), for every town that joins.
//
// Nothing appears out of the air: they come down from up the pier and go back up it. Caps: one town's cheering at a
// time (a second waits its turn), four people.

import { defineSystem, type LifeStage } from '@/life/api';
import { Walker, type Pt } from '../walker';
import { takeJoins } from './join';
import { townsAtSea, type Spot } from './hail';

/** People who come out, and the seconds they cheer once all are down. */
const PEOPLE = 4;
const CHEER = 8;

interface Out {
  town: string;
  phase: 'down' | 'cheer' | 'up';
  t: number;
  up: Spot[];
  /** The way down the pier (toward its head), and its head. */
  way: { x: number; z: number };
  head: Spot;
}

interface State {
  stage: LifeStage;
  walkers: Walker[];
  out: Out | null;
  queued: string[];
}

/** Stood off the pier's middle line, `side` across it. */
const off = (s: Spot, side: number, along: { x: number; z: number }): Pt => ({ x: s.x - along.z * side, y: s.y, z: s.z + along.x * side });

export default defineSystem<State>({
  id: 'lights.towns.join',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, walkers: [], out: null, queued: [] }),
  update(st, dt) {
    const at = townsAtSea();
    st.queued.push(...takeJoins());
    if (!at) {
      for (const w of st.walkers) w.hide();
      st.out = null;
      return;
    }
    if (!st.out && st.queued.length) {
      const town = st.queued.shift()!;
      const pier = at.piers.get(town);
      if (pier && pier.up.length > 0) {
        const up = pier.up;
        const top = up[up.length - 1]!;
        const way = dirOf(up[0] ?? top, pier.head);
        // Down the pier in two pairs, the first pair to its head, the second a column behind.
        const stands = [pier.head, pier.head, up[0]!, up[0]!];
        const seed = at.towns.find((q) => q.id === town)?.seed ?? 1;
        for (let i = 0; i < PEOPLE; i++) {
          const w = (st.walkers[i] ??= new Walker(st.stage, 0x501e + (seed & 0xff), 20 + i));
          const side = i % 2 === 0 ? -0.2 : 0.2;
          w.pace = 1.1 + i * 0.05;
          w.load = null;
          w.still = 'stand';
          const from = off(top, side, way);
          w.at({ ...from, x: from.x - way.x * 0.5 * i, z: from.z - way.z * 0.5 * i }, Math.atan2(way.x, way.z));
          w.walk([...up.slice(0, -1).reverse().map((p) => off(p, side, way)), off(stands[i]!, side, way)]);
        }
        st.out = { town, phase: 'down', t: 0, up, way, head: pier.head };
      }
    }
    const o = st.out;
    if (!o) return;
    o.t += dt;
    const ws = st.walkers.slice(0, PEOPLE);
    if (o.phase === 'down' && ws.every((w) => w.arrived)) {
      o.phase = 'cheer';
      o.t = 0;
      // Facing out to sea, past the pier's head.
      ws.forEach((w, i) => {
        w.face(o.head.x + o.way.x * 3, o.head.z + o.way.z * 3);
        w.still = i % 2 === 0 ? 'cheer' : 'wave';
      });
    } else if (o.phase === 'cheer' && o.t >= CHEER) {
      o.phase = 'up';
      ws.forEach((w, i) => {
        w.still = 'stand';
        w.walk(o.up.map((p) => off(p, i % 2 === 0 ? -0.2 : 0.2, o.way)));
      });
    } else if (o.phase === 'up' && ws.every((w) => w.arrived)) {
      for (const w of ws) w.hide();
      st.out = null;
      return;
    }
    for (const w of ws) w.update(dt);
  },
  dispose(st) {
    for (const w of st.walkers) w.release();
  },
});

/** The unit way from `from` to `to` on the ground (z when they coincide). */
function dirOf(from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number } {
  const dx = to.x - from.x, dz = to.z - from.z;
  const d = Math.hypot(dx, dz);
  return d > 1e-6 ? { x: dx / d, z: dz / d } : { x: 0, z: 1 };
}
