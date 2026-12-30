// The towns' own ships (World 30), from ./mood.rules.ts: a trader's plain oiled wood and cream canvas, at anchor with their
// sails furled till they are fired on. A town that is hers has them in her blue. Drawn within SEEN columns; one that comes back is
// back before she can see it (the rules', MOOD.away). Sunk, they settle by the stern as any ship. Owner: World.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, hullMiddleOf } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { canWait } from '@/life/lights/late';
import { seaOf } from '@/life/lights/sea/show';
import { shipWake } from '@/life/lights/sea/wake.show';
import { billowSails } from '@/life/lights/ships/billow';
import { drawingOf } from '@/life/lights/ships/director';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { GUARD } from './garrison';
import moodRules from './mood.rules';

const SEEN = 105, DOWN = 3, LOOK = 3;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

interface Drawn { body: ShipBody; x: number; z: number; yaw: number; swell: Swell; sink: number; wake: number; set: number; m: Mat4 }

export default defineSystem<{ stage: LifeStage; ships: Map<string, Drawn> }>({
  id: 'lights.towns.guards',
  order: 46.5,
  create: (ctx) => ({ stage: ctx.stage, ships: new Map() }),
  update(st, dt, signals) {
    const e = empireOf(st.stage) as Empire | null, api = e && contentOf(e, moodRules), b = seaOf(st.stage)?.voyage?.boat, t = signals.time.seconds;
    const live = new Set<string>();
    for (const s of (b && api?.ships()) || []) {
      if (Math.hypot(s.x - b!.x, s.z - b!.z) > SEEN) continue;
      let d = st.ships.get(s.id);
      if (s.sunk && (!d || d.sink >= 1)) continue;
      if (!d && canWait(s.x, s.z)) continue;
      live.add(s.id);
      const { hull } = GUARD[s.kind], { scale } = drawingOf(hull), [fx, fz] = directionOf(s.heading), yaw = Math.atan2(fx, fz);
      if (!d) {
        const hers = e!.towns().find((q) => q.id === s.town)?.joined;
        d = { body: new ShipBody(st.stage, hull, LOOK, HIDDEN, 0, { style: hers ? EMPIRE_STYLE.hers : EMPIRE_STYLE.merchant }), x: s.x, z: s.z, yaw, swell: { heave: 0, roll: 0, pitch: 0 }, sink: 0, wake: 0, set: 0, m: new Array<number>(16).fill(0) };
        st.ships.set(s.id, d);
      }
      const moved = Math.hypot(s.x - d.x, s.z - d.z);
      [d.x, d.z] = [s.x, s.z];
      d.yaw += Math.atan2(Math.sin(yaw - d.yaw), Math.cos(yaw - d.yaw)) * Math.min(1, dt * 4);
      if (s.sunk) d.sink = Math.min(1, d.sink + dt / DOWN);
      d.wake -= dt;
      if (moved > 0.01 && moved < 2 && d.wake <= 0 && !s.sunk) {
        shipWake(st.stage, d.x, d.z, yaw, s.kind === 'cog' ? 3.4 : 5.4, 0.7);
        d.wake = 0.5;
      }
      swellAt(t, 0.31 + (s.x % 1), 3.2, 0.8, d.swell);
      joltOf(st.stage, d.x, d.z, t, d.swell);
      const sin = Math.sin(d.yaw), cos = Math.cos(d.yaw), mid = hullMiddleOf(hull), k = d.sink;
      fly(d.x - sin * mid, SEA_Y + d.swell.heave * 0.5 - k * k * 3.2, d.z - cos * mid, d.yaw, d.swell.pitch * 0.5 - k * 0.3, d.swell.roll * 0.5 + k * 0.45, scale, d.m);
      const w = signals.wind(d.x, d.z);
      d.set += ((s.since !== null && !s.sunk ? 1 : 0) - d.set) * Math.min(1, dt * 1.5);
      d.body.setAll(s.sunk || s.since === null ? 0 : 1);
      d.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, 1.2);
      d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), scale);
      if (d.set > 0.02) billowSails(d.body, d.m, d.set, w.dirX * sin + w.dirZ * cos, w.strength, dt > 0 ? Math.min(1, moved / dt / 2) : 0, dt, t, 71);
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
  },
});
