// `?empire=new&ready=trader-docks` (Sea 53): the trader's scene with a pier of Docks two wide, as the guide asks for them.
// Her ship is in sight as it opens, comes in along the Docks within ten seconds and is made fast; the bell, once.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { columnIndex, key } from '@/core/grid';

/** Lays a pier of Docks `w` wide and `n` long straight out from the lit shore nearest the fire with open water round it. Its outer end's middle, or null. */
export function layPier(st: SceneKit['st'], w: number, n: number): { x: number; z: number } | null {
  const { size, landing } = st.g.plan, { fire } = landing, blocks = st.b.world.blocks;
  const inside = (x: number, z: number): boolean => x > 0 && z > 0 && x < size - 1 && z < size - 1;
  const wet = (x: number, z: number): boolean => inside(x, z) && st.g.terrain.height[columnIndex(x, z)] === 0 && !blocks.has(key(x, 0, z));
  const boat = st.e.pierBerth() ?? landing.cove;
  let best: { cells: { x: number; z: number }[]; end: { x: number; z: number }; d: number } | null = null;
  for (let z = fire.z - 22; z <= fire.z + 22; z++)
    for (let x = fire.x - 22; x <= fire.x + 22; x++) {
      if (!inside(x, z) || !(st.g.terrain.height[columnIndex(x, z)]! > 0)) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const at = (k: number, a: number) => ({ x: x + dx * k + dz * a, z: z + dz * k + dx * a });
        let open = true;
        for (let k = 1; open && k <= n + 8; k++) for (let a = k < 3 ? 0 : -5; open && a < (k < 3 ? w : w + 5); a++) open = wet(at(k, a).x, at(k, a).z);
        if (!open) continue;
        const end = at(n, (w - 1) / 2), d = Math.hypot(end.x - fire.x, end.z - fire.z);
        if (Math.hypot(end.x - boat.x, end.z - boat.z) < n + 5 || (best && best.d <= d)) continue;
        const cells = Array.from({ length: n * w }, (_, i) => at(1 + (i % n), Math.floor(i / n)));
        if (cells.every((c) => st.field.clear(c.x, c.z))) best = { cells, end, d };
      }
    }
  for (const c of best?.cells ?? []) st.b.block('dock', c.x, 0, c.z);
  st.look();
  return best && { x: best.end.x + 0.5, z: best.end.z + 0.5 };
}

export default defineScene({
  id: 'trader-docks',
  name: 'The trader docks at a wide pier',
  sees: 'The trader’s ship sails in to your pier, two Docks wide, and is made fast alongside within ten seconds: the bell once, one of her crew down on the Docks, and only then “Trade” over her. She stays while her card is open.',
  from: 'trader',
  make({ st, look }) {
    const end = layPier(st, 2, 6);
    return end ? { ...end, zoom: 2.2 } : look;
  },
});
