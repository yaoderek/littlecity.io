// The red pins (Fighting 13): every standing gun of a guarded place she is near is pinned, none when she is far, and
// a gun lost is no longer pinned; pointers at one place at the screen's edge are one.

import { describe, expect, test } from 'vitest';
import { CELL_H, key } from '@/core/grid';
import type { Block, World } from '@/core/world';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { slotOf } from '@/world/big/chart';
import { emptyWorld } from '@/world/world';
import { gunSea } from '../guns/sea';
import wonderGuns, { WGUN } from '../wonder-guns/wonder-guns.rules';
import { PIN, pinsOf, spread, type PinSource } from './pins';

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

describe('the red pins', () => {
  test('every standing gun of a wonder she is near is pinned over its cannon; far off, none; a gun lost, its pin goes', () => {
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
    const e = sea.e as unknown as PinSource;
    const near = pinsOf(e, sea.her);
    expect(near.map((p) => [p.x, p.z])).toEqual(TOWERS.map((t) => [t.x + 0.5, t.z + 0.5]));
    expect(near.every((p) => p.id.startsWith('wgun-colossus-'))).toBe(true);
    // Its tip just over the cannon block (level 5).
    expect(near[0]!.y).toBeGreaterThan(5 * CELL_H);
    expect(near[0]!.y).toBeLessThan(7 * CELL_H);

    // Far off (past the wonder's half-width and PIN.near): none.
    const slot = slotOf('colossus')!;
    expect(pinsOf(e, { x: slot.x, z: slot.z - slot.across / 2 - PIN.near - 2 })).toEqual([]);

    // The west tower in rubble: its gun is lost, its pin goes; the east one keeps its own.
    ctx!.world = felled(ctx!.world!, TOWERS[0]!);
    sea.run(0.2);
    expect(pinsOf(e, sea.her).map((p) => p.id)).toEqual([near[1]!.id]);
    ctx!.world = felled(ctx!.world!, TOWERS[1]!);
    sea.run(0.2);
    expect(pinsOf(e, sea.her)).toEqual([]);
  });

  test("pointers at one place are one, and none stands on the sea's own edge mark", () => {
    const ps = [
      { x: 46, y: 300, turn: 180 },
      { x: 46, y: 310, turn: 178 },
      { x: 46, y: 500, turn: 170 },
      { x: 900, y: 118, turn: -60 },
    ];
    expect(spread(ps)).toEqual([ps[0], ps[2], ps[3]]);
    expect(spread(ps, [{ x: 904, y: 120 }])).toEqual([ps[0], ps[2]]);
  });
});
