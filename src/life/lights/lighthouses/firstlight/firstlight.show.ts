// Firstlight as it is seen (Lighthouses 06): the plain tower on its wild headland, and beside it the keeper's
// hut and the keeper's store, a stack of pale blocks on a pallet. Dead, the hut is shuttered and dark and the
// stack waits by it. Lit, the shutters stand open and the window is warm, the keeper stands at the door, and the
// stack is gone home (it is the gift: 24 blocks into the store, said once by the gift's pill).
//
// It speaks for number 1 through the slot (../slot.ts) without `tower`: the finds draw their plain tower and its
// fire, beam and pennant, and this draws only what stands beside it. It has nothing to carry, so it is never
// contested and no plain foot is ever drawn here. The hut and the stack stand on the land to either hand of the
// tower, never on its landing side, the hut's door turned to the sea she lies off so it reads from the helm.
// Caps: one hut, one stack, one keeper.

import { CELL_H } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { groundY } from '@/life/lights/paths';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { FINDS_LOOK, PRICE_LOOK } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { drawLighthouse, type LighthouseSeen } from '../slot';
import { Walker } from '@/life/lights/walker';
import { N } from './firstlight.rules';

const M = new Array<number>(16).fill(0);
/** The hut: its walls' half-width and half-depth, the eaves' height, the roof's overhang and the ridge over the eaves. */
const HUT = { w: 0.46, d: 0.36, eaves: 0.62, over: 0.1, ridge: 0.34, door: -0.2, window: 0.2 } as const;
/** Where things may stand: out from the tower's middle, and the turns from its landing side tried in order. */
const SPOT = { out: [1.6, 1.95], turns: [1.65, -1.65, 2.2, -2.2, 1.15, -1.15, 2.75, -2.75], apart: 1.25 } as const;
/** The stack's blocks: one block's size, and the courses of (across, deep) on the pallet. */
const BLOCK = 0.19;
const STACK: readonly (readonly [number, number])[] = [[3, 2], [3, 2], [2, 2], [1, 1]];
const LOOK = { wall: '#6a5d50', wallLit: '#9a7656', roof: '#5b4a43', shutter: '#4a3d31', door: '#3a2f27', pane: '#ffc66e', pallet: PRICE_LOOK.post } as const;

/** The keeper's hut, door on +Z: a stone footing (deep, for a sloping headland), plank walls, a gabled roof and a chimney. */
function hutMesh(lit: boolean): MeshData {
  return cached(`firstlight-hut-${lit ? 'lit' : 'dead'}`, () => {
    const b = new MeshBuilder({ ink: 'firstlight-hut' });
    const { w, d, eaves, over, ridge } = HUT;
    b.setColor(FINDS_LOOK.towerDark).setPattern(PATTERN.stone).setInk('footing');
    b.boxAt([0, -0.5, 0], [2 * w + 0.12, 0.6, 2 * d + 0.12]);
    b.setColor(lit ? LOOK.wallLit : LOOK.wall).setPattern(PATTERN.planks).setInk('walls');
    b.boxAt([0, 0.1, 0], [2 * w, eaves - 0.1, 2 * d]);
    // The gables under the roof's ends.
    const apex = eaves + ridge * (d / (d + over));
    b.tri([w, eaves, d], [w, eaves, -d], [w, apex, 0]);
    b.tri([-w, eaves, -d], [-w, eaves, d], [-w, apex, 0]);
    b.setColor(LOOK.door).setInk('door');
    b.boxAt([HUT.door, 0.1, d], [0.22, 0.42, 0.04]);
    if (lit) {
      // The window warm, its shutters folded back to either side.
      b.setColor(LOOK.pane).setPattern(PATTERN.glow).setInk('pane');
      b.boxAt([HUT.window, 0.3, d], [0.2, 0.18, 0.03]);
      b.setColor(LOOK.shutter).setPattern(PATTERN.planks).setInk('shutters');
      for (const s of [-1, 1]) b.boxAt([HUT.window + s * 0.17, 0.29, d + 0.01], [0.11, 0.2, 0.03]);
    } else {
      // Shuttered: two boards closed over the window, a dark bar across them.
      b.setColor(LOOK.shutter).setPattern(PATTERN.planks).setInk('shutters');
      b.boxAt([HUT.window, 0.29, d], [0.24, 0.2, 0.04]);
      b.setColor(FINDS_LOOK.iron).setPattern(PATTERN.metal).setInk('bar');
      b.boxAt([HUT.window, 0.37, d + 0.025], [0.3, 0.03, 0.02]);
    }
    // The roof: two slopes from the eaves to the ridge along X.
    b.setColor(LOOK.roof).setPattern(PATTERN.shingles).setInk('roof');
    const rw = w + over, rd = d + over, top = eaves + ridge;
    b.quad([-rw, eaves, rd], [rw, eaves, rd], [rw, top, 0], [-rw, top, 0]);
    b.quad([rw, eaves, -rd], [-rw, eaves, -rd], [-rw, top, 0], [rw, top, 0]);
    b.quad([-rw, eaves, -rd], [rw, eaves, -rd], [rw, eaves, rd], [-rw, eaves, rd]);
    b.setColor(lit ? FINDS_LOOK.towerWarm : FINDS_LOOK.tower).setPattern(PATTERN.stone).setInk('chimney');
    b.boxAt([w - 0.16, eaves, -d / 2], [0.14, ridge + 0.12, 0.14]);
    return b.build();
  });
}

