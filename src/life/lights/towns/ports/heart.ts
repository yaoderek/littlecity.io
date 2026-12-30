// A town of Global Village as the heart of a port (World 26; Derek: "the builds are in global village in the base game, it can go
// find them raw"). Owner: World.
//
// The post's own code gives its world: the land as it was reshaped, every block, floor and edge. That is laid exactly as
// it is into a wider map, and only what lies round it is drawn anew (each town's own file). Its tiled roofs keep their
// colours: those are drawn by lot from a piece's number, so each asks for the colour it had (`roofs`, src/world/big/ports.ts).

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import type { Block, World } from '@/core/world';
import type { TownBuilder } from '@/scenario/builder';
import { RAMPS } from '@/style/palette';
import { islandOf } from '@/terrain/land';
import { generateTerrain, MAT } from '@/terrain/terrain';
import type { Place } from '@/world/big/places';
import { decodeTown } from '@/world/save';
import { builder, dice, handPlace, land, onOwnMap } from '../../wonders/kit';

/** A post's map, columns a side. */
const POST = 48;

interface Heart {
  world: World;
  height: Uint8Array;
  material: Uint8Array;
}
function heartOf(code: string): Heart {
  return onOwnMap(POST, () => {
    const r = decodeTown(code);
    if (!r.ok) throw new Error('a port of the far sea has no town in its code');
    const t = islandOf(r.world, generateTerrain(r.world.seed, r.world.terrainGen));
    return { world: r.world, height: t.height, material: t.material };
  });
}

/** The colour its tiles had, by the first piece of each run of marble and each tower. */
function roofsOf(w: World): Map<CellKey, number> {
  const out = new Map<CellKey, number>(), done = new Set<CellKey>();
  for (const [c0, b0] of w.blocks) {
    if ((b0.kind !== 'marble' && b0.kind !== 'tower') || done.has(c0)) continue;
    let first: readonly [CellKey, Block] = [c0, b0];
    const run = [c0];
    done.add(c0);
    for (const c of run) {
      const x = keyX(c), y = keyY(c), z = keyZ(c);
      if (w.blocks.get(c)!.seq < first[1].seq) first = [c, w.blocks.get(c)!];
      for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
        if (x + i < 0 || z + k < 0 || y + j < 0 || x + i >= POST || z + k >= POST) continue;
        const n = key(x + i, y + j, z + k), b = w.blocks.get(n);
        if (!b || done.has(n) || b.kind !== b0.kind || b.color !== b0.color) continue;
        done.add(n);
        run.push(n);
      }
    }
    out.set(first[0], Math.floor(rand(hash(w.seed, 'structure', first[1].seq), 'roof') * RAMPS.roof.length));
  }
  return out;
}

export type Around = (x: number, z: number) => number;

/**
 * A port: the post's town with its own column 0, 0 at (ox, oz) of a map `across` a side, and round it the land `around` says
 * (only where the post has none; `sand`: bare all through, not at the water's edge alone) with what `build` puts there (it answers the roof colours it wants).
 */
export function port(
  o: { name: string; code: string; across: number; ox: number; oz: number; seed: number; around: Around; rock?: (x: number, z: number, h: number) => boolean; sand?: (x: number, z: number) => boolean },
  build: (b: TownBuilder, roll: () => number, own: (x: number, z: number) => boolean) => readonly (readonly [CellKey, number])[] | void,
): Place & { roofs: readonly (readonly [CellKey, number])[] } {
  const h = heartOf(o.code), roofs = onOwnMap(POST, () => roofsOf(h.world));
  const A = o.across;
  const post = (x: number, z: number): number => {
    const a = x - o.ox, b = z - o.oz;
    return a < 0 || b < 0 || a >= POST || b >= POST ? 0 : h.height[a + b * POST]!;
  };
  /** The new land meets the post's own shore with no step higher than two. */
  const meets = (x: number, z: number): number => {
    let most = 16;
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const h = post(x + i, z + j);
        if (h) most = Math.min(most, h + Math.hypot(i, j) * 1.1);
      }
    return most;
  };
  return onOwnMap(A, () => {
    const t = land(A, o.seed, (x, z) => post(x, z) || Math.min(o.around(x, z), meets(x, z)), o.rock);
    for (let z = 0; z < POST; z++) for (let x = 0; x < POST; x++) if (h.height[x + z * POST]) t.material[x + o.ox + (z + o.oz) * A] = h.material[x + z * POST]!;
    if (o.sand) for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) if (t.height[x + z * A] === 1 && !post(x, z) && o.sand(x, z)) t.material[x + z * A] = MAT.sand;
    const b = builder(t, o.name);
    const move = (c: CellKey): CellKey => key(keyX(c) + o.ox, keyY(c), keyZ(c) + o.oz);
    const blocks = b.world.blocks as Map<CellKey, Block>, floors = b.world.floors as Map<CellKey, never>, edges = b.world.edges as Map<number, never>;
    for (const [c, q] of [...h.world.blocks].sort((p, q) => p[1].seq - q[1].seq)) blocks.set(move(c), { ...q, seq: b.world.nextSeq++ });
    for (const [c, f] of h.world.floors) floors.set(move(c), f as never);
    for (const [e, k] of h.world.edges) edges.set(move(e >> 1) * 2 + (e & 1), k as never);
    const more = build(b, dice(o.seed), (x, z) => post(x, z) > 0) ?? [];
    return { ...handPlace(b, A, []), roofs: [...[...roofs].map(([c, n]) => [move(c), n] as const), ...more] };
  });
}
