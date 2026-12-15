// A wonder's guns of blocks (Slice 02, item 2): found by their cannons in a guarded wonder's slot, armed foes while
// they stand, lost when their tower is rubble; while any stands, the wonder's light is guarded.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { foesOf } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { slotBox, slotOf } from '@/world/big/chart';
import { emptyWorld } from '@/world/world';
import { gunSea } from '../guns/sea';
import wonderGuns, { gunsIn, gunStands, gunsStanding, WGUN } from './wonder-guns.rules';

/** A gun tower in the Colossus's slot (World 06: wherever the chart puts it), 11 west and 5 north of its middle: four
 * storeys of stone, a cannon on top. */
const SLOT = slotOf('colossus')!;
const BOX = slotBox(SLOT);
const AT = { x: SLOT.x - 11, z: SLOT.z - 5 };
const tower = (): World => {
  const blocks = new Map<number, Block>();
  for (let y = 1; y <= 4; y++) blocks.set(key(AT.x, y, AT.z), { kind: 'tower', color: 4, rot: 0, seq: y });
  blocks.set(key(AT.x, 5, AT.z), { kind: 'cannon', color: 0, rot: 0, seq: 5 });
  return { ...emptyWorld(3), blocks };
};
const ruined = (w: World, y: number, stage: number): World => {
  const blocks = new Map(w.blocks);
  const c = key(AT.x, y, AT.z);
  blocks.set(c, { ...blocks.get(c)!, ruin: stage });
  return { ...w, blocks };
};

describe("a wonder's guns of blocks", () => {
  test('a gun stands while its cannon is whole and the storey under it is not rubble', () => {
    const w = tower();
    const cells = gunsIn(w, BOX);
    expect(cells).toEqual([key(AT.x, 5, AT.z)]);
    expect(gunStands(w, cells[0]!)).toBe(true);
    expect(gunStands(ruined(w, 4, 2), cells[0]!)).toBe(true);
    expect(gunStands(ruined(w, 4, 3), cells[0]!)).toBe(false);
    expect(gunStands(ruined(w, 5, 2), cells[0]!)).toBe(false);
  });

  test('a standing gun is an armed foe in its reach and guards the light; its tower in rubble, the gun is lost', () => {
    let ctx: Ctx | null = null;
    const land = defineRules({
      name: 'gun-land',
      read: () => ({}),
      install({ ctx: c }) {
        ctx = c;
        c.world = tower();
        return {};
      },
    });
    const sea = gunSea({ more: [land, wonderGuns] });
    Object.assign(sea.her, { x: AT.x + 0.5, z: AT.z - 12 });
    sea.run(WGUN.look + 0.5);
    const g = contentOf(sea.e, wonderGuns)!;
    expect(g.all.map((x) => x.wonder)).toEqual(['colossus']);
    expect(gunsStanding(ctx!, 'colossus')).toBe(1);
    // Its light waits for its guns (number 19: the Colossus's in the chart's order, src/world/big/lighthouses.ts).
    ctx!.setLighthouseList([{ n: 19, id: 'wonder-colossus', x: AT.x, z: AT.z - 10, kind: 'wonder', off: { x: AT.x, z: AT.z - 10 } }]);
    expect(ctx!.relightBlock('wonder-colossus')).toBe('guarded');
    const foe = foesOf(ctx!).find((f) => f.id === g.all[0]!.id)!;
    expect(foe.armed?.reach).toBe(WGUN.reach);
    expect(foe.afloat).toBe(true);
    // Its side to her (she lies due north of it: heading 0 is her bow to −z, its side to her is 90 or 270).
    expect([90, 270]).toContain(Math.round(foe.heading ?? -1));

    // Her ball's blast leaves its top storey rubble: the gun is lost (its cannon still up there, to be knocked down).
    ctx!.world = ruined(ctx!.world!, 4, 3);
    sea.run(0.2);
    expect(gunsStanding(ctx!, 'colossus')).toBe(0);
    expect(ctx!.relightBlock('wonder-colossus')).not.toBe('guarded');
    expect(g.standing('colossus')).toEqual([]);
    expect(g.lost.map((l) => [l.id, l.up])).toEqual([[g.all[0]!.id, key(AT.x, 5, AT.z)]]);
    expect(foesOf(ctx!).some((f) => f.id === g.all[0]!.id)).toBe(false);
  });
});
