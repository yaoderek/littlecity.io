// (Platform 21) What the far land costs on the big chart, in Node: every chunk's silhouette of land and sea
// (src/render/stream.ts farTerrain) made for a new Empire's world, its vertices (26 bytes each in the page's pool
// and as much again on the card) and the time it takes (tools/far-cost.mjs).
import { allChunks } from '@/core/grid';
import { vertexCount } from '@/gen/mesh';
import { farTerrain } from '@/render/stream';
import { VertexPool } from '@/render/pool';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { islandOf } from '@/terrain/land';
import '@/life/lights/towns/grow';

export function main(seed = 7): void {
  const g = generateEmpireWorld(seed, { landing: LANDING });
  const island = islandOf(g.world, g.terrain);
  let land = 0;
  for (let i = 0; i < island.height.length; i++) if (island.height[i]! > 0) land++;
  let verts = 0, ms = Infinity;
  for (let rep = 0; rep < 4; rep++) {
    const t0 = performance.now();
    verts = 0;
    for (const c of allChunks()) verts += vertexCount(farTerrain(c, island));
    ms = Math.min(ms, performance.now() - t0);
  }
  // As the page pools them (render/index.ts farPool: a pool a 4 × 4 square of chunks, filled in the chunks' order).
  const pools = new Map<string, VertexPool>();
  for (const c of allChunks()) {
    const k = `${Math.floor(c.cx / 4)}:${Math.floor(c.cz / 4)}`;
    let p = pools.get(k);
    if (!p) pools.set(k, (p = new VertexPool()));
    p.put(`f:t:${c.cx}:${c.cz}`, 0, farTerrain(c, island));
  }
  let cap = 0, used = 0;
  for (const p of pools.values()) {
    cap += p.capacity;
    used += p.count;
  }
  console.log(`pooled: ${pools.size} pools, ${used} vertices in ${cap} of room (${((cap * 26) / 2 ** 20).toFixed(1)} MB a copy)`);
  console.log(`seed ${seed}: ${land} land columns; far land ${verts} vertices (${((verts * 26) / 2 ** 20).toFixed(1)} MB a copy), made in ${ms.toFixed(0)} ms (the best of four)`);
}
