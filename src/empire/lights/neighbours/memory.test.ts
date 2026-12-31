// What a town remembers (Neighbours 10): only what would lose a town, gold, or a raid's peace.
import { describe, expect, test } from 'vitest';
import { GUARDS, SHORE, SIZES, townBySea, type TownRig } from '@/life/lights/fighting/town-attack/harness';
import { createEmpire } from '../../lights-api';
import { PAY } from '../sea/pay';
import { TOWNS } from '../testing';
import { gamesOff, memoryOf, revengeOver, shelfSays } from './memory';
import { neighboursOf } from './rules';
import { MEMORY, STANDING } from './tuning';

const FAR = { id: 'hale', name: 'Hale', x: 60, z: 60, landmass: 2, seed: 77, makes: 'wool', wants: 'apples' } as const;

function rig(): TownRig & { shot(dt?: number): string | null } {
  const t = townBySea({ ...SIZES.middle, ...GUARDS.weak.middle }, 1, [], { 'town-attack': { n: 4, siege: 2 } });
  t.e.setTowns([FAR]);
  t.ctx.s.played = 5000;
  Object.assign(t.ctx.s.raid, { count: 3, nextAt: 9000 });
  t.ctx.townOf('hale').met = true;
  return { ...t, shot: (dt = 10) => ((t.ctx.s.played += dt), neighboursOf(t.e).shotLanded(FAR.x, FAR.z, true)) };
}

test('a save from before this order loads with every town as it stood', () => {
  const old = createEmpire(1, null, 0, []).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...old, chapter: 4, towns: { hale: { met: true, standing: 62 }, far: { met: true, standing: 30, joined: true } }, content: { '@neighbours': { towns: { hale: { hailed: true, quiet: null } }, joins: 1 } } }, 0, []);
  e.setTowns(TOWNS);
  expect(e.towns().map((t) => [t.standing, t.met, t.joined])).toEqual([[62, true, false], [30, true, true]]);
  expect(neighboursOf(e).grudge('hale')).toBeNull();
  // One of hers never turns on her.
  expect(neighboursOf(e).shotLanded(TOWNS[1]!.x, TOWNS[1]!.z, true)).toBeNull();
});

describe('a shot at a town', () => {
  test('hostile at the first; kept in the save', () => {
    const t = rig(), n = neighboursOf(t.e);
    expect(t.shot()).toBe('hale');
    expect(t.e.towns()[0]!.stance).toBe('wary');
    expect(n.grudge('hale')).toBe('hostile');
    const again = createEmpire(1, t.e.snapshot(), 0, []);
    again.setTowns([FAR]);
    expect(neighboursOf(again).grudge('hale')).toBe('hostile');
  });

  test('one meant for an enemy ship by the town, or far from it, is none', () => {
    const t = rig(), n = neighboursOf(t.e);
    t.ctx.claimFoes('sloop', () => [{ id: 'sloop-1', x: FAR.x + 3, z: FAR.z, hits: 3, taken: 0, afloat: true }], () => {});
    expect(t.shot()).toBeNull();
    expect(n.shotLanded(FAR.x + 40, FAR.z, true)).toBeNull();
    expect(n.grudge('hale')).toBeNull();
  });
});

test('a stray ball in a fight a town asked for wrongs it only once that is over', () => {
  const t = rig();
  gamesOff(t.ctx, 'hale', t.ctx.s.played + 15);
  expect(t.shot()).toBeNull();
  expect(t.shot()).toBe('hale');
});

test('sorry takes its price once, only with the gold in hand, and calls its ships off', () => {
  const t = rig(), n = neighboursOf(t.e);
  t.shot();
  const price = n.sorryPrice('hale')!;
  expect(PAY.sorry as readonly number[]).toContain(price);
  t.ctx.s.gold = price - 1;
  expect(n.saySorry('hale')).toBe(false);
  expect(t.ctx.s.gold).toBe(price - 1);
  t.ctx.s.gold = price + 5;
  expect(n.saySorry('hale')).toBe(true);
  expect(n.saySorry('hale')).toBe(false);
  expect(t.ctx.s.gold).toBe(5);
  expect(memoryOf(t.ctx, 'hale')!.due).toBeNull();
  expect(t.e.towns()[0]!.standing).toBeGreaterThanOrEqual(STANDING.neutral);
});

test('sorry always costs less than the dearest thing on its shelf costs her more', () => {
  const t = rig(), n = neighboursOf(t.e);
  t.shot();
  for (const more of [2, 9, 40, 333, 1200, 50_000]) {
    shelfSays(t.ctx, () => more);
    expect(n.sorryPrice('hale')!).toBeGreaterThan(0);
    expect(n.sorryPrice('hale')!).toBeLessThan(more);
  }
});

describe('revenge', () => {
  test('its ships come in the place of a raid, never beside one, and no other follows close', () => {
    const t = rig();
    t.shot();
    const due = memoryOf(t.ctx, 'hale')!.due!;
    expect(due - t.ctx.s.played).toBeGreaterThanOrEqual(MEMORY.revenge[0]);
    expect(t.ctx.s.raid.nextAt!).toBeGreaterThanOrEqual(due + MEMORY.apart);
    t.ctx.s.played = due - 1;
    t.e.touched(t.ctx.s.played);
    t.run(6);
    expect(t.api.now?.by?.town).toBe('hale');
    expect(t.e.raiding).toBe(t.api.now!.id);
    expect(t.api.now!.ships.every((s) => s.x < SHORE)).toBe(true);
  });

  test('beaten, it is over; not beaten, they come once more and never again', () => {
    const t = rig(), m = () => memoryOf(t.ctx, 'hale')!;
    t.shot();
    revengeOver(t.ctx, 'hale', false);
    expect(m().due).not.toBeNull();
    revengeOver(t.ctx, 'hale', false);
    expect(m().due).toBeNull();
    const u = rig();
    u.shot();
    revengeOver(u.ctx, 'hale', true);
    expect(memoryOf(u.ctx, 'hale')!.due).toBeNull();
    expect(neighboursOf(u.e).grudge('hale')).toBe('sore');
  });
});
