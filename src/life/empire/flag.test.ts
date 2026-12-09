// A Flag takes no damage (design 7: an island is settled while one stands): lightning, a bomb, the
// mallet, fire next door: it stands. A cannon beside it is hurt like any other piece.

import { expect, test } from 'vitest';
import { key } from '@/core/grid';
import { resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { ruinStage } from '@/world/damage';
import { applyEdit, emptyWorld } from '@/world/world';
import { createMischiefEngine } from '@/life/mischief/engine';

test('lightning, a bomb, the mallet and fire leave a Flag standing; a cannon beside it is not spared', () => {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.put('flag', 20, 20).put('cannon', 21, 20).house(19, 20, { floors: 2 }).house(20, 21);
  let world = b.world;
  const engine = createMischiefEngine(1);
  const sync = (): void => engine.sync(resolveShape(world, terrain));
  sync();
  const flag = key(20, 1, 20), gun = key(21, 1, 20);
  expect(engine.applyDamage(flag, 'blast', 3)).toBe(false);
  expect(engine.ignite(flag)).toBe(false);
  expect(engine.canLight(flag)).toBe(false);
  engine.blast([20.5, 1, 20.5], 2);
  engine.ignite(key(19, 1, 20));
  for (let t = 0; t < 30; t += 0.5) {
    engine.step(0.5, { wind: () => ({ dirX: 1, dirZ: 0, strength: 0.7 }) });
    for (const e of engine.takeEdits()) world = applyEdit(world, terrain, e);
    sync();
  }
  expect(world.blocks.get(flag)).toBeDefined();
  expect(ruinStage(world.blocks.get(flag)!.ruin)).toBe(0);
  expect(ruinStage(world.blocks.get(gun)?.ruin)).toBeGreaterThan(0);
});
