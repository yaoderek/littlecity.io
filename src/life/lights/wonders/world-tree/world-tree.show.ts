// The World Tree as it is seen (World 20). Owner: World.
//
// Its wood (./wood.ts) and its leaves (./leaves.ts) are drawn here over its bones (../world-tree.ts), which are lifted out of the
// world and not drawn. It is made a part a frame, and only once she is near enough to see it.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Hollow } from '@/life/lights/fighting/wonder-fights/colossus/giant';
import type { ShapePlan } from '@/resolve/plan';
import { slotBox, slotOf } from '@/world/big/chart';
import { crownLeaves, crownParts, gardenLeaves } from './leaves';
import { hollowsMesh, ledgeMesh, vinesMesh } from './hung';
import { BONE, C, ledgeCells, LEDGES, LIMBS } from './shape';
import { boughMesh, rootsMesh, trunkMesh } from './wood';

interface Part { mesh: MeshData; h: InstanceHandle }
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  /** Its bones where it stands (null: it does not, or not as this tree is built). */
  bones: CellKey[] | null;
  hollow: Hollow | null;
  parts: Part[];
  making: Generator<MeshData, void> | null;
  made: boolean;
}

function* parts(shape: ShapePlan, x0: number, z0: number): Generator<MeshData, void> {
  yield trunkMesh();
  yield rootsMesh();
  yield hollowsMesh();
  for (const [k, l] of LEDGES.entries()) if (ledgeCells(l).every(([x, y, z]) => shape.world.blocks.has(key(x0 + x, y, z0 + z)))) yield ledgeMesh(l, k);
  const stands = LIMBS.map((l) => { const [x, y, z] = l.nodes[l.nodes.length - 1]!; return shape.world.blocks.has(key(x0 + x, y, z0 + z)); });
  for (const [k, l] of LIMBS.entries()) if (stands[k]) {
    yield boughMesh(l, k);
    yield gardenLeaves(l, k);
    yield vinesMesh(l, k);
  }
  for (const [k, list] of crownParts().entries()) yield crownLeaves(list, k);
}

/** Its bones: arches of their own tone, in its slot. */
function bonesIn(shape: ShapePlan): CellKey[] | null {
  const slot = slotOf('world-tree');
  if (!slot) return null;
  const [x0, z0, x1, z1] = slotBox(slot), out: CellKey[] = [];
  for (const [c, b] of shape.world.blocks) if (b.kind === 'arch' && b.color === BONE && keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1) out.push(c);
  return out.length > 100 ? out : null;
}

export default defineSystem<State>({
  id: 'lights.world-tree',
  create: (ctx) => ({ stage: ctx.stage, shape: null, bones: null, hollow: null, parts: [], making: null, made: false }),
  sync(st, next) {
    if (st.shape === next.shape) return;
    st.shape = next.shape;
    if (!st.bones && empireOf(st.stage)) st.bones = bonesIn(next.shape);
  },
  update(st) {
    if (!st.shape || !empireOf(st.stage)) return;
    st.bones ??= bonesIn(st.shape);
    if (!st.bones) return;
    const [x0, z0] = slotBox(slotOf('world-tree')!);
    if (!st.made) {
      st.making ??= parts(st.shape, x0, z0);
      const till = performance.now() + 5;
      while (performance.now() < till) {
        const next = st.making.next();
        if (next.done) { st.made = true; st.making = null; break; }
        if (!next.value.position.length) continue;
        st.parts.push({ mesh: next.value, h: st.stage.spawnMesh(next.value, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x0 + C + 0.5, 0, z0 + C + 0.5, 1]) });
      }
      if (st.made) {
        const n = st.parts.reduce((a, p) => a + p.mesh.position.length / 9, 0);
        (globalThis as { __tree?: unknown }).__tree = { parts: st.parts.length, triangles: n };
      }
    }
    (st.hollow ??= new Hollow(st.stage, st.bones)).empty(st.shape);
  },
  dispose(st) {
    for (const p of st.parts) p.h.release();
    st.hollow?.release();
  },
});
