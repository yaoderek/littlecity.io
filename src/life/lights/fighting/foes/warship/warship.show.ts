// (Sea 22) The man-o'-war as it is seen, drawn from its rules (./warship.rules.ts) and nothing else: a galleon's
// hull and rig in a dark war livery (WARSHIP_LOOK), riding the swell and leaving a wake as it hunts. At its last
// ball it settles by the stern, lists and goes under in DOWN seconds. Caps: four. (Look 02) Drawn in the Empire's ship
// style in its war livery (tar black, oxblood, a gilt wale), its canvas filling as hers does.

import { addFoeBar } from '../../bar/bar';
import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, hullMiddleOf } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { shipWake } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { drawingOf } from '@/life/lights/ships/director';
import { fly } from '@/life/motion/pose';
import { billowSails } from '@/life/lights/ships/billow';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import warship, { buildOf } from './warship.rules';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { canWait } from '@/life/lights/late';

/** Its livery: a dark one of the galleon's (oxblood upper works, a white wale: a war livery). */
export const WARSHIP_LOOK = 3;
const DOWN = 3;
const CAP = 4;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

interface Drawn {
  body: ShipBody;
  x: number;
  z: number;
  yaw: number;
  swell: Swell;
  sink: number;
  wake: number;
  m: Mat4;
}

interface State {
  stage: LifeStage;
  ships: Map<string, Drawn>;
  /** (World 26) The small bar over each, taken back. */
  unbar?: () => void;
}

export default defineSystem<State>({
  id: 'lights.fighting.warship',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, ships: new Map() }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const ws = empire ? contentOf(empire, warship) : null;
    const t = signals.time.seconds;
    st.unbar ??= addFoeBar(st.stage, () => {
      const e = empireOf(st.stage), all = Object.entries((e && contentOf(e, warship)?.ships) ?? {}).filter(([, s]) => !s.sunk);
      return all.length ? { id: 'warship', ships: all.map(([id, s]) => ({ id: `warship-${id}`, name: '', x: s.x, z: s.z, left: buildOf(s).hits - s.taken, of: buildOf(s).hits, sunk: false })) } : null;
    });
    const live = new Set<string>();
    for (const [id, s] of Object.entries(ws?.ships ?? {})) {
      if (live.size >= CAP) break;
      let d = st.ships.get(id);
      const { hull } = buildOf(s), { scale } = drawingOf(hull);
      if (d && d.body.kind !== hull) {
        d.body.release();
        st.ships.delete(id);
        d = undefined;
      }
      if (s.sunk && (!d || d.sink >= 1)) continue;
      if (!d && canWait(s.x, s.z)) continue;
      live.add(id);
      const [fx, fz] = directionOf(s.heading);
      const yaw = Math.atan2(fx, fz);
      if (!d) {
        d = { body: new ShipBody(st.stage, hull, WARSHIP_LOOK, HIDDEN, 0, { style: EMPIRE_STYLE.war }), x: s.x, z: s.z, yaw, swell: { heave: 0, roll: 0, pitch: 0 }, sink: 0, wake: 0, m: new Array<number>(16).fill(0) };
        d.body.setAll(1);
        st.ships.set(id, d);
      }
      const moved = Math.hypot(s.x - d.x, s.z - d.z);
      d.x = s.x;
      d.z = s.z;
      let dy = yaw - d.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      d.yaw += dy * Math.min(1, dt * 4);
      if (s.sunk) d.sink = Math.min(1, d.sink + dt / DOWN);
      d.wake -= dt;
      if (moved > 0.01 && d.wake <= 0 && !s.sunk) {
        shipWake(st.stage, d.x, d.z, Math.atan2(fx, fz), 5.4, 0.7);
        d.wake = 0.5;
      }
      swellAt(t, 0.31, 3.2, 0.8, d.swell);
      joltOf(st.stage, d.x, d.z, t, d.swell); // (Fighting 19) a hit shakes her
      const sin = Math.sin(d.yaw), cos = Math.cos(d.yaw), mid = hullMiddleOf(hull);
      const k = d.sink;
      fly(d.x - sin * mid, SEA_Y + d.swell.heave * 0.5 - k * k * 3.2, d.z - cos * mid, d.yaw, d.swell.pitch * 0.5 - k * 0.3, d.swell.roll * 0.5 + k * 0.45, scale, d.m);
      // (Look 02) Its canvas trimmed to the wind and filling as hers does (her billow), drawn in the war livery.
      const w = signals.wind(d.x, d.z);
      d.body.setAll(s.sunk ? 0 : 1);
      d.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, 1.2);
      d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), scale);
      billowSails(d.body, d.m, 1, w.dirX * sin + w.dirZ * cos, w.strength, dt > 0 ? Math.min(1, moved / dt / 2) : 0, dt, t, 71);
    }
    for (const [id, d] of st.ships) {
      if (live.has(id)) continue;
      d.body.release();
      st.ships.delete(id);
    }
  },
  dispose(st) {
    for (const d of st.ships.values()) d.body.release();
    st.ships.clear();
    st.unbar?.();
  },
});
