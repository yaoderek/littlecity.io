// The light-it scene (Slice 01) opened as the shell opens it (`readyScene`, seed 7): her boat afloat off number 2
// with the gold, its word "Light it · 600 gold"; E's rules light it at once. The carried price's old links open it.
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights-api';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { addLines } from '@/i18n';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { relightTakes, relightWord } from '../chain';
import chainLines from '../chain.lines';
import fallenTower from '../fallen-tower/fallen-tower.rules';
import { OFF } from '../firstlight/firstlight.scene';
import firstlight from '../firstlight/firstlight.rules';
import dryLamp from './dry-lamp.scene';
import scene, { GOLD, lightIt, N } from './light-it.scene';
import priceBlocks from './price-blocks.scene';
import price from './price.scene';

addLines(chainLines.byLang);

describe('Light it', () => {
  test('her boat afloat off number 2 with the gold; the word and the lack in the chain lines; lit at once, the gold gone', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const { plan, terrain, state } = r.boot;
    const e = createEmpire(7, state.empire, 1_700_000_000_000, [firstlight, fallenTower]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    const at = e.lighthouses().find((l) => l.n === N)!;
    const lying = state.voyage as { x: number; z: number; heading: number };
    expect(Math.hypot(lying.x - (at.x + 0.5), lying.z - (at.z + 0.5))).toBeLessThanOrEqual(OFF);
    expect(hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(e.gold).toBe(GOLD);
    const price = CHAIN.gold[N - 1]!;
    expect(relightWord(e, at.id, price)).toBe('Light it · 600 gold');
    expect(relightTakes(e, at.id, price)).toBe('Need 600 gold');
    expect(e.relightBlock(at.id)).toBeNull();
    expect(e.relight(at.id)).not.toBeNull();
    expect(e.gold).toBe(GOLD - price);
    expect(e.lighthouses().find((l) => l.n === N)!.state).toBe('lit');
  });

  test("the carried price's old links open the plain version", () => {
    for (const old of [dryLamp, price, priceBlocks]) {
      expect(old.make).toBe(lightIt);
      expect(old.from).toBe(scene.from);
    }
    expect([dryLamp.id, price.id, priceBlocks.id]).toEqual(['dry-lamp', 'price', 'price-blocks']);
  });
});
