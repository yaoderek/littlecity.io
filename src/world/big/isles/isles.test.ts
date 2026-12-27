// The ordinary islands remade (World 23): beyond the near sea every coast stays where it was to the column, so every way
// between islands, mooring and race course does too; and whatever stands on an island stands on its ground.
import { expect, test } from 'vitest';
import { MAT_RIVER } from '@/terrain/terrain2';
import { geography } from '../geography/geography';

test('the far sea’s islands are remade on their own coasts', () => {
  const was = geography(5), now = geography(6);
  const sea = (g: typeof was, k: number): boolean => !g.height[k] && g.material[k] !== MAT_RIVER;
  let moved = 0;
  for (let k = 0; k < was.height.length; k++) if (sea(was, k) !== sea(now, k)) moved++;
  expect(moved).toBe(0);
  expect(now.isles!.length).toBeGreaterThan(60);
  for (const i of now.isles!) for (const p of i.groups.flat()) {
    if (p.at === 'block' && p.kind === 'dock') continue;
    expect(i.height[p.x + p.z * i.w], `${i.kind} at ${i.x},${i.z}`).toBeGreaterThan(0);
  }
});
