// Which of a building's blocks a face of its drawing is of (Fighting 38). Owner: World. Pure.
import { CELL_H, key, NO_CELL, type CellKey } from '@/core/grid';
import type { MeshData } from '@/gen/mesh';

/** The cell just behind the face starting at `i` (its place in `position`), if `has` it; else the nearest one that has: an arch's foot or a cornice reaches out of its own. NO_CELL: none near. */
export function cellBehind(m: MeshData, i: number, has: (c: CellKey) => boolean): CellKey {
  const p = m.position, n = m.normal;
  const mid = (d: number): number => (p[i + d]! + p[i + 3 + d]! + p[i + 6 + d]!) / 3 - n[i + d]! * 0.06;
  const x = mid(0), y = mid(1) / CELL_H, z = mid(2), cx = Math.floor(x), cy = Math.max(0, Math.floor(y)), cz = Math.floor(z), own = key(cx, cy, cz);
  if (has(own)) return own;
  let best: CellKey = NO_CELL, near = Infinity;
  for (let dy = cy > 0 ? -1 : 0; dy <= 2; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const far = (cx + dx + 0.5 - x) ** 2 + (cz + dz + 0.5 - z) ** 2 + (cy + dy + 0.5 - y) ** 2;
    if (far >= near) continue;
    const c = key(cx + dx, cy + dy, cz + dz);
    if (has(c)) [best, near] = [c, far];
  }
  return best;
}
