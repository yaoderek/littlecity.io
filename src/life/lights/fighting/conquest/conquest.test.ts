// Places she has conquered (Fighting 13): a guarded wonder when its last gun falls, a fort when its nation is
// beaten; said once when made in play, kept over a reload, quiet when found already made; old saves load.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { Block, World } from '@/core/world';
import type { Ctx } from '@/empire/lights/shared/context';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { slotOf } from '@/world/big/chart';
import { emptyWorld } from '@/world/world';
import { gunSea } from '../guns/sea';
import wonderGuns, { WGUN } from '../wonder-guns/wonder-guns.rules';
import conquest from './conquest.rules';

/** A gun tower in the Colossus's slot, wherever the chart puts it: four storeys of stone, a cannon on top (as
 * ../wonder-guns/wonder-guns.test.ts). */
const SLOT = slotOf('colossus')!;
const AT = { x: SLOT.x - 11, z: SLOT.z - 5 };
const tower = (): World => {
  const blocks = new Map<number, Block>();
  for (let y = 1; y <= 4; y++) blocks.set(key(AT.x, y, AT.z), { kind: 'tower', color: 4, rot: 0, seq: y });
  blocks.set(key(AT.x, 5, AT.z), { kind: 'cannon', color: 0, rot: 0, seq: 5 });
  return { ...emptyWorld(3), blocks };
};
/** Its top storey in rubble: the gun is lost. */
const felled = (w: World): World => {
  const blocks = new Map(w.blocks);
  const c = key(AT.x, 4, AT.z);
  blocks.set(c, { ...blocks.get(c)!, ruin: 3 });
  return { ...w, blocks };
};

function sea(o: { world?: () => World; saved?: Record<string, unknown> } = {}) {
  const box: { ctx: Ctx | null } = { ctx: null };
  const land = defineRules({
    name: 'gun-land',
    read: () => ({}),
    install({ ctx }) {
      box.ctx = ctx;
      ctx.world = (o.world ?? tower)();
      return {};
    },
  });
  const s = gunSea({ more: [land, wonderGuns, conquest], saved: o.saved });
  Object.assign(s.her, { x: AT.x + 0.5, z: AT.z - 12 });
  return { ...s, ctx: () => box.ctx!, c: () => contentOf(s.e, conquest)! };
}

const beat = (ctx: Ctx, nation: 'red-sails'): void => {
  (ctx.s.nations as Record<string, unknown>)[nation] = { noticed: true, nextAt: null, count: 0, under: null, weakUntil: 0, lost: 0, rebuiltAt: 0, beaten: true };
};

describe('places she has conquered', () => {
  test("a wonder's last gun falling is a conquest, said once, kept over a reload", () => {
    const a = sea();
    a.run(WGUN.look + 0.5);
    expect(a.c().won()).toEqual([]);
    a.ctx().world = felled(a.ctx().world!);
    a.run(0.3);
    expect(a.c().won()).toEqual(['colossus']);
    expect(a.c().fresh.map((f) => f.id)).toEqual(['colossus']);
    a.run(5);
    expect(a.c().won()).toEqual(['colossus']);
    expect(a.c().fresh).toHaveLength(1);

    // Reloaded (its tower still in rubble): still hers, and nothing is said again.
    const b = sea({ world: () => felled(tower()), saved: a.e.snapshot() as Record<string, unknown> });
    expect(b.c().isWon('colossus')).toBe(true);
    b.run(WGUN.look + 0.5);
    expect(b.c().won()).toEqual(['colossus']);
    expect(b.c().fresh).toEqual([]);
  });

  test('an old save with no conquests loads, and a wonder whose guns are all down is conquered quietly', () => {
    const old = sea().e.snapshot() as Record<string, unknown> & { content: Record<string, unknown> };
    delete old.content.conquest;
    const a = sea({ world: () => felled(tower()), saved: old });
    expect(a.c().won()).toEqual([]);
    a.run(WGUN.look + 0.5);
    expect(a.c().won()).toEqual(['colossus']);
    expect(a.c().fresh).toEqual([]);
    // A broken bag reads as nothing won.
    for (const junk of ['x', 5, null, { won: 'colossus' }, { won: [7, '', 'babel', 'babel'] }]) {
      const b = sea({ saved: { ...old, content: { ...old.content, conquest: junk } } });
      expect(b.c().won()).toEqual(junk && typeof junk === 'object' && Array.isArray(junk.won) ? ['babel'] : []);
    }
  });

  test('a nation beaten in play is a fort conquered, said; one beaten at load is quiet', () => {
    const a = sea();
    a.run(1);
    beat(a.ctx(), 'red-sails');
    a.run(0.3);
    expect(a.c().won()).toEqual(['fort:red-sails']);
    expect(a.c().fresh.map((f) => f.id)).toEqual(['fort:red-sails']);

    const saved = a.e.snapshot() as Record<string, unknown> & { content: Record<string, unknown> };
    delete saved.content.conquest;
    const b = sea({ saved });
    b.run(1);
    expect(b.c().won()).toEqual(['fort:red-sails']);
    expect(b.c().fresh).toEqual([]);
  });
});
