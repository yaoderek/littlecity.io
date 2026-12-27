// The World Tree as it is seen (World 20). Owner: World.
//
// Its body (./body.ts) is drawn over its bones (../world-tree.ts), which are lifted out of the world and not drawn; near by it has
// its birds, its leaves on the air and light coming down through it (./life.ts).

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Hollow } from '@/life/lights/fighting/wonder-fights/colossus/giant';
import { appView, mapK } from '@/life/lights/view';
import { lifeLow, phoneSized } from '@/life/quality';
import type { ShapePlan } from '@/resolve/plan';
import { slotBox, slotOf } from '@/world/big/chart';
import { Body, tellTree, type Look } from './body';
import { Lively } from './life';
import { BONE, C } from './shape';
import { canWait } from '@/life/lights/late';

/** Drawn finely within this many columns of the eye (and, once it is, till this many); it moves within this many. */
const NEAR = 175, KEEP = 200, MOVES = 230;
/** It is first made when the eye comes this near: from home it is under the mist, and a phone keeps nothing of it. */
const FIRST = 380;

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  body: Body | null;
  hollow: Hollow | null;
  life: Lively | null;
  near: boolean;
  /** (The town it was last looked for in.) */
  sought: ShapePlan | null;
  /** Seconds it has been asked about. */
  age: number;
}

/** Its bones: arches of their own tone, in its slot (null: it does not stand, or not as this tree is built). */
function bonesIn(shape: ShapePlan): CellKey[] | null {
  const slot = slotOf('world-tree');
  if (!slot) return null;
  const [x0, z0, x1, z1] = slotBox(slot), out: CellKey[] = [];
  for (const [c, b] of shape.world.blocks) if (b.kind === 'arch' && b.color === BONE && keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1) out.push(c);
  return out.length > 100 ? out : null;
}
/** How far the eye is from it, columns: an eye's own place, or how far off the builder's view is as if it were one. */
function away(x: number, z: number): number {
  const view = appView(), eye = (view?.getEyeCamera?.() as { eye?: readonly number[] } | null | undefined)?.eye;
  if (eye) return Math.hypot(eye[0]! - x, eye[2]! - z);
  const cam = view?.getCamera?.() as { zoom: number; target?: readonly number[] } | undefined;
  if (!cam?.target) return 0;
  // (Zoomed out it is small wherever the view's middle is.)
  return mapK() > 0.5 ? Infinity : Math.max(0, Math.hypot(cam.target[0]! - x, cam.target[2]! - z) - 60) + 130 / Math.max(0.2, cam.zoom);
}

export default defineSystem<State>({
  id: 'lights.world-tree',
  // (Before the falls ../falling: what they ask of it is as this frame has it.)
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, shape: null, body: null, hollow: null, life: null, near: false, sought: null, age: 0 }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    const shape = st.shape;
    if (!shape || !empireOf(st.stage)) return;
    const slot = slotOf('world-tree');
    if (!slot) return;
    const [x0, z0] = slotBox(slot), far = away(x0 + C + 0.5, z0 + C + 0.5);
    if (!st.body) {
      // (Platform 36) Not in the start's own frames, unless she opens beside it.
      if (st.sought === shape || far > FIRST || ((st.age += dt) < 6 && far > KEEP)) return;
      if (canWait(x0 + C, z0 + C)) return;
      st.sought = shape;
      const bones = bonesIn(shape);
      if (!bones) return;
      tellTree(st.stage, (st.body = new Body(st.stage, bones, shape, x0, z0)));
      st.hollow = new Hollow(st.stage, bones);
    }
    const b = st.body;
    st.near = far < (st.near ? KEEP : NEAR);
    const look: Look = !st.near ? 'far' : phoneSized() || lifeLow() ? 'phone' : 'near';
    b.sync(shape);
    b.step(dt, look, signals, far < MOVES);
    // (Its bones stand for it till it is made.)
    if (b.made) st.hollow!.empty(shape);
    if (st.near && b.made) (st.life ??= new Lively(st.stage, b)).step(dt, signals);
    else if (st.life) {
      st.life.release();
      st.life = null;
    }
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.tree !== b) lc.tree = b;
  },
  dispose(st) {
    st.life?.release();
    st.body?.release();
    st.hollow?.release();
    tellTree(st.stage, null);
  },
});
