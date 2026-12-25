// A wonder's first sight at the helm (Sea 31, Derek 2026-12-16: "When you meet any wonder, you should play the
// cutscene"). Owner: Sea.
//
// The helm (src/empire/jobs/helm.ts) asks, each frame, for the standing wonder nearest her whose waters she is in:
// within WONDER.reach columns of its edge, where it stands high over the mist ahead of her. The first time she comes
// into any wonder's waters at the helm, its look round plays (the eye out and slowly round the whole of it, its name
// held up), once ever: the wonders seen are kept in the record's state (`seaWondersSeen`, ./start.ts). Every wonder
// on the chart (src/world/big/chart.ts SLOTS) that is built is one of them: the Iron City and the Great Lighthouse
// too. As its look round begins she has seen the whole of it (`seeWonder`: its footprint is explored, so the look round
// shows it in its colours, not as the far shape's dark silhouette in the mist). Its name is its light's name in the chain (../lighthouses/chain.ts, through t()); the Great Lighthouse's light
// is the chain's Great one (`great`), not `wonder-great-lighthouse`, so before this its card fell back on the chart's
// English name. Pure but for t().

import { hyp } from '@/core/hyp';
import { CELL_H } from '@/core/grid';
import { WONDER, type HelmWonder } from '@/empire/jobs/helm';
import type { WorldWonder } from '@/world/big/empire-world';
import { GREAT } from '../../lighthouses/chain';

/** The id of a wonder's light in the chain: `wonder-<id>`, but the Great Lighthouse's is the Great one's. */
export function wonderLightId(id: string): string {
  return id === 'great-lighthouse' ? GREAT.id : `wonder-${id}`;
}

/** (Lighthouses 11) Columns more for one so tall that from the others' reach no view at the helm takes in its top. */
const TALLER: Readonly<Record<string, number>> = { 'great-lighthouse': 70 };

/** How far from its middle a wonder this wide is first in sight at the helm (columns). */
export function sightOf(across: number, id = ''): number {
  return across / 2 + WONDER.reach + (TALLER[id] ?? 0);
}

/**
 * The standing wonder nearest (x, z) whose waters she is in, as the helm reads it, or null. `name` names a light
 * by its id (the chain's name through t()), or null: then the chart's name. `seen`: the wonders whose look round has
 * shown. One not yet seen comes before any seen one, so a wonder whose waters reach into another's (the Iron City's
 * into the Sea Wall's) has its first sight as she comes within sight of it, not only once it is the nearer.
 */
export function wonderInSight(wonders: readonly Pick<WorldWonder, 'id' | 'name' | 'x' | 'z' | 'box' | 'built' | 'top'>[], x: number, z: number, name: (lightId: string) => string | null, seen?: (id: string) => boolean): HelmWonder | null {
  let best: (typeof wonders)[number] | null = null;
  let bd = Infinity;
  let bestNew = false;
  for (const w of wonders) {
    if (!w.built || w.top === undefined) continue;
    const d = hyp(w.x - x, w.z - z);
    if (d > sightOf(acrossOf(w.box), w.id)) continue;
    const isNew = !!seen && !seen(w.id);
    if (bestNew && !isNew) continue;
    if (isNew === bestNew && d >= bd) continue;
    bd = d;
    bestNew = isNew;
    best = w;
  }
  if (!best || best.top === undefined) return null;
  return { id: best.id, name: name(wonderLightId(best.id)) ?? best.name, x: best.x + 0.5, z: best.z + 0.5, top: (best.top + 1) * CELL_H, across: acrossOf(best.box) };
}

const acrossOf = (box: readonly number[]): number => Math.max(box[2]! - box[0]!, box[3]! - box[1]!);

/** The wonders whose look round has shown, read from the record's state so that a missing or broken list never throws. */
export function wondersSeen(saved: unknown): string[] {
  return Array.isArray(saved) ? saved.filter((v): v is string => typeof v === 'string') : [];
}

/** (Sea 31) Columns between the looks that explore a wonder's footprint, and each look's reach: every column is covered. */
const SEE_STEP = 8;
const SEE_REACH = 6;
/** Water explored round a wonder's footprint too (columns). */
const SEE_MARGIN = 4;

/**
 * (Sea 31) She has seen the whole of a wonder: its footprint (and a little water round it) explored on the light field,
 * so the look round shows it whole. The looks it took (a few dozen; under a millisecond).
 */
export function seeWonder(field: { look(x: number, z: number, radius?: number): boolean }, w: Pick<WorldWonder, 'box'>): number {
  const [x0, z0, x1, z1] = w.box;
  let n = 0;
  for (let z = z0 - SEE_MARGIN; z <= z1 + SEE_MARGIN; z += SEE_STEP)
    for (let x = x0 - SEE_MARGIN; x <= x1 + SEE_MARGIN; x += SEE_STEP) {
      field.look(Math.floor(x), Math.floor(z), SEE_REACH);
      n++;
    }
  return n;
}
