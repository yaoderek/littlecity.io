// Houses set round the buildings of a kind in a prepared scene (Home 47), each by itself, where the rules say it helps. Owner: Home.
import type { Stage } from '@/app/lights-ready';
import { columnIndex, key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { ProducerKind } from '@/empire/lights-api';

/** Up to `each` houses near every building of the kind; gives back how many were set down. */
export function housesRound(st: Stage, kind: ProducerKind, each: number): number {
  const h = st.g.terrain.height;
  let all = 0;
  for (const s of st.e.served!().filter((s) => s.kind === kind)) {
    const c = s.cells[0]!;
    let n = 0;
    for (let dz = -4; dz <= 5; dz++) for (let dx = -4; dx <= 5; dx++) {
      if (n >= each) continue;
      const x = keyX(c) + dx, z = keyZ(c) + dz, y = h[columnIndex(x, z)]!, cell = key(x, y, z);
      const taken = (a: number, b: number): boolean => st.b.world.blocks.has(key(a, y, b));
      if (y <= 0 || !st.field.clear(x, z) || st.b.world.floors.has(cell) || taken(x, z) || taken(x + 1, z) || taken(x - 1, z) || taken(x, z + 1) || taken(x, z - 1)) continue;
      if (Math.hypot(x + 0.5 - st.fire.x, z + 0.5 - st.fire.z) < 2.5) continue;
      const w = st.e.wouldEarn!([cell], 'house');
      if (w.gold <= 0 && w.blocks <= 0) continue;
      st.b.block('house', x, y, z);
      st.look();
      n++;
    }
    all += n;
  }
  return all;
}
