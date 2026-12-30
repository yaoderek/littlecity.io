// A town taken by force (World 30): only what would lose a town, or turn her own on her.
import { expect, test } from 'vitest';
import { enemy, foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { gamesOff, TOWN_GUNS } from '@/empire/lights/neighbours/memory';
import { contentOf } from '@/empire/lights/shared/content';
import { createEmpire } from '@/empire/lights-api';
import { GUARDS, SHORE, SIZES, townBySea } from '@/life/lights/fighting/town-attack/harness';
import rules, { TOWN_GUARDS } from './mood.rules';

const TOWN = { id: 'town-2', name: 'Hale', x: SHORE + 8, z: 60, landmass: 2, seed: 77, makes: 'wool', wants: 'apples', berth: { x: SHORE - 1, z: 60 } } as const;

function rig(content: Record<string, unknown> = {}, joined = false) {
  const t = townBySea({ ...SIZES.small, ...GUARDS.none.small }, 1, [rules], content);
  t.e.setTowns([TOWN]);
  t.ctx.townOf(TOWN.id).joined = joined;
  const run = (secs = 0.5): void => void t.run(secs);
  run();
  /** With her off the town. */
  const near = (secs: number): void => {
    for (let i = 0; i < secs * 4; i++) {
      tellHer(t.ctx, { x: SHORE - 30, z: 60, heading: 0 });
      run(0.3);
    }
  };
  const own = () => foesOf(t.ctx).filter((f) => f.owner === TOWN_GUNS || f.owner === TOWN_GUARDS);
  const sink = (id: string): void => {
    for (let i = 0; i < 60 && own().some((f) => f.id === id); i++) strikeFoe(t.ctx, id);
  };
  return { ...t, run, near, own, sink, api: contentOf(t.e, rules)! };
}

test('at peace till she fires; it falls with the last of its cannons and ships, and not before; hers, none is her foe, nor after a save', () => {
  const t = rig();
  expect([t.api.guns().length, t.own().length]).toEqual([2, 2]);
  // (Its ship is there for a captain near it.)
  t.near(1);
  const all = [...t.api.guns(), ...t.api.ships()].map((g) => g.id);
  expect(t.own().some(enemy)).toBe(false);
  strikeFoe(t.ctx, all[0]!);
  t.near(2);
  expect(t.own().every(enemy)).toBe(true);
  all.forEach((id, i) => {
    expect(t.ctx.townOf(TOWN.id).joined ?? false).toBe(false);
    t.sink(id);
    if (i < all.length - 1) expect(t.api.fell()).toEqual([]);
  });
  expect([t.api.fell(), t.ctx.townOf(TOWN.id).joined]).toEqual([[TOWN.id], true]);
  const e = createEmpire(1, t.e.snapshot() as Record<string, unknown>, 0, [rules]);
  e.setTowns([TOWN]);
  expect(e.towns()[0]!.joined).toBe(true);
});

test('a town that joined her in a save from before this order: its cannons are hers, and her shots do not turn them', () => {
  const t = rig({ mood: undefined }, true);
  strikeFoe(t.ctx, t.api.guns()[0]!.id);
  t.run(3);
  expect([t.own().some(enemy), t.api.guns()[0]!.taken]).toEqual([false, 0]);
});

test('a stray ball in a fight the town asked for does no harm', () => {
  const t = rig();
  gamesOff(t.ctx, TOWN.id, t.ctx.s.played + 60);
  strikeFoe(t.ctx, t.api.guns()[0]!.id);
  t.run(1);
  expect([t.own().some(enemy), t.api.guns()[0]!.taken]).toEqual([false, 0]);
});
