// What goods are for (Home 03): `?empire=new&ready=goods`. The chapter 2 town ('town'), then two rows of
// cottages the honest way (real edits, the light's gate on): one beside the market and the orchard, where
// apples, loaves and fish reach every door, and one on the furthest lit ground from the market, where none
// reaches. The near row's homes eat two goods or more and are happy; the far row's wish for what is made.

import type { Piece, Stage } from '@/app/lights-ready';
import { defineScene } from '@/app/ready/scene';
import { keyX, keyZ } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { setBuildGate } from '@/world/world';

/** Columns as seed 7's plan has them (the scene's `place` turns them to fit any landing). */
const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]);
  return out;
};
const cottage = (id: string, x: number, z: number, color: number): Piece => ({ id, kind: 'house', cols: rect(x, z, x + 1, z + 1), floors: 2, color, phase: 'town' });

/** The near row: south of the orchard, a lane to the market's street. */
const NEAR: readonly Piece[] = [
  { id: 'goods-lane', kind: 'path', cols: rect(73, 104, 86, 104), phase: 'town' },
  cottage('near-1', 74, 105, 1),
  cottage('near-2', 77, 105, 3),
  cottage('near-3', 80, 105, 5),
  cottage('near-4', 83, 105, 7),
];

/** The far row's cottages, four in a row (columns from its first). */
const FAR_ROW = [0, 3, 6, 9];

/**
 * The far row: the lit, level, empty ground for four cottages in a row furthest from every seller and maker
 * (at least FAR_STEPS columns from each). The fire's light reaches about 17 columns, so the furthest lit
 * ground is 12 to 19 columns from the market along the grid (seeds 3, 1, 7) and further on foot, round the
 * terrace and the other houses: beyond a seller's 16 steps and a source's 10. It differs by landing, so it is
 * looked for, not planned; built by real edits with the light's gate on.
 */
const FAR_STEPS = 12;
const MAKERS = /^(stall|shop|orchard|mill|field|pier|cottage)/;
function farRow(st: Stage): [number, number] | null {
  const makers = [...st.at.entries()].filter(([id]) => MAKERS.test(id)).flatMap(([, cols]) => cols);
  if (makers.length === 0) return null;
  const size = EMPIRE_SIZE;
  const height = st.g.terrain.height;
  const taken = new Set<number>();
  for (const c of st.b.world.blocks.keys()) taken.add(keyX(c) + keyZ(c) * size);
  const free = (x: number, z: number): boolean => x > 0 && z > 0 && x < size - 1 && z < size - 1 && height[x + z * size]! > 0 && !taken.has(x + z * size) && st.field.clear(x, z);
  // A cottage's 2×2 on one level of land, lit and empty.
  let best: [number, number] | null = null;
  let bestD = FAR_STEPS - 1;
  const lot = (x: number, z: number): boolean => {
    const h = height[x + z * size];
    for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) if (!free(x + dx, z + dz) || height[x + dx + (z + dz) * size] !== h) return false;
    return true;
  };
  for (let z = 1; z < size - 2; z++)
    for (let x = 1; x < size - 12; x++) {
      if (!FAR_ROW.every((dx) => lot(x + dx, z))) continue;
      let d = Infinity;
      for (const [mx, mz] of makers) for (const dx of FAR_ROW) d = Math.min(d, Math.abs(mx - x - dx) + Math.abs(mz - z));
      if (d <= bestD) continue;
      best = [x, z];
      bestD = d;
    }
  return best;
}

export default defineScene({
  id: 'goods',
  name: 'Goods at home',
  sees: 'Chapter 2 town: a row of cottages by the market and orchard (two goods or more at each door), and a row on the far edge of the light that gets none and wishes for them.',
  from: 'town',
  make({ st, look }) {
    st.build(NEAR);
    const far = farRow(st);
    if (far) {
      setBuildGate((edit) => mayBuild(st.field, edit));
      try {
        FAR_ROW.forEach((dx, i) => st.b.house(far[0] + dx, far[1], { w: 2, d: 2, floors: 2, color: (i * 2) % 8 }));
      } finally {
        setBuildGate(null);
      }
    }
    st.look();
    // Twenty-five minutes for the boats to fill both rows (a boat every BOAT_EVERY) and the goods to reach the new doors.
    st.tick(1500);
    return look;
  },
});
