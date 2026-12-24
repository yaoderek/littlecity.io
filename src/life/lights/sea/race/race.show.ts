// The race's buoys and the Heron as they are seen (Sea 43), drawn from ./race.ts. Buoys ride the swell, are nudged aside by a hull (the arrow
// over the next is the page's, ./race.ts). Drawn only while she (or the builder's eye) is near. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf, hullGap, type HullBox } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { swellAt, wakeRing, type Swell } from '@/life/boats/afloat';
import { lookingFrom } from '@/life/lights/fighting/sight';
import { billowSails } from '@/life/lights/ships/billow';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { canvasOfDye } from '@/parts/actors/ships/empire/canvas';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { raceOf } from './race';
import { buoyMesh } from './race.meshes';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const NEAR = 130;
/** The Heron's sails (a dye of the Shop's): ember. */
const CLOTH = 1;

interface State {
  stage: LifeStage;
  buoys: InstanceHandle[];
  /** Each buoy nudged off its place. */
  off: { x: number; z: number }[];
  body: ShipBody | null;
  yaw: number;
  wake: number;
  swell: Swell;
  m: Mat4;
}

function clear(st: State): void {
  for (const h of st.buoys) h.release();
  st.buoys.length = st.off.length = 0;
  st.body?.release();
  st.body = null;
}

export default defineSystem<State>({
  id: 'lights.sea.race',
  order: 49,
  create: (ctx) => ({ stage: ctx.stage, buoys: [], off: [], body: null, yaw: 0, wake: 0, swell: { heave: 0, roll: 0, pitch: 0 }, m: [...HIDDEN] }),
  update(st, dt, signals) {
    const r = raceOf(st.stage), from = lookingFrom(st.stage), course = r?.course;
    if (!r || !course || !from || Math.hypot(course[0]!.x - from.x, course[0]!.z - from.z) > NEAR) {
      if (st.buoys.length) clear(st);
      return;
    }
    const t = signals.time.seconds, rival = r.rival;
    if (st.buoys.length !== course.length) {
      clear(st);
      course.forEach((_, i) => {
        st.buoys.push(st.stage.spawnMesh(buoyMesh(i === 0), HIDDEN));
        st.off.push({ x: 0, z: 0 });
      });
    }
    const box: HullBox = { x: 0, z: 0, heading: 0, long: 1.3, beam: 1.3 };
      course.forEach((p, i) => {
      const o = st.off[i]!;
      o.x -= o.x * Math.min(1, dt * 0.8);
      o.z -= o.z * Math.min(1, dt * 0.8);
      for (const h of [r.her, rival && { x: rival.x, z: rival.z, heading: rival.heading, long: 4.4, beam: 1.1 }]) {
        if (!h || Math.hypot(h.x - p.x, h.z - p.z) > 7) continue;
        // (Pushed out to the side it lies on, till the hull has gone by.)
        const [fx, fz] = directionOf(h.heading);
        for (let k = 0; k < 6; k++) {
          box.x = p.x + o.x;
          box.z = p.z + o.z;
          if (hullGap(box, h) > 0.05) break;
          const side = (box.x - h.x) * -fz + (box.z - h.z) * fx < 0 ? -1 : 1;
          o.x += -fz * side * 0.3;
          o.z += fx * side * 0.3;
        }
      }
      const w = signals.wind(p.x, p.z), lean = Math.min(0.5, Math.hypot(o.x, o.z) * 0.25);
      fly(p.x + o.x, SEA_Y + Math.sin(t * 1.5 + i * 1.7) * 0.06, p.z + o.z, Math.atan2(-w.dirZ, w.dirX) + Math.sin(t * 0.9 + i) * 0.12, Math.sin(t * 1.2 + i * 2) * 0.06, Math.sin(t * 1.05 + i) * 0.08 + lean, 1.15, st.m);
      st.buoys[i]!.setMatrix(st.m);
    });

    if (!rival) return;
    if (!st.body) {
      st.body = new ShipBody(st.stage, 'sloop', 0, HIDDEN, 1, { style: EMPIRE_STYLE.hers });
      st.body.recloth(canvasOfDye(CLOTH));
    }
    const body = st.body, [fx, fz] = directionOf(rival.heading), yaw = Math.atan2(fx, fz), way = Math.min(1, Math.abs(rival.speed) / 3.5);
    let turn = yaw - st.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    st.yaw += turn * Math.min(1, dt * 8);
    const w = signals.wind(rival.x, rival.z), sin = Math.sin(st.yaw), cos = Math.cos(st.yaw), lee = w.dirX * cos - w.dirZ * sin;
    body.setAll(r.run || way > 0.05 ? 1 : 0.35);
    body.trim(dt, { lee, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, 0.8);
    swellAt(t, 0.61, 1.5, w.strength * (1 + way), st.swell);
    const mid = (body.rig.bow + body.rig.stern) / 2;
    fly(rival.x - sin * mid, SEA_Y + st.swell.heave * 0.5, rival.z - cos * mid, st.yaw, st.swell.pitch * 0.5, st.swell.roll * 0.5 + Math.sign(lee || 1) * way * 0.22, 1, st.m);
    body.pose(st.m, Math.atan2(w.dirX, w.dirZ), 1);
    billowSails(body, st.m, 1, w.dirX * sin + w.dirZ * cos, w.strength, way, dt, t, 61);
    if ((st.wake -= dt) <= 0 && way > 0.12) {
      st.wake = 0.32;
      wakeRing(st.stage, rival.x - fx * 1.9, rival.z - fz * 1.9, 0.3, 2.6, 1.5);
    }
  },
  dispose: clear,
});
