// People start from the first town (Home 03b): `?empire=new&ready=over-the-water`. The chapter 2 town ('town'),
// then an island across a channel four squares wide, in the fire's light, with four cottages on it that nobody
// can walk to: they stay dark and empty. Eight people wait at the pier with no home; a bridge, or the boat
// (`embark`, `land`), brings them over.
//
// WRITTEN: the island (raised a level from the sea with the land tools, as `ready=bridge` raises its islet: the
// landing's own coast has no lit island by it on most seeds), and the eight people (put into the save, as the
// boats would have brought them for the island's homes).

import type { Stage } from '@/app/lights-ready';
import { defineScene } from '@/app/ready/scene';
import { columnIndex } from '@/core/grid';
import { islandOf } from '@/terrain/land';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

type Col = [number, number];
const D4: readonly Col[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The channel's width, the island's side, and how many people wait with no home. */
const GAP = 4;
const SIDE = 6;
const WAITING = 8;

const heightAt = (st: Stage, x: number, z: number): number =>
  x < 5 || z < 5 || x >= EMPIRE_SIZE - 5 || z >= EMPIRE_SIZE - 5 ? -1 : islandOf(st.b.world, st.g.terrain).height[columnIndex(x, z)]!;

function hasBlock(st: Stage, x: number, z: number): boolean {
  for (let y = 0; y < 8; y++) if (st.b.world.blocks.has(st.b.cell(x, y, z))) return true;
  return false;
}

/** An island's place: lit open sea SIDE × SIDE, GAP squares straight off a lit shore column, a ring of sea round it. The one nearest the fire. */
function islandSpot(st: Stage): { shore: Col; cols: Col[]; x0: number; z0: number } | null {
  let best: { shore: Col; cols: Col[]; x0: number; z0: number; d: number } | null = null;
  const sea = (x: number, z: number): boolean => heightAt(st, x, z) === 0 && !hasBlock(st, x, z);
  for (let dz = -24; dz <= 24; dz++)
    for (let dx = -24; dx <= 24; dx++) {
      const x = st.fire.x + dx, z = st.fire.z + dz;
      if (heightAt(st, x, z) < 1 || !st.field.clear(x, z)) continue;
      for (const [ux, uz] of D4) {
        let ok = true;
        for (let k = 1; k <= GAP && ok; k++) ok = sea(x + ux * k, z + uz * k);
        if (!ok) continue;
        // The island's near edge centred on the way out.
        const cx = x + ux * (GAP + 1), cz = z + uz * (GAP + 1);
        const x0 = ux === 0 ? cx - SIDE / 2 : ux > 0 ? cx : cx - SIDE + 1;
        const z0 = uz === 0 ? cz - SIDE / 2 : uz > 0 ? cz : cz - SIDE + 1;
        const cols: Col[] = [];
        for (let i = -1; i <= SIDE && ok; i++)
          for (let j = -1; j <= SIDE && ok; j++) {
            const ix = x0 + i, iz = z0 + j;
            ok = sea(ix, iz);
            if (ok && i >= 0 && j >= 0 && i < SIDE && j < SIDE) cols.push([ix, iz]);
          }
        if (!ok) continue;
        // The channel itself: sea all the way along the island's near side, so no shore touches it.
        const d = Math.hypot(dx, dz);
        if (!best || d < best.d) best = { shore: [x, z], cols, x0, z0, d };
      }
    }
  return best;
}

export default defineScene({
  id: 'over-the-water',
  name: 'Homes over the water',
  sees: 'Chapter 2 town by day, and four cottages on an island across a channel: dark and empty, nobody can walk there. Eight people wait at the pier with no home.',
  from: 'town',
  make({ st, look }) {
    const spot = islandSpot(st);
    if (!spot) return look;
    st.b.edit({ type: 'land', up: spot.cols.map(([x, z]) => columnIndex(x, z)), down: [] });
    // Four cottages, two by two, on the raised ground's top (the builder's own terrain is the generated one).
    const h = heightAt(st, spot.x0, spot.z0);
    [0, 3].forEach((i, a) =>
      [0, 3].forEach((j, b) => {
        const color = (a * 2 + b) * 2 + 1;
        for (let dx = 0; dx < 2; dx++)
          for (let dz = 0; dz < 2; dz++) for (let f = 0; f < 2; f++) st.b.block('house', spot.x0 + i + dx, h + f, spot.z0 + j + dz, { color });
      }),
    );
    st.look();
    // WRITTEN: as many people as the reached homes hold, and WAITING more with no home (the boats came for the island's homes).
    const people = (n: number) => {
      st.e = st.fresh({ ...(st.e.snapshot() as object), people: n });
      st.look();
    };
    people(st.e.homes);
    const housed = st.e.homeTowns().reduce((a, t) => a + t.people, 0);
    people(housed + WAITING);
    const [sx, sz] = spot.shore;
    return { x: (sx + spot.x0 + SIDE / 2) / 2, z: (sz + spot.z0 + SIDE / 2) / 2, zoom: 2.4 };
  },
});
