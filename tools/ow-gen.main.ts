// One world: Node numbers for the big world (generation, a whole resolve, an edit's resolve).
import { key, keyX, keyZ, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { createStagedResolver } from '@/resolve/staged';
import { createDistrictResolver, districtsOf } from '@/resolve/districts';
import { generateOneWorld, withMapSize, type Stamp } from '@/townmaker/oneworld';
import { buildScenario } from '@/scenario';
import { findScenario } from '@/scenario/discover';

/** DENSE=n: the bench town on the first n landmasses (the stress world). */
const stamps = (): Stamp[] => {
  const n = Number(process.env.DENSE ?? 0);
  if (!n) return [];
  const built = withMapSize(48, () => buildScenario(findScenario('bench-2000')!));
  return Array.from({ length: n }, () => ({ world: built.world, terrain: built.terrain }));
};
import { applyEdit, canApply } from '@/world/world';

const med = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN;
export function main(size = 256, towns = 4, n = 20): void {
  setMapSize(size);
  let t0 = performance.now();
  const ow = generateOneWorld(5, size, towns, stamps());
  console.log(`generate ${(performance.now() - t0).toFixed(0)} ms: ${ow.lands.length} lands, ${ow.world.blocks.size} blocks`);
  const r = process.env.WHOLE ? createStagedResolver(ow.terrain) : createDistrictResolver(ow.terrain);
  console.log('districts', districtsOf(ow.world, ow.terrain).list.map((d) => d.box.join(',')).join(' | '));
  t0 = performance.now();
  const shape = r.update(ow.world);
  const t1 = performance.now();
  const d = r.poll()!;
  const t2 = performance.now();
  console.log(`first shape ${(t1 - t0).toFixed(0)} ms (${shape.structures.size} structures), first dressing ${(t2 - t1).toFixed(0)} ms (${d.dressing.props.length} props, ${d.dressing.actors.length} actors, nav ${d.dressing.nav.nodes.length} nodes)`);
  // Edits beside the first town.
  const land = ow.lands[0]!;
  const built = new Set([...ow.world.blocks.keys()].map((c) => keyX(c) + keyZ(c) * size));
  const spots: number[] = [];
  for (const c of land.columns) {
    if (ow.terrain.material[c] !== MAT.grass || built.has(c)) continue;
    if (!(built.has(c + 1) || built.has(c - 1) || built.has(c + size) || built.has(c - size))) continue;
    spots.push(key(c % size, ow.terrain.height[c]!, Math.floor(c / size)));
  }
  const sh: number[] = [], dr: number[] = [];
  let w = ow.world;
  for (let i = 0; i < n && i < spots.length; i++) {
    const e = { type: 'placeBlock', cell: spots[(i * 7) % spots.length]!, kind: 'house', color: 'auto', from: null } as const;
    if (!canApply(w, ow.terrain, e).ok) continue;
    const w2 = applyEdit(w, ow.terrain, e);
    let a = performance.now();
    r.update(w2);
    sh.push(performance.now() - a);
    a = performance.now();
    r.poll();
    dr.push(performance.now() - a);
    w = w2;
  }
  console.log(`edit: shape median ${med(sh).toFixed(1)} ms worst ${Math.max(...sh).toFixed(1)}; dressing median ${med(dr).toFixed(1)} worst ${Math.max(...dr).toFixed(1)} (${sh.length} edits)`);
}

/** Memory held by the resolved big world (heap and typed-array buffers, MB). */
export function memory(size = 256, towns = 4): void {
  const gc = (globalThis as { gc?: () => void }).gc;
  setMapSize(size);
  const ow = generateOneWorld(5, size, towns, stamps());
  gc?.();
  const m0 = process.memoryUsage();
  const r = process.env.WHOLE ? createStagedResolver(ow.terrain) : createDistrictResolver(ow.terrain);
  r.update(ow.world);
  const d = r.poll();
  gc?.();
  const m1 = process.memoryUsage();
  console.log(`held by the plans: heap ${((m1.heapUsed - m0.heapUsed) / 1e6).toFixed(0)} MB, buffers ${((m1.arrayBuffers - m0.arrayBuffers) / 1e6).toFixed(0)} MB (${d ? 'dressed' : ''})`);
}
