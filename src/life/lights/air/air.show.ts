// (Look 07) The clouds in the world: where they hang about what is high (a wonder's head, a mountain's top), told to the
// renderer (src/render/air.ts), which strews the rest and drifts them all. Owner: Look.

import { CELL_H, columnIndex, SIZE_X, SIZE_Z } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { fewer } from '@/life/quality';
import { empireOf } from '@/life/lights/empire';
import { filmSees, filmShown } from '@/life/lights/films/hold';
import { eyeAway } from '@/life/lights/sea/missile/eye-away';
import { seaOf } from '@/life/lights/sea/show';
import { keepSeen, setAir, type AirTold } from '@/render/air';
import type { Terrain } from '@/core/world';
import type { ShapePlan } from '@/resolve/plan';
import { movedColumns } from '@/terrain/moved';
import { SLOTS } from '@/world/big/chart';

/** The wonders tall enough, the height of the wisps about them (world units) and how far round (columns). */
const WONDERS: Record<string, readonly [number, number]> = {
  'world-tree': [33, 26], babel: [34, 20], colossus: [40, 19], 'floating-isles': [30, 28], 'sky-village': [27, 27], 'upside-down': [31, 25], 'great-lighthouse': [46, 21],
};
/** A mountain: this high at the least, and one in so many columns. */
const PEAK = { high: 13, apart: 40, most: 24 } as const;

function headsOf(shape: ShapePlan): AirTold['heads'] {
  const out = SLOTS.flatMap((s) => (WONDERS[s.id] ? [{ x: s.x, z: s.z, y: WONDERS[s.id]![0], r: WONDERS[s.id]![1] }] : []));
  const h = shape.terrain.height, tops: { x: number; z: number; y: number; r: number }[] = [];
  for (let z0 = 0; z0 < SIZE_Z; z0 += PEAK.apart) for (let x0 = 0; x0 < SIZE_X; x0 += PEAK.apart) {
    let best = 0, x = 0, z = 0;
    for (let dz = 0; dz < PEAK.apart && z0 + dz < SIZE_Z; dz += 2) for (let dx = 0; dx < PEAK.apart && x0 + dx < SIZE_X; dx += 2) {
      const v = h[columnIndex(x0 + dx, z0 + dz)]!;
      if (v > best) [best, x, z] = [v, x0 + dx, z0 + dz];
    }
    const y = best * CELL_H;
    if (y >= PEAK.high && !out.some((o) => Math.hypot(o.x - x, o.z - z) < 50)) tops.push({ x, z, y: y * 0.86 + 1.5, r: 11 });
  }
  return [...out, ...tops.sort((a, b) => b.y - a.y).slice(0, PEAK.most)];
}

/** No column moved that is, or was, as high as a mountain's top: the same heads. */
const sameHeads = (was: Terrain | null, now: Terrain): boolean => !!was && !!movedColumns(was, now)?.every((i) => Math.max(was.height[i]!, now.height[i]!) * CELL_H < PEAK.high);

export default defineSystem<{ stage: LifeStage; land: Terrain | null; heads: AirTold['heads'] }>({
  id: 'lights.air.clouds',
  order: 60,
  create: (ctx) => ({ stage: ctx.stage, land: null, heads: [] }),
  sync(st, next) {
    // (The land is the same all through a play: looked over once.)
    const was = st.land, { terrain } = next.shape;
    if (was?.height === terrain.height) return;
    st.land = terrain;
    if (!sameHeads(was, terrain)) st.heads = headsOf(next.shape);
    setAir({ heads: st.heads, calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, few: fewer() });
  },
  update(st) {
    // (Fighting 53: a great ship's eye hangs as high as they do, and one lay over her whole. In a film the eye goes its own way, and they are as they were, but for what it names.)
    const empire = empireOf(st.stage), voyage = seaOf(st.stage)?.voyage;
    keepSeen(filmShown() > 0 ? filmSees() : voyage?.helm && !(empire && eyeAway(empire)) ? { x: voyage.boat.x, z: voyage.boat.z } : null);
  },
  dispose: () => setAir(null),
});
