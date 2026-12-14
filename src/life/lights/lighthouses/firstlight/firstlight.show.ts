// Firstlight as it is seen (Lighthouses 06): the plain tower on its wild headland, and beside it the keeper's
// hut and the keeper's store, a stack of pale blocks on a pallet. Dead, the hut is shuttered and still and the
// stack waits by it. Lit, the shutters stand open and the window is warm, the keeper stands at the door, and the
// stack is gone home (it is the gift: 24 blocks into the store, said once by the gift's pill).
//
// It speaks for number 1 through the slot (../slot.ts) without `tower`: the finds draw their plain tower and its
// fire, beam and pennant, and this draws only what stands beside it. It has nothing to carry, so it is never
// contested and no plain foot is ever drawn here. The hut and the stack stand on the land to either hand of the
// tower, each square on a column of its own, never on its landing side and liked on the side the town is seen
// from, the hut's door turned (a quarter turn at a time) out from the tower and toward the usual view.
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
/**
 * Where things may stand: a whole column whose middle is this far from the tower's (its own column and the ones
 * it touches are too near), not within `landing` of the landing side's bearing, and `apart` from each other;
 * `seaward`: how much a column toward the sea she lies off is liked over one behind the tower (where it hides);
 * `view`: how much a column on the side the town is first seen from (the camera's own bearing, `seen`) is liked;
 * `level`: what each column below the tower's foot costs (the hut stands on the tower's own ledge where it can);
 * `boat`: how far out on the landing side she lies when the relight is offered, her pill over her mast; a column
 * within `clear` of her across the screen and beyond her (so the pill would hang over its roof) costs `under`;
 * `behind`: a column beyond the tower within this of it across the screen is hidden by it, and is never taken;
 * `by`: what each column away from the hut costs the stack (it stands beside the hut where it can).
 */
const SPOT = { near: 1.3, far: 3.3, landing: 1.0, apart: 1.2, seaward: 1.2, view: 1.4, seen: Math.PI / 4, level: 3, boat: 3, clear: 2, under: 4, behind: 0.9, by: 0.6 } as const;
/** The stack's blocks: one block's size, and the courses of (across, deep) on the pallet. */
const BLOCK = 0.19;
const STACK: readonly (readonly [number, number])[] = [[3, 2], [3, 2], [2, 2], [1, 1]];
/** Weathered, sea-silvered timber under a lighter faded shingle, so the hut reads as a little house on the pale cliff. */
const LOOK = { wall: '#b6a084', wallLit: '#c09a70', roof: '#a8735d', shutter: '#7a6350', door: '#5b4535', footing: '#a49c8e', pane: '#ffc66e', pallet: PRICE_LOOK.post } as const;

/**
 * The keeper's hut, door on +Z: a low pale stone footing inside its own column (it stands on a flat column top, so
 * it needs no depth, and a wider one hung down the cliff as a dark plinth), plank walls, a gabled roof, a chimney.
 */
