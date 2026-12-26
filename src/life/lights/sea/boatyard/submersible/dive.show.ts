// The submersible under water (Sea 43), drawn from ./dive.rules.ts: she sinks to her periscope and is seen through the water
// (./under.ts): her copper hull and conning tower, her eye and portholes lit, her screw turning, and a line of bubbles left astern; a charge is a red cask on a keel for a moment, then a column of water through the ship
// above it. The boat herself is lowered by the fleet's drawing (../../../ships/boats/motion.ts `setDive`). Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { hitAt, splashAt } from '@/life/lights/fighting/blast/hit';
import { filmShown } from '@/life/lights/films/hold';
import { setDive } from '@/life/lights/ships/boats/motion';
import { place } from '@/life/motion/pose';
import { Fx } from '../../acts/gun.show';
import missile from '../../missile/missile.rules';
import { missileOn } from '../../missile/pilot';
import { crownMesh } from '../../life/splash';
import { seaOf } from '../../show';
import dive, { type Charge } from './dive.rules';
import { bubbleMesh, periscopeMesh, SCREW_Z, underBeam, underLights, underMesh, underScrew, TOWER_Z } from './under';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

interface State {
  stage: LifeStage;
  fx: Fx;
  k: number;
  id: number | null;
  /** Her hull, her lights, her eye's beam, her screw through the water and her periscope over it, or null: she has never been down. */
  shape: { hull: InstanceHandle; lights: InstanceHandle; beam: InstanceHandle; screw: InstanceHandle; scope: InstanceHandle } | null;
  bubbles: number;
  turn: number;
  n: number;
  m: number[];
  seen: WeakSet<Charge>;
  blown: WeakSet<Charge>;
}

export default defineSystem<State>({
  id: 'lights.sea.dive',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), k: 0, id: null, shape: null, bubbles: 0, turn: 0, n: 0, m: [...HIDDEN], seen: new WeakSet(), blown: new WeakSet() }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage), d = e ? contentOf(e, dive) : null, v = seaOf(st.stage)?.voyage;
    if (!e || !d) return;
    const ship = d.has ? (v?.craft.ship ?? null) : null;
    if (ship !== null) st.id = ship;
    // (Slice 06: a film shows her up, her crew on her deck, and after it she is as deep as she was: she comes up as the view leaves and goes down again as it lands.
    // Her rules never hear of it: she is under all the while, her air as it was.)
    // (Fighting 36: while her missile flies she waits under water.)
    const want = (d.down || (contentOf(e, missile)?.flying && missileOn(st.stage)?.phase !== 'breath')) && filmShown() <= 0 ? 1 : 0;
    if (st.k !== want) {
      st.k = Math.max(0, Math.min(1, st.k + Math.sign(want - st.k) * dt * 1.3));
      if (st.id !== null) setDive(st.stage, st.id, st.k * st.k * (3 - 2 * st.k));
    }
    if (st.k > 0.02 && v) {
      const yaw = (v.boat.heading * Math.PI) / 180 + Math.PI, sin = Math.sin(yaw), cos = Math.cos(yaw), { x, z } = v.boat;
      const spawn = (mesh: () => MeshData): InstanceHandle => st.stage.spawnMesh(mesh(), HIDDEN);
      const u = (st.shape ??= { hull: spawn(underMesh), lights: spawn(underLights), beam: spawn(underBeam), screw: spawn(underScrew), scope: spawn(periscopeMesh) });
      // (Her drawing comes up as she goes down through the surface: it is there by the time her own back is under.)
      const s = Math.min(1, st.k * 1.4);
      place(x, SEA_Y + 0.02, z, yaw, s, 1, s, st.m);
      u.hull.setMatrix(st.m);
      u.hull.setParams(0.86);
      u.lights.setMatrix(st.m);
      u.lights.setParams(1);
      place(x, SEA_Y + 0.016, z, yaw, s, 1, s, st.m);
      u.beam.setMatrix(st.m);
      u.beam.setParams(0.3);
      st.turn += dt * (3 + 5 * Math.abs(v.boat.speed));
      const across = Math.cos(st.turn);
      place(x + sin * SCREW_Z * s, SEA_Y + 0.02, z + cos * SCREW_Z * s, yaw, (0.25 + 0.75 * Math.abs(across)) * s, 1, s, st.m);
      u.screw.setMatrix(st.m);
      u.screw.setParams(0.9);
      place(x + sin * (TOWER_Z + 0.08), SEA_Y + 0.02 - (1 - st.k) * 0.9, z + cos * (TOWER_Z + 0.08), yaw, 1, 1, 1, st.m);
      u.scope.setMatrix(st.m);
      u.scope.setParams(0.9);
      if ((st.bubbles -= dt) <= 0) {
        const n = st.n++, going = st.k < 1;
        st.bubbles = going ? 0.06 : 0.09;
        if (going) {
          const a = n * 2.4, bx = x + Math.cos(a) * 0.75, bz = z + Math.sin(a) * 1.2;
          st.fx.play('life-crown', () => crownMesh(6), 0.7, (t, o) => {
            const w = 0.55 * (0.5 + t) * Math.min(1, (1 - t) * 3);
            place(bx, SEA_Y - 0.03, bz, a, w, Math.max(0.01, w * 1.1 * Math.sin(Math.PI * t)), w, o);
          });
        } else {
          // Her line of bubbles: out of her stern one after another, left where they rose, a little to this side and that.
          const side = Math.sin(n * 1.9) * 0.16, bx = x - sin * 2.3 + cos * side, bz = z - cos * 2.3 - sin * side, big = 0.15 + 0.13 * ((n * 7) % 5) / 4;
          st.fx.play('boat-bubble', bubbleMesh, 2.6, (t, o) => {
            const w = big * Math.min(1, t * 8 + 0.2) * (0.8 + 0.5 * t) * Math.min(1, (1 - t) * 6), sway = Math.sin(t * 9 + n) * 0.05;
            place(bx + cos * sway, SEA_Y + 0.022, bz - sin * sway, 0, w, 1, w, o);
          });
        }
      }
    } else if (st.shape) for (const h of Object.values(st.shape)) h.setMatrix(HIDDEN);
    for (const c of d.charges) {
      if (!st.seen.has(c)) {
        st.seen.add(c);
        for (let i = 0; i < 3; i++) st.fx.play('life-crown', () => crownMesh(6), 0.6, (t, o) => place(c.x + i * 0.4 - 0.4, SEA_Y - 0.03, c.z, i, 0.4 * (1 - t), 0.4 * Math.sin(Math.PI * t) + 0.01, 0.4 * (1 - t), o), i * 0.12);
      }
      if (c.blew === null || st.blown.has(c)) continue;
      st.blown.add(c);
      const f = (e as Partial<Pick<Empire, 'foes'>>).foes?.().find((q) => q.id === c.foe);
      splashAt(st.fx, st.stage, c.x, c.z, 2.6);
      for (let i = 0; i < 4; i++) splashAt(st.fx, st.stage, c.x + Math.cos(i * 1.6) * 1.3, c.z + Math.sin(i * 1.6) * 1.3, 1.1);
      hitAt(st.fx, st.stage, c.x, SEA_Y + 0.5, c.z, { kill: !f || f.taken >= f.hits, ship: true });
    }
  },
  dispose(st) {
    if (st.id !== null) setDive(st.stage, st.id, 0);
    if (st.shape) for (const h of Object.values(st.shape)) h.release();
    st.fx.release();
  },
});
