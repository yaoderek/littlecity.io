// Empire's islands, one bounty at a time (design 8.1): each region as the chart makes it, before the
// player touches it, seen from the sea. A bounty must be nameable at a glance from here.
//
//   npm run shots -- 'empire/bounty*'
//
// The land is the chart's own (src/terrain/empire/land.ts, with its materials: a marble island's rock,
// the shoals' sand and reef); the world is regionStart's, rebuilt edit by edit.

import { columnIndex } from '@/core/grid';
import type { Edit } from '@/core/world';
import { HOME, type Bounty } from '@/empire/api';
import { makeChart, regionStart } from '@/empire/chart';
import { scenario, type CameraSpec, type SeasonOfYear } from '@/scenario';
import { editsOf } from '../core/grown-town';

/** The chart these pictures come from. */
const CHART_SEED = 3;

export function bountyScenario(bounty: Bounty | 'home', season?: SeasonOfYear) {
  const chart = makeChart(CHART_SEED);
  const id = bounty === 'home' ? HOME : chart.regions.find((r) => r.bounty === bounty && r.id !== HOME)!.id;
  const region = chart.regions[id]!;
  const start = regionStart(chart, id);
  const t = start.terrain;
  const edits: Edit[] = editsOf(start.world, t);
  for (const [cell, b] of start.world.blocks) if (b.ruin) edits.push({ type: 'setRuin', cell, ruin: b.ruin });
  let sx = 0, sz = 0, n = 0;
  for (let z = 0; z < 48; z++) for (let x = 0; x < 48; x++) if (t.height[columnIndex(x, z)]! > 0) {
    sx += x;
    sz += z;
    n++;
  }
  const mid: [number, number, number] = n ? [sx / n + 0.5, 1, sz / n + 0.5] : [24, 0, 24];
  const cameras: CameraSpec[] = [
    { name: 'sea', yaw: 45, pitch: 14, zoom: 1.5, target: mid },
    { name: 'above', yaw: 45, pitch: 35, zoom: 1.4, target: mid },
  ];
  return scenario({
    name: `empire-bounty-${bounty}`,
    seed: region.seed,
    about: `Empire: ${region.name}, a region whose bounty is ${bounty}, as the chart (seed ${CHART_SEED}) makes it.`,
    terrain(b) {
      // The chart's land as it is, materials and all (a builder would derive them from the heights).
      b.height.set(t.height);
      b.build = () => t;
    },
    build(b) {
      for (const e of edits) b.edit(e);
    },
    cameras,
    ...(season ? { season } : {}),
  });
}