function hutMesh(lit: boolean): MeshData {
  return cached(`firstlight-hut-${lit ? 'lit' : 'dead'}`, () => {
    const b = new MeshBuilder({ ink: 'firstlight-hut' });
    const { w, d, eaves, over, ridge } = HUT;
    b.setColor(LOOK.footing).setPattern(PATTERN.stone).setInk('footing');
    b.boxAt([0, -0.04, 0], [2 * w + 0.06, 0.14, 2 * d + 0.06]);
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
  /** Its door's way: a quarter turn out from the tower and toward the usual view (never turned to the tower). */
  yaw: number;
}

/** The turn from `a` to `b`, in -PI..PI. */
const turnTo = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** The quarter turn nearest a yaw (the hut and the stack sit square on their column). */
export const square = (yaw: number): number => Math.round(yaw / (Math.PI / 2)) * (Math.PI / 2);

/**
 * The door's way for a column at `bearing` from the tower: a quarter turn that looks out from the tower (never at
 * it), the one most toward the usual view so the door and the shutters are seen, a side that rises into a wall
 * last (`wall`: 2 if even the best one does).
 */
function doorWay(shape: ShapePlan, x: number, y: number, z: number, bearing: number): { yaw: number; wall: number } {
  let best = { yaw: square(bearing), wall: 2 }, score = -Infinity;
  for (let k = 0; k < 4; k++) {
    const yaw = (k * Math.PI) / 2;
    if (Math.cos(yaw - bearing) < 0.1) continue;
    const wall = groundY(shape, x + Math.round(Math.sin(yaw)), z + Math.round(Math.cos(yaw))) > y + CELL_H * 0.01 ? 2 : 0;
    const s = Math.cos(yaw - SPOT.seen) + Math.cos(yaw - bearing) * 0.5 - wall;
    if (s > score) {
      score = s;
      best = { yaw, wall };
    }
  }
  return best;
}

/**
 * A column beside the tower for the hut or the stack (each fits on one column): land, no higher than the tower's
 * foot, near it but not on its landing side, not hidden behind the tower from the usual view, and clear of `not`.
 * On the foot's own level first, then nearest, most seaward and on the side the town is seen from; a column under
 * where her relight pill hangs, or whose every door side rises into a wall, loses; the stack likes the hut's side.
 * Its middle at its top; null: none.
 */
export function spotBeside(shape: ShapePlan, foot: { x: number; y: number; z: number }, front: number, not: Spot | null): Spot | null {
  const cx = Math.floor(foot.x), cz = Math.floor(foot.z);
  let best: Spot | null = null, score = Infinity;
  const r = Math.ceil(SPOT.far);
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx + 0.5, z = cz + dz + 0.5;
    const d = Math.hypot(x - foot.x, z - foot.z);
    if (d < SPOT.near || d > SPOT.far) continue;
    const bearing = Math.atan2(x - foot.x, z - foot.z), turn = turnTo(front, bearing);
    if (Math.abs(turn) < SPOT.landing) continue;
    if (not && Math.hypot(x - not.x, z - not.z) < SPOT.apart) continue;
    const y = groundY(shape, x, z);
    if (y < CELL_H * 0.99 || y > foot.y + CELL_H * 0.01) continue;
    const { yaw, wall } = doorWay(shape, x, y, z, bearing);
    // Across the screen and toward the camera from the usual view (its bearing `seen`), against the tower and her.
    const across = d * Math.sin(bearing - SPOT.seen), toward = d * Math.cos(bearing - SPOT.seen);
    if (toward < 0 && Math.abs(across) < SPOT.behind) continue;
    const boatAcross = SPOT.boat * Math.sin(front - SPOT.seen), boatToward = SPOT.boat * Math.cos(front - SPOT.seen);
    const under = toward < boatToward && Math.abs(across - boatAcross) < SPOT.clear ? SPOT.under : 0;
    const by = not ? Math.hypot(x - not.x, z - not.z) * SPOT.by : 0;
    const s = d + wall + under + by + ((foot.y - y) / CELL_H) * SPOT.level - Math.cos(turn) * SPOT.seaward - Math.cos(bearing - SPOT.seen) * SPOT.view;
    if (s < score) {
      score = s;
      best = { x, y, z, yaw };
    }
  }
  return best;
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
  const hut = spotBeside(shape, foot, front, null);
  if (hut) {
    const face = hut.yaw;
    const h = st.stage.spawnMesh(hutMesh(lit), place(hut.x, hut.y, hut.z, face, 1, 1, 1, M));
    if (lit) h.setParams(1);
    st.things.push(h);
    if (lit) {
      // The keeper on the step of his door (still on the hut's own column), looking out to sea.
      const fx = Math.sin(face), fz = Math.cos(face), out = HUT.d + 0.1;
      const x = hut.x + fz * HUT.door + fx * out, z = hut.z - fx * HUT.door + fz * out;
      const k = new Walker(st.stage, 1 + seen.n * 7919, 0);
      k.at({ x, y: hut.y, z }, face);
      st.keeper = k;
    }
  }
  if (lit) return;
  const stack = spotBeside(shape, foot, front, hut);
  if (stack) st.things.push(st.stage.spawnMesh(stackMesh(), place(stack.x, stack.y, stack.z, stack.yaw + 0.3, 1, 1, 1, M)));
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
