// One world, step 1 (docs/empire/requests/oneworld.md): the "nothing moved" proof.
// A digest of everything a 48-column world makes, to compare against the commit before.
//   node tools/digest.mjs [filter] > out.txt     (before and after, then diff)
//   node tools/digest.mjs --part 0/3             (every third line of it: three at once, then sort both and diff)
// Per scenario: the shape and dressing hashes, a hash of every structure's and
// layer's mesh and of every prop and actor part, the share code and the walking
// graph. Then generator 1 and 2 islands (heights, materials, starting world's
// share code) for 40 seeds and grown towns for 12.

import { allChunks } from '@/core/grid';
import { hash } from '@/core/rand';
import { generateTerrain, initialWorld } from '@/terrain/terrain';
import { planTown } from '@/townmaker/index';
import { registriesFor } from '@/render/registries';
import { resolveScenario } from '@/scenario';
import { allScenarios } from '@/scenario/discover';
import { encodeTown } from '@/world/save';

function arr(h: number, a: ArrayLike<number>): number {
  for (let i = 0; i < a.length; i++) h = hash(h, Math.round(a[i]! * 1e4));
  return h;
}

export function main(filter: string | undefined, log: (s: string) => void, part: readonly [number, number] = [0, 1]): void {
  const mine = (_: unknown, i: number): boolean => i % part[1] === part[0];
  const entries = allScenarios().filter((e) => !filter || e.scenario.name.includes(filter)).filter(mine);
  for (const { scenario } of entries) {
    try {
      const r = resolveScenario(scenario);
      const reg = registriesFor(r.shape);
      let mesh = 0;
      for (const s of r.shape.structures.values()) {
        const out = reg.generators.build(s, r.shape, reg.parts);
        mesh = arr(hash(mesh, s.id), out.mesh.position);
      }
      for (const layer of reg.generators.layers()) for (const c of allChunks()) mesh = arr(mesh, layer.build(c, r.shape, reg.parts).mesh.position);
      let parts = 0;
      for (const p of r.dressing.props) parts = arr(hash(parts, p.id), reg.parts.prop(p, { plan: r.shape, span: 1 }).mesh.position);
      for (const a of r.dressing.actors) parts = arr(hash(parts, a.id), reg.parts.actor(a, { plan: r.shape, span: 1 }).mesh.position);
      const nav = r.dressing.nav;
      let navH = 0;
      for (const n of nav.nodes) navH = hash(navH, JSON.stringify(n));
      for (const l of nav.links) navH = hash(navH, JSON.stringify(l));
      log(`${scenario.name} shape=${r.shape.hash} dressing=${r.dressing.hash} mesh=${mesh >>> 0} parts=${parts >>> 0} nav=${navH >>> 0} code=${hash(0, encodeTown(r.world)) >>> 0}`);
    } catch (err) {
      log(`${scenario.name} ERROR ${(err as Error).message}`);
    }
  }
  if (filter) return;
  for (let seed = 1; seed <= 40; seed++) {
    if (!mine(0, seed)) continue;
    for (const gen of [1, 2] as const) {
      const t = generateTerrain(seed, gen);
      const w = initialWorld(seed, t, gen);
      let th = arr(arr(0, t.height), t.material);
      th = hash(th, encodeTown(w));
      let grown = 0;
      if (seed <= 12) for (const e of planTown(t, seed).edits) grown = hash(grown, JSON.stringify(e));
      log(`island seed=${seed} gen=${gen} terrain=${th >>> 0} grown=${grown >>> 0}`);
    }
  }
}
