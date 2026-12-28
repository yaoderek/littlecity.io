// (Fighting 50) The bait's rock: a little lighthouse island as the world would draw it, from the world's own builder and
// generators on a map of its own, so that nobody can tell it from a real one by its looks. Its sea is left out (`isleMesh`)
// but for the shallows and foam round its foot (`shoreMesh`).
//
// Frame: the tower's axis at the origin, the sea at y 0, the landing on +Z.

import { chunkOf, CELL_H, SEA_Y } from '@/core/grid';
import { allGenerators, allParts } from '@/gen/discover';
import { mergeMeshes, PATTERN, type MeshData } from '@/gen/mesh';
import { attempt, builder, land, onOwnMap } from '@/life/lights/wonders/kit';
import { cached } from '@/parts/lights/art';
import { resolveShape } from '@/resolve/index';

const ACROSS = 48, MID = 24;
/** How high its top stands over the sea; how far its rock reaches at the water. */
export const ISLE = { top: 2 * CELL_H - SEA_Y, r: 4.1 } as const;

/** Its heights by column from the tower's: a step of green and rock round the tower, a shelf to land on. */
export function heightOf(dx: number, dz: number): number {
  const r = Math.hypot(dx, dz);
  if (r < 1.9 && !(dx === 0 && dz > 1)) return 2;
  if (r < 2.7 || (Math.abs(dx - 0.5) < 2 && dz > 0 && dz < 4) || (dx < 0 && dx > -4 && dz > -2 && dz < 1)) return 1;
  return 0;
}
export const rockOf = (dx: number, dz: number, h: number): boolean => h > 1 && Math.hypot(dx, dz) > 1.3;

let made: { isle: MeshData; jetty: MeshData; shore: MeshData } | null = null;
function make(): { isle: MeshData; jetty: MeshData; shore: MeshData } {
  if (made) return made;
  const all = onOwnMap(ACROSS, () => {
    const t = land(ACROSS, 0x5a11, (x, z) => heightOf(x - MID, z - MID), (x, z, h) => rockOf(x - MID, z - MID, h));
    const b = builder(t, 'a light');
    attempt(() => b.block('dock', MID, 0, MID + 4));
    attempt(() => b.block('dock', MID, 0, MID + 5));
    attempt(() => b.block('tree', MID - 3, 1, MID - 1));
    const plan = resolveShape(b.world, t, {}), gens = allGenerators(), parts = allParts(), out: MeshData[] = [];
    for (const s of plan.structures.values()) out.push(gens.build(s, plan, parts).mesh);
    for (const l of gens.layers()) out.push(l.build(chunkOf(MID, MID), plan, parts).mesh);
    return mergeMeshes(out);
  });
  const wet = (i: number): boolean => all.pattern[i] === PATTERN.water;
  /** Its landing is built out over the water, two columns of it: torn off as the rock is lifted. */
  const jetty = (i: number): boolean => [0, 1, 2].every((k) => all.position[(i + k) * 3 + 2]! > MID + 3.98);
  made = { isle: cut(all, (i) => !wet(i) && !jetty(i)), jetty: cut(all, (i) => !wet(i) && jetty(i)), shore: cut(all, (i) => wet(i) && Math.max(all.edge[i]!, all.edge[i + 1]!, all.edge[i + 2]!) < 1.6) };
  return made;
}
/** Those of its triangles that are kept, moved to its own frame. */
function cut(m: MeshData, keep: (first: number) => boolean): MeshData {
  const at: number[] = [];
  for (let i = 0; i < m.pattern.length; i += 3) if (keep(i)) at.push(i, i + 1, i + 2);
  const three = <T extends Float32Array | Uint8Array>(a: T, by: (n: number) => T): T => {
    const o = by(at.length * 3);
    at.forEach((q, i) => o.set(a.subarray(q * 3, q * 3 + 3), i * 3));
    return o;
  };
  const one = <T extends Float32Array | Uint8Array | Uint16Array>(a: T, o: T): T => {
    at.forEach((q, i) => (o[i] = a[q]!));
    return o;
  };
  const position = three(m.position, (n) => new Float32Array(n));
  for (let i = 0; i < position.length; i += 3) {
    position[i]! -= MID + 0.5;
    position[i + 1]! -= SEA_Y;
    position[i + 2]! -= MID + 0.5;
  }
  const n = at.length;
  return { position, normal: three(m.normal, (k) => new Float32Array(k)), color: three(m.color, (k) => new Uint8Array(k)), pattern: one(m.pattern, new Uint8Array(n)), inkId: one(m.inkId, new Uint16Array(n)), edge: one(m.edge, new Float32Array(n)), sway: one(m.sway, new Float32Array(n)) };
}

export const isleMesh = (): MeshData => cached('angler-isle', () => make().isle);
export const jettyMesh = (): MeshData => cached('angler-jetty', () => make().jetty);
export const shoreMesh = (): MeshData => cached('angler-shore', () => make().shore);
