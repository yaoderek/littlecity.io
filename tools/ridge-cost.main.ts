// (World 17) What each land of the chart costs (tools/ridge-cost.mjs): the time its geography takes to make, the far
// silhouettes' vertices over the whole chart, and the near ground's over the great ranges, landing 7's domes against
// landing 8's ridges; (World 17b) each with its steep land drawn as steps and as rock, and the time that takes.
import '@/life/lights/towns/grow';
import { allChunks } from '@/core/grid';
import { vertexCount } from '@/gen/mesh';
import { terrainRows } from '@/gen/terrain/terrain.gen';
import { farTerrain } from '@/render/stream';
import type { ShapePlan } from '@/resolve/plan';
import { islandOf } from '@/terrain/land';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { make } from '@/world/big/geography/geography';

const RANGES: Record<string, [number, number, number, number]> = {
  crags: [528, 16, 752, 128], reach: [784, 16, 1008, 128], 'grey court': [800, 528, 1008, 752], wreck: [32, 784, 240, 976], strait: [528, 272, 752, 496],
};
export function main(): void {
  // (Turn about, the best of eight: the machine is shared.)
  const best = { 4: Infinity, 5: Infinity };
  for (let i = 0; i < 16; i++) {
    const land = i % 2 ? 5 : 4, t = performance.now();
    make(undefined, land);
    best[land] = Math.min(best[land], performance.now() - t);
  }
  console.log(`geography: the domes ${best[4].toFixed(0)} ms, the ridges ${best[5].toFixed(0)} ms`);
  for (const landing of [7, 8] as const) {
    const g = generateEmpireWorld(7, { landing }), island = islandOf(g.world, g.terrain);
    const near = Object.entries(RANGES).map(([name, [x0, z0, x1, z1]]) => ({ name, chunks: allChunks().filter((c) => c.cx * 16 >= x0 && c.cx * 16 < x1 && c.cz * 16 >= z0 && c.cz * 16 < z1) }));
    const total = { steps: 0, rock: 0 };
    for (const way of ['steps', 'rock', 'steps', 'rock'] as const) {
      // (Steps: every column answers that she has dug it. The ground's mesh reads only these two of the plan.)
      const all = { has: () => true } as unknown as Map<number, number>;
      const plan = { world: way === 'steps' ? { ...g.world, terrainEdits: all } : g.world, terrain: g.terrain } as unknown as ShapePlan;
      let far = 0;
      const t0 = performance.now();
      for (const c of allChunks()) far += vertexCount(farTerrain(c, island, way === 'steps' ? () => true : undefined));
      const farMs = performance.now() - t0;
      const lines: string[] = [];
      let sum = 0, most = 0, ms = 0;
      for (const { name, chunks } of near) {
        let n = 0;
        for (const c of chunks) {
          const t = performance.now(), v = vertexCount(terrainRows(c, plan, c.z0, c.z1, 'all')), took = performance.now() - t;
          n += v;
          ms += took;
          most = Math.max(most, v);
        }
        sum += n;
        lines.push(`${name} ${(n / 1000).toFixed(0)}k`);
      }
      const first = total[way] === 0;
      total[way] = sum;
      if (!first) console.log(`landing ${landing}, ${way}: far ${(far / 1000).toFixed(0)}k vertices in ${farMs.toFixed(0)} ms; near ${lines.join(', ')}: ${(sum / 1000).toFixed(0)}k in ${ms.toFixed(0)} ms, the fullest chunk ${(most / 1000).toFixed(0)}k`);
    }
  }
}
