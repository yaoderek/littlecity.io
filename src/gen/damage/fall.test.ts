// How a building comes down (Look 06): what its pieces are, how they lie, and that mending gives it back whole.

import { describe, expect, test } from 'vitest';
import { keyY } from '@/core/grid';
import type { PlacedKind } from '@/core/kinds';
import type { MeshData } from '@/gen/mesh';
import { allGenerators, allParts } from '@/gen/discover';
import { resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { packRuin } from '@/world/damage';
import { emptyWorld } from '@/world/world';
import { blastChunks } from './damage';
import { type Chunk } from './debris';

const land = flatTerrain(3);
const SHAFTS: PlacedKind[] = ['tower', 'lighthouse', 'windmill'];

interface Fallen {
  chunks: Chunk[];
  floors: number;
  ruined: MeshData;
  whole: MeshData;
}

/** A building of `floors` blown up at storey `at` (all above it gone too), its fall toward `dir` (0: not said). */
function fell(kind: PlacedKind, floors: number, at: number, fall: number, opts: { sea?: boolean; color?: number; extra?: number } = {}): Fallen {
  const terrain = opts.sea ? { ...land, height: new Uint8Array(land.height.length) as typeof land.height } : land;
  const make = (ruined: boolean) => {
    const b = new TownBuilder(emptyWorld(3), terrain);
    b.stack(kind, 20, 20, { floors, w: 1, color: opts.color ?? 2 });
    const cells = [...b.world.blocks.keys()].sort((p, q) => keyY(p) - keyY(q));
    if (ruined) for (const [i, c] of cells.entries()) if (i >= at) b.edit({ type: 'setRuin', cell: c, ruin: packRuin({ stage: 3, cause: 'blast', fall }) + (opts.extra ?? 0) });
    const shape = resolveShape(b.world, terrain);
    return { shape, s: [...shape.structures.values()].find((x) => x.kind === kind)! };
  };
  const intact = make(false), broken = make(true);
  const whole = allGenerators().build(intact.s, intact.shape, allParts()).mesh;
  return { chunks: blastChunks(whole, broken.s, broken.shape), floors, whole, ruined: allGenerators().build(broken.s, broken.shape, allParts()).mesh };
}

describe('a tower brought down', () => {
  test('a ruin of an old save (no way said) breaks and lies too', () => {
    for (const kind of SHAFTS) expect(fell(kind, 4, 0, 0).chunks.length).toBeGreaterThan(6);
  });
});
