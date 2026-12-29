// (Platform 39) Plain sea under the chunks of the far world that are drawn though not built yet (./quadtree.ts `missing`): a chunk in full 3D
// beside them leaves no coarser tile to stand in, and the page showed through, a hard square of nothing, for six seconds on a slow machine.

import { CHUNK, SEA_Y, SIZE_X, SIZE_Z } from '@/core/grid';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { PALETTE } from '@/style/palette';
import { tileX, tileY } from './quadtree';

/** A hair under the sea, so that whatever is drawn there lies over it. */
const UNDER = 0.02;

/** The sea under these chunks (level-0 tile keys), those side by side in one piece. */
export function seaUnder(missing: readonly number[]): MeshData {
  const b = new MeshBuilder({ ink: 'terrain' });
  b.setColor(PALETTE.sea).setPattern(PATTERN.water).setEdge(4).setInk('sea');
  // (A key counts x first, then y: in order, neighbours along x follow one another.)
  const keys = [...missing].sort((p, q) => p - q);
  for (let i = 0; i < keys.length; ) {
    let j = i + 1;
    while (j < keys.length && keys[j] === keys[j - 1]! + 1 && tileY(keys[j]!) === tileY(keys[i]!)) j++;
    const x0 = tileX(keys[i]!) * CHUNK, x1 = Math.min(SIZE_X, (tileX(keys[j - 1]!) + 1) * CHUNK), z0 = tileY(keys[i]!) * CHUNK, z1 = Math.min(SIZE_Z, z0 + CHUNK);
    b.box([x0, SEA_Y - UNDER, z0], [x1, SEA_Y - UNDER, z1], { only: ['top'] });
    i = j;
  }
  return b.build();
}
