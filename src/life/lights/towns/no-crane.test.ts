// (Neighbours 03) A survivor town grows with no container port: no gantry crane, no port yard. The base game's
// harbour towns grown with the same seeds keep theirs (the Free build's town maker is unchanged).

import { describe, expect, it } from 'vitest';
import { resolveTown } from '@/resolve/index';
import { generateTerrain } from '@/terrain/terrain';
import { planTown } from '@/townmaker';
import { applyEdit, emptyWorld } from '@/world/world';

const cranes = (seed: number, noPorts: boolean): number => {
  const t = generateTerrain(seed, 1);
  const plan = planTown(t, seed, { character: 'harbour', noPorts });
  let w = emptyWorld(t.seed, 1);
  for (const e of plan.edits) w = applyEdit(w, t, e);
  const town = resolveTown(w, t);
  return town.dressing.actors.filter((a) => a.type === 'port-crane').length + [...town.shape.roles.values()].filter((r) => r.role === 'port').length;
};

describe('a survivor town', () => {
  it('has no container crane, where the same harbour town in the base game has one', () => {
    let base = 0;
    for (const seed of [3, 7, 11, 19]) {
      base += cranes(seed, false);
      expect(cranes(seed, true)).toBe(0);
    }
    expect(base).toBeGreaterThan(0);
  });
});
