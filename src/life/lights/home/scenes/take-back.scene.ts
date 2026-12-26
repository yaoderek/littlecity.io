// What she takes back (Home 40): `?empire=new&ready=take-back`. Her harbour in chapter 5 with each special building standing
// once, a house of three Blocks and one that grew by its neighbour. A right-click lifts any of them, Ctrl/Cmd+Z too.
// WRITTEN: their gold, and the two that no chapter 5 town is offered yet are given.

import { defineScene } from '@/app/ready/scene';
import type { Stage } from '@/app/lights-ready';
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { layWorks, lotFor, setDown } from '@/app/ready/works-lots';
import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import type { SpecialPiece } from '@/empire/lights-api';
import { mayBuild } from '@/empire/light';
import { islandOf } from '@/terrain/land';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { setBuildGate } from '@/world/world';

/** One more of a special in her hand, as if bought. */
function give(st: Stage, piece: SpecialPiece): void {
  const s = st.e.snapshot() as { owned: Partial<Record<SpecialPiece, number>> };
  s.owned[piece] = (s.owned[piece] ?? 0) + 1;
  st.e = st.fresh(s);
  tellSea(st);
}

/** Lays columns of a piece on the nearest open level ground of `w` squares, a square clear all round. */
function stand(st: Stage, kind: Kind, cols: readonly (readonly [number, number, number])[], off: CellKey[]): void {
  const height = islandOf(st.b.world, st.g.terrain).height, x0 = Math.floor(st.fire.x), z0 = Math.floor(st.fire.z);
  const near: [number, number][] = [];
  for (let dz = -24; dz <= 24; dz++) for (let dx = -24; dx <= 24; dx++) if (Math.hypot(dx, dz) > 5) near.push([x0 + dx, z0 + dz]);
  near.sort((a, b) => Math.hypot(a[0] - x0, a[1] - z0) - Math.hypot(b[0] - x0, b[1] - z0) || a[0] - b[0] || a[1] - b[1]);
  const at = (x: number, z: number): number => height[x + z * EMPIRE_SIZE] ?? 0;
  const open = (x: number, z: number, y: number): boolean => {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const c = key(x + dx, y, z + dz);
      if (at(x + dx, z + dz) !== y || st.b.world.blocks.has(c) || st.b.world.floors.has(c)) return false;
    }
    return st.field.clear(x, z);
  };
  const lot = near.find(([x, z]) => at(x, z) > 0 && cols.every(([dx, dz]) => open(x + dx, z + dz, at(x, z))));
  if (!lot) return;
  setBuildGate((e) => mayBuild(st.field, e));
  try {
    for (const [dx, dz, n] of cols) for (let i = 0; i < n; i++) st.b.block(kind, lot[0] + dx, at(lot[0], lot[1]) + i, lot[1] + dz, { color: 2 });
    off.push(key(lot[0], at(lot[0], lot[1]), lot[1]));
  } finally {
    setBuildGate(null);
  }
  st.look();
}

export default defineScene({
  id: 'take-back',
  name: 'What she takes back',
  sees: 'Her harbour with every special building standing once. Right-click any of them, anywhere on it, with a piece in hand or nothing: the whole building flies back to the bar, ready to be set down again. Ctrl+Z does it for the last thing built.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog']);
    tillDay(st);
    st.grant({ blocks: 200 });
    tellSea(st);
    const at = pierOf(st), off: CellKey[] = [];
    stand(st, 'house', [[0, 0, 3]], off);
    stand(st, 'house', [[0, 0, 1], [1, 0, 2]], off);
    for (const [kind, high] of [['stall', 1], ['fountain', 1], ['windmill', 2], ['lighthouse', 3], ['cannon', 1], ['monument', 1]] as const) {
      give(st, kind);
      stand(st, kind, [[0, 0, high]], off);
    }
    for (const kind of ['sawpit', 'quarry', 'brickworks', 'factory'] as const) {
      const lot = lotFor(st, kind, st.fire.x, st.fire.z, { off, apart: 3 });
      if (lot) off.push(...(layWorks(st, lot), [lot.house, ...lot.yard]));
    }
    for (const kind of ['marketpost', 'countinghouse', 'glassworks', 'exchange', 'mint', 'fishmarket', 'greatmarket', 'drydock', 'seafort'] as const) {
      give(st, kind);
      const c = setDown(st, kind, ['fishmarket', 'greatmarket', 'drydock', 'seafort'].includes(kind) ? at : st.fire);
      if (c !== null) off.push(c);
    }
    st.grant({ setGold: 3000, setBlocks: 6 });
    tellSea(st);
    const mid = (v: number[]): number => (Math.min(...v) + Math.max(...v)) / 2 + 0.5;
    return { x: mid(off.map(keyX)), z: mid(off.map(keyZ)), zoom: 1.5 };
  },
});
