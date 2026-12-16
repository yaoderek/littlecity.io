// (Platform 18) Every byte of every mesh the digest's scenarios build: positions, normals, colours, patterns,
// ink ids, edges and sways, each structure, layer chunk, prop and actor, hashed whole (tools/digest.mjs reads
// positions only, to 1e-4). For a change inside the mesh builder: run before and after, the lines must match.
//   node tools/mesh-bytes.mjs [filter]

import { createHash } from 'node:crypto';
import { allChunks } from '@/core/grid';
import type { MeshData } from '@/gen/mesh';
import { registriesFor } from '@/render/registries';
import { resolveScenario } from '@/scenario';
import { allScenarios } from '@/scenario/discover';

export function main(filter: string | undefined, log: (s: string) => void): void {
  const all = createHash('sha1');
  for (const { scenario } of allScenarios().filter((e) => !filter || e.scenario.name.includes(filter))) {
    const h = createHash('sha1');
    const take = (m: MeshData): void => {
      for (const a of [m.position, m.normal, m.color, m.pattern, m.inkId, m.edge, m.sway]) {
        h.update(String(a.length));
        h.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
      }
    };
    try {
      const r = resolveScenario(scenario);
      const reg = registriesFor(r.shape);
      for (const s of r.shape.structures.values()) take(reg.generators.build(s, r.shape, reg.parts).mesh);
      for (const layer of reg.generators.layers()) for (const c of allChunks()) take(layer.build(c, r.shape, reg.parts).mesh);
      for (const p of r.dressing.props) take(reg.parts.prop(p, { plan: r.shape, span: 1 }).mesh);
      for (const a of r.dressing.actors) take(reg.parts.actor(a, { plan: r.shape, span: 1 }).mesh);
      const d = h.digest('hex');
      all.update(d);
      log(`${scenario.name} ${d}`);
    } catch (err) {
      log(`${scenario.name} ERROR ${(err as Error).message}`);
    }
  }
  log(`ALL ${all.digest('hex')}`);
}
