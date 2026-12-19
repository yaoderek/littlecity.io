// The gift named once (./price.show.ts): the lighthouse's own gift line when it has one, else the plain line; and
// the rules call a gift once only, so it is never named on a later visit or after the save is loaded again.
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights-api';
import { addLines } from '@/i18n';
import { resolveDressing, resolveShape } from '@/resolve/index';
import fallenTower from './fallen-tower/fallen-tower.rules';
import firstlightLines from './firstlight/firstlight.lines';
import firstlight from './firstlight/firstlight.rules';
import lines from './price.lines';
import scene, { N } from './light-it/light-it.scene';
import { giftLine } from './price.show';
import { FULL } from '../../../../tests/helpers/tier';

addLines(lines.byLang);
addLines(firstlightLines.byLang);

describe('the gift named', () => {
  test("a lighthouse's own gift line when it has one, else the plain line with its blocks; no line and no blocks, nothing", () => {
    expect(giftLine('firstlight', 24)).toBe("The keeper's store: 24 blocks");
    expect(giftLine('nobody-speaks-for-it', 12)).toBe('From its store: 12 blocks');
    expect(giftLine('nobody-speaks-for-it', 1)).toBe('From its store: 1 block');
    expect(giftLine('nobody-speaks-for-it', 0)).toBeNull();
  });

  test.runIf(FULL)("the light-it scene: lit at once, the gift is called once; the save loaded again calls none, and a second relight is refused", () => {
    const now = 1_700_000_000_000;
    const r = readyScene(scene.from, 7, now, [], scene);
    const { plan, state, world, terrain } = r.boot;
    const open = (saved: unknown) => {
      const e = createEmpire(7, saved as typeof state.empire, now, [firstlight, fallenTower]);
      e.setFire(plan.landing.fire.x, plan.landing.fire.z);
      e.setFinds(plan.finds);
      e.setLighthouses(plan.lighthouses ?? []);
      const shape = resolveShape(world, terrain);
      e.see(world, shape, resolveDressing(shape), null);
      const gifts: string[] = [];
      e.on('lighthouseGift', (p) => gifts.push(p.id));
      return { e, gifts };
    };
    const { e, gifts } = open(state.empire);
    const two = e.lighthouses().find((l) => l.n === N)!;
    expect(gifts).toEqual([]);
    expect(e.relight(two.id)).not.toBeNull();
    expect(gifts).toEqual([two.id]);
    expect(e.relight(two.id)).toBeNull();
    expect(gifts).toEqual([two.id]);
    // Loaded again: lit, and nothing is called.
    const again = open(JSON.parse(JSON.stringify(e.snapshot())));
    expect(again.e.lighthouses().find((l) => l.n === N)!.state).toBe('lit');
    expect(again.e.relight(two.id)).toBeNull();
    expect(again.gifts).toEqual([]);
  });
});
