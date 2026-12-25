// The guns near her (Fighting 13, 35): every standing gun of a guarded place she is near is listed, none when she is far,
// and a gun lost is no longer.

import { describe, expect, test } from 'vitest';
import { CELL_H, key } from '@/core/grid';
import type { Block, World } from '@/core/world';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { slotOf } from '@/world/big/chart';
import { emptyWorld } from '@/world/world';
import { gunSea } from '../guns/sea';
import wonderGuns, { WGUN } from '../wonder-guns/wonder-guns.rules';
import { gunsNear, NEAR, sightOf, type GunSource } from './guns-near';

/** Two gun towers in the Colossus's slot (World 06: wherever the chart puts it), either side of its mouth: four
 * storeys of stone, a cannon on top. */
const COLOSSUS = slotOf('colossus')!;
const TOWERS = [
  { x: COLOSSUS.x - 11, z: COLOSSUS.z - 5 },
  { x: COLOSSUS.x + 11, z: COLOSSUS.z - 5 },
];
const towers = (): World => {
  const blocks = new Map<number, Block>();
  for (const t of TOWERS) {
    for (let y = 1; y <= 4; y++) blocks.set(key(t.x, y, t.z), { kind: 'tower', color: 4, rot: 0, seq: y });
    blocks.set(key(t.x, 5, t.z), { kind: 'cannon', color: 0, rot: 0, seq: 5 });
  }
  return { ...emptyWorld(3), blocks };
};
const felled = (w: World, t: { x: number; z: number }): World => {
  const blocks = new Map(w.blocks);
  const c = key(t.x, 4, t.z);
  blocks.set(c, { ...blocks.get(c)!, ruin: 3 });
  return { ...w, blocks };
};

describe('the guns near her', () => {
  test('every standing gun of a wonder she is near is listed over its cannon; far off, none; a gun lost is not', () => {
    let ctx: Ctx | null = null;
    const land = defineRules({
      name: 'gun-land',
      read: () => ({}),
      install({ ctx: c }) {
        ctx = c;
        c.world = towers();
        return {};
      },
    });
    const sea = gunSea({ more: [land, wonderGuns] });
    Object.assign(sea.her, { x: COLOSSUS.x, z: COLOSSUS.z - 22 });
    sea.run(WGUN.look + 0.5);
    const e = sea.e as unknown as GunSource;
    const near = gunsNear(e, sea.her);
    expect(near.map((p) => [p.x, p.z])).toEqual(TOWERS.map((t) => [t.x + 0.5, t.z + 0.5]));
    expect(near.every((p) => p.id.startsWith('wgun-colossus-'))).toBe(true);
    expect(near.every((p) => sightOf(p) === WGUN.sight)).toBe(true);
    // Its tip just over the cannon block (level 5).
    expect(near[0]!.y).toBeGreaterThan(5 * CELL_H);
    expect(near[0]!.y).toBeLessThan(7 * CELL_H);

    // Far off (past the wonder's half-width and NEAR.near): none.
    const slot = slotOf('colossus')!;
    expect(gunsNear(e, { x: slot.x, z: slot.z - slot.across / 2 - NEAR.near - 2 })).toEqual([]);

    // The west tower in rubble: its gun is lost; the east one's still stands.
    ctx!.world = felled(ctx!.world!, TOWERS[0]!);
    sea.run(0.2);
    expect(gunsNear(e, sea.her).map((p) => p.id)).toEqual([near[1]!.id]);
    ctx!.world = felled(ctx!.world!, TOWERS[1]!);
    sea.run(0.2);
    expect(gunsNear(e, sea.her)).toEqual([]);
  });
});
