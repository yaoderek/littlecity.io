// One world: Node numbers for the big world (generation, a whole resolve, an edit's resolve).
import { key, keyX, keyZ, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { createStagedResolver } from '@/resolve/staged';
import { createDistrictResolver, districtsOf } from '@/resolve/districts';
import { generateOneWorld } from '@/townmaker/oneworld';
import { applyEdit, canApply } from '@/world/world';

const med = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN;
export function main(size = 256, towns = 4, n = 20): void {
  setMapSize(size);
  let t0 = performance.now();
  const ow = generateOneWorld(5, size, towns);
  console.log(`generate ${(performance.now() - t0).toFixed(0)} ms: ${ow.lands.length} lands, ${ow.world.blocks.size} blocks`);
  const r = process.env.WHOLE ? createStagedResolver(ow.terrain) : createDistrictResolver(ow.terrain);
  console.log('districts', districtsOf(ow.world, ow.terrain).list.map((d) => d.box.join(',')).join(' | '));
  t0 = performance.now();
  let shape = r.update(ow.world);
  const t1 = performance.now();
  let d = r.poll()!;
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
    shape = r.update(w2);
    sh.push(performance.now() - a);
    a = performance.now();
    d = r.poll()!;
    dr.push(performance.now() - a);
    w = w2;
  }
  console.log(`edit: shape median ${med(sh).toFixed(1)} ms worst ${Math.max(...sh).toFixed(1)}; dressing median ${med(dr).toFixed(1)} worst ${Math.max(...dr).toFixed(1)} (${sh.length} edits)`);
}
