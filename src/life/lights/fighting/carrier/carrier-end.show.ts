// (Look 10, for Fighting 48) What bursts, burns and boils as her aircraft carrier goes down (./end.ts says when and where). All of
// it is made while she sails, a mesh a frame. Owner: Look.

import { SEA_Y } from '@/core/grid';
import type { Mat4, Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { place } from '@/life/motion/pose';
import { MID } from '@/parts/actors/ships/carrier/carrier';
import { coalMesh } from '@/parts/actors/ships/warships/iron';
import { flameMesh } from '@/parts/lights/battle';
import { splashAt, warmHits } from '../blast/hit';
import { shakeView } from '../blast/shake';
import { readySmall, smallBlast } from '../blast/small/small.show';
import { BEATS, carriersOf, FIRES, type Ending } from './end';

interface State {
  stage: LifeStage;
  fx: Fx;
  todo: (() => void)[] | null;
  flames: InstanceHandle[];
  /** Up to where of its end each has been played. */
  played: WeakMap<Ending, number>;
  lit: boolean;
  puff: number;
  boil: number;
  n: number;
  clock: number;
  m: Mat4;
}
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** A point of Look's plan on her, in the world. */
const on = (m: Mat4, [x, y, q]: Vec3): { x: number; y: number; z: number } => {
  const z = q + MID;
  return { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
};

function ends(st: State, e: Ending, t: number, dt: number, wind: { dirX: number; dirZ: number; strength: number }): void {
  const from = st.played.get(e) ?? -1;
  st.played.set(e, t);
  for (const b of BEATS) {
    if (b.at > t || b.at <= from) continue;
    const q = on(e.m, b.q);
    if (b.wet) splashAt(st.fx, st.stage, q.x, q.z, b.big);
    else smallBlast(st.stage, { x: q.x, y: Math.min(SEA_Y + 2.9, Math.max(SEA_Y + 0.3, q.y)), z: q.z, big: b.big, brisk: 1.6 });
    if (b.shake) shakeView(st.stage, b.shake);
  }
  // Fires on her deck till the sea has them, and their black smoke.
  st.lit = true;
  const burning = st.flames.map((h, i) => {
    const q = on(e.m, FIRES[i]!), up = t > 0.2 + i * 0.5 && q.y > SEA_Y + 0.1, k = 1.9 * (0.85 + 0.2 * Math.sin(st.clock * 11 + i * 2) + 0.1 * Math.sin(st.clock * 17.3 + i));
    h.setMatrix(up ? place(q.x, q.y - 0.05, q.z, i * 1.7 + Math.floor(st.clock * 8) * 0.9, k, k * 1.2, k, st.m) : HIDDEN);
    return up ? q : null;
  }).filter((q) => q !== null);
  st.puff -= dt;
  if (st.puff <= 0 && burning.length) {
    const n = st.n++, q = burning[n % burning.length]!, look = n % 4;
    st.puff = 0.11;
    st.fx.play(`coal${look}`, () => coalMesh(look), 3, (u, m) => {
      const k = 0.34 * (1.7 + 3.1 * u ** 0.7) * (u > 0.65 ? (1 - u) / 0.35 : 1), far = (1.6 + 2.4 * wind.strength) * u * 1.5;
      place(q.x + wind.dirX * far, q.y + 0.4 + 2.1 * (1 - (1 - u) ** 2), q.z + wind.dirZ * far, n * 2.3, k, k * 0.9, k, m);
    });
  }
  // The sea boils along the line where she goes in.
  st.boil -= dt;
  if (st.boil <= 0 && t > 1.6) {
    const n = st.n++, bow = on(e.m, [0, 1, 11]), aft = on(e.m, [0, 1, -11]), rise = aft.y - bow.y, f = rise > 0.5 ? Math.min(1, Math.max(0, (SEA_Y - bow.y) / rise)) : 0.2 + 0.3 * rand(n, 'line');
    const c = on(e.m, [(rand(n, 'cx') < 0.5 ? 1 : -1) * (1.9 + rand(n, 'cw')), 0.5, 11 - 22 * f + 2 * (rand(n, 'cz') - 0.5)]);
    splashAt(st.fx, st.stage, c.x, c.z, 0.35 + 0.3 * rand(n, 'cs'));
    st.boil = 0.24;
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.carrier-end',
  // (After the fleet has laid her.)
  order: 49,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), todo: null, flames: [], played: new WeakMap(), lit: false, puff: 0, boil: 0, n: 0, clock: 0, m: [...HIDDEN] }),
  sync() {},
  update(st, dt, signals) {
    const all = carriersOf(st.stage);
    if (!all?.size && !st.todo) return;
    st.clock += dt;
    st.fx.step(dt);
    st.todo ??= [
      ...FIRES.map(() => () => void st.flames.push(st.stage.spawnMesh(flameMesh(), HIDDEN))),
      ...[0, 1, 2, 3].map((i) => () => st.fx.warm(`coal${i}`, () => coalMesh(i))),
      () => warmHits(st.fx),
      () => readySmall(st.stage),
    ];
    st.todo.shift()?.();
    let any = false;
    for (const [id, e] of all ?? []) {
      if (!e.fresh) {
        all!.delete(id);
        continue;
      }
      e.fresh = false;
      if (e.t === null) continue;
      any = true;
      ends(st, e, e.t, dt, signals.wind(e.m[12]!, e.m[14]!));
    }
    if (st.lit && !any) {
      st.lit = false;
      for (const h of st.flames) h.setMatrix(HIDDEN);
    }
  },
  dispose(st) {
    st.fx.release();
    for (const h of st.flames) h.release();
  },
});
