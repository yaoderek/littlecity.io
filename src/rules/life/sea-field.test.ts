// One world: a big map's sea field, worked out a tile at a time, reads exactly as the whole field does.
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateOneWorld } from '@/townmaker/oneworld';
import { eagerSeaField, lazySeaField, obstacleColumns } from './ship-routes';

afterAll(() => setMapSize(48));

test('the lazy field equals the whole field everywhere', () => {
  setMapSize(96);
  const ow = generateOneWorld(2, 96, 1);
  const blocked = obstacleColumns(ow.terrain, ow.world.blocks.keys());
  const a = eagerSeaField(blocked), b = lazySeaField(blocked);
  for (let z = 0; z <= 96; z += 0.37) for (let x = 0; x <= 96; x += 0.41) expect(b.at(x, z)).toBe(a.at(x, z));
});
