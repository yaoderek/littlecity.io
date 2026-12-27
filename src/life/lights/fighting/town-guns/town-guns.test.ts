// Her guns' steps up (Fighting 40): the gold is taken once, the gun is hers as what it became, and the save keeps both.
import { expect, test } from 'vitest';
import type { CellKey } from '@/core/grid';
import { createEmpire } from '@/empire/lights-api';
import { clearDayIn } from '@/empire/lights/sky';
import { contentOf } from '@/empire/lights/shared/content';
import { GUARDS, SIZES, townBySea } from '../town-attack/harness';
import townAttack from '../town-attack/town-attack.rules';
import rules, { UPGRADE } from './town-guns.rules';

test('a step up takes its price once and swaps the piece she owns; the save has it; short of gold nothing changes', () => {
  const t = townBySea({ ...SIZES.middle, ...GUARDS.weak.middle }, 1, [rules]);
  const api = contentOf(t.e, rules)!, s = t.ctx.s;
  const cell = [...t.ctx.world!.blocks].find(([, b]) => b.kind === 'cannon')![0] as CellKey;
  s.owned.cannon = 1;
  s.gold = UPGRADE.longgun - 1;
  expect(api.pay(cell)).toBeNull();
  expect(s.owned.cannon).toBe(1);
  s.gold = UPGRADE.longgun + 50;
  expect(api.pay(cell)).toBe('longgun');
  expect([s.gold, s.owned.cannon, s.owned.longgun]).toEqual([50, 0, 1]);
  // Never sold, only grown.
  s.gold = 1e6;
  expect(t.e.buySpecial('longgun')).toBe(false);
  const back = createEmpire(1, t.e.snapshot() as Record<string, unknown>, 0, [rules]).snapshot() as { gold: number; owned: Record<string, number> };
  expect([back.gold, back.owned.cannon ?? 0, back.owned.longgun]).toEqual([1e6, 0, 1]);
});

test('the harbour’s mission goes on from any save, and never waits for what has already been done', () => {
  for (const v of [undefined, null, 3, {}, { step: 'nonsense' }]) expect(rules.read(v)).toEqual({ step: 'no' });
  const t = townBySea({ ...SIZES.middle, ...GUARDS.weak.middle }, 1, [rules], { 'town-guns': { step: 'no' } });
  const api = contentOf(t.e, rules)!, s = t.ctx.s;
  s.raid.count = 1;
  s.raid.nextAt = 9000;
  s.gold = 5000;
  api.begin();
  api.look();
  expect(api.asks).toBe('upgrade');
  const cell = api.guns()[0]!.cell, blocks = new Map(t.ctx.world!.blocks);
  api.pay(cell);
  blocks.set(cell, { ...blocks.get(cell)!, kind: 'longgun' });
  t.ctx.world = { ...t.ctx.world!, blocks };
  // By the sky she sees, whatever the seconds played say: at midday it comes in a minute, in the evening it waits for morning.
  t.e.sky('day', 0.4);
  expect(api.look()).toEqual({ lone: true });
  expect(s.raid.nextAt! - s.played).toBe(60);
  expect([clearDayIn({ part: 'dusk', progress: 0 }, 60, 0.75), clearDayIn({ part: 'day', progress: 0.9 }, 60, 0.75)]).toEqual([210, 237]);
  expect(api.asks).toBeNull();
  expect(api.gotOne()).toBe(true);
  expect(api.gotOne()).toBe(false);
  // The Mortar is asked for once it is on the bar.
  expect(api.asks).toBeNull();
  s.raid.count = 2;
  expect(api.asks).toBe('mortar');
  blocks.set((cell + 0) as CellKey, { ...blocks.get(cell)!, kind: 'mortar' });
  t.ctx.world = { ...t.ctx.world!, blocks: new Map(blocks) };
  api.look();
  expect([api.step, api.asks]).toEqual(['done', null]);
});

test('the raid her new gun meets: her moored ships help, and her gun has the last shot; ended without it, the mission goes on', () => {
  const t = townBySea({ ...SIZES.small, guns: ['longgun'], ships: ['cog', 'cog'] }, 1, [rules], { 'town-guns': { step: 'meet', since: 1 } });
  t.ctx.s.raid.count = 1;
  t.ctx.s.raid.nextAt = t.ctx.s.played + 1;
  t.api.next('shelling', true);
  t.run(400, () => t.api.last !== null);
  expect([t.api.last!.sunk, t.api.got]).toEqual([1, 1]);
  const api = contentOf(t.e, rules)!;
  expect(api.step).toBe('meet');
  t.ctx.s.raid.under = null;
  api.look();
  expect(api.step).toBe('mortar');
});

test('(Home 41) her first raid is told some minutes before it, once, and only the Cannon is asked for till it is over', () => {
  const t = townBySea({ ...SIZES.middle, ...GUARDS.weak.middle }, 1, [rules], { 'town-guns': { step: 'no' } });
  const api = contentOf(t.e, rules)!, attack = contentOf(t.e, townAttack)!, s = t.ctx.s;
  s.raid.count = 0;
  s.raid.nextAt = s.played + 40;
  t.run(2, () => attack.sails !== null);
  expect(attack.sails!.left).toBeGreaterThan(170);
  expect(s.raid.nextAt! - s.played).toBeGreaterThan(170);
  api.begin();
  // (A Cannon stands: its step up waits for the raid.)
  api.look();
  expect([api.step, api.asks]).toEqual(['upgrade', null]);
  s.raid.count = 1;
  expect(api.asks).toBe('upgrade');
});