/** The keeper's store: pale blocks in courses on a low pallet, each block a little turned. */
function stackMesh(): MeshData {
  return cached('firstlight-stack', () => {
    const b = new MeshBuilder({ ink: 'firstlight-stack' });
    b.setColor(LOOK.pallet).setPattern(PATTERN.planks).setInk('pallet');
    b.boxAt([0, 0, 0], [3 * BLOCK + 0.1, 0.06, 2 * BLOCK + 0.1]);
    STACK.forEach(([across, deep], up) => {
      for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++) {
        const at: Vec3 = [(i - (across - 1) / 2) * BLOCK, 0.06 + up * BLOCK, (j - (deep - 1) / 2) * BLOCK];
        b.setColor((i + j + up) % 2 ? PRICE_LOOK.blockShade : PRICE_LOOK.block).setPattern(PATTERN.stone).setInk('blocks');
        b.at(place(at[0], at[1], at[2], ((i * 7 + j * 3 + up * 5) % 5 - 2) * 0.03), () => b.boxAt([0, 0, 0], [BLOCK - 0.01, BLOCK - 0.005, BLOCK - 0.01]));
      }
    });
    return b.build();
  });
}

interface Spot {
  x: number;
  y: number;
  z: number;
}

/**
 * A place on the land beside the tower for something `half` across: tried at each turn from the landing side
 * and each distance out, the first whose four corners are all land, none lower than the middle by more than a
 * step, and clear of `not`. Its height is the highest corner (a footing goes down to the rest). Null: none.
 */
export function spotBeside(shape: ShapePlan, foot: { x: number; y: number; z: number }, front: number, half: number, not: Spot | null): Spot | null {
  for (const out of SPOT.out) for (const turn of SPOT.turns) {
    const a = front + turn;
    const x = foot.x + Math.sin(a) * out, z = foot.z + Math.cos(a) * out;
    if (not && Math.hypot(x - not.x, z - not.z) < SPOT.apart) continue;
    const ys = [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]].map(([i, j]) => groundY(shape, x + i! * half, z + j! * half));
    const lo = Math.min(...ys), hi = Math.max(...ys);
    if (lo < CELL_H * 0.99 || hi - lo > CELL_H * 1.01 || hi > foot.y + CELL_H * 1.01) continue;
    return { x, y: hi, z };
  }
  return null;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  seen: LighthouseSeen | null;
  stale: boolean;
  things: InstanceHandle[];
  keeper: Walker | null;
  off: () => void;
}

function clear(st: State): void {
  for (const h of st.things) h.release();
  st.things = [];
  st.keeper?.release();
  st.keeper = null;
}

function draw(st: State): void {
  clear(st);
  const seen = st.seen, shape = st.shape;
  if (!seen || !shape) return;
  const { foot, front } = seen;
  const lit = seen.state === 'lit';
  const hut = spotBeside(shape, foot, front, HUT.w + 0.06, null);
  if (hut) {
    const h = st.stage.spawnMesh(hutMesh(lit), place(hut.x, hut.y, hut.z, front, 1, 1, 1, M));
    if (lit) h.setParams(1);
    st.things.push(h);
    if (lit) {
      // The keeper at the door, looking out to sea.
      const fx = Math.sin(front), fz = Math.cos(front), out = HUT.d + 0.2;
      const x = hut.x + fz * HUT.door + fx * out, z = hut.z - fx * HUT.door + fz * out;
      const k = new Walker(st.stage, 1 + seen.n * 7919, 0);
      k.at({ x, y: Math.min(hut.y, groundY(shape, x, z)), z }, front);
      st.keeper = k;
    }
  }
  if (lit) return;
  const stack = spotBeside(shape, foot, front, 0.4, hut);
  if (stack) st.things.push(st.stage.spawnMesh(stackMesh(), place(stack.x, stack.y, stack.z, front + 0.3, 1, 1, 1, M)));
}

export default defineSystem<State>({
  id: 'lights.lighthouses.firstlight',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, seen: null, stale: false, things: [], keeper: null, off: () => {} };
    st.off = drawLighthouse({
      n: N,
      show(seen, stage) {
        if (stage !== st.stage) return;
        // Only a change of state draws again (the gift and the price change nothing here); null takes it all away.
        if (seen && st.seen && st.seen.state === seen.state && st.seen.foot.x === seen.foot.x && st.seen.foot.z === seen.foot.z) return;
        st.seen = seen;
        st.stale = true;
      },
    });
    return st;
  },
  sync(st, next) {
    if (st.shape === next.shape) return;
    st.shape = next.shape;
    st.stale = true;
  },
  update(st, dt) {
    if (st.stale) {
      st.stale = false;
      draw(st);
    }
    st.keeper?.update(dt);
  },
  dispose(st) {
    st.off();
    clear(st);
  },
});
