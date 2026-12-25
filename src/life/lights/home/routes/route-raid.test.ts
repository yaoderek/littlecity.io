// Raiders on her trade routes (Home 18, part 2; ./route-raid.rules.ts), on an open sea with a headland in it.
import { PAY } from '@/empire/lights/sea/pay';
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { strikeFoe } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import wreckage from '../../fighting/wreckage/wreckage.rules';
import { ROUTE_RAID } from '@/empire/lights/home/tuning';
import { SeaRoute } from '../../towns/trader';
import { besideRoute, escortStep } from '../../ships/fleet.system';
import { CRUISE, Ply } from '../../ships/ply';
import raid, { RAIDER_ID, type RouteRaid, type RouteRaidBag, type Trader } from './route-raid.rules';

type Struck = (id: string) => void;
function make(o: { saved?: unknown; open?: boolean; land?: (x: number, z: number) => boolean; resting?: boolean } = {}) {
  const land = o.land ?? (() => false);
  const s = { played: 0, content: {} as Record<string, unknown> }, robbed: number[] = [];
  let foes: () => { id: string }[] = () => [], strike: Struck = () => undefined;
  const ctx = {
    s,
    isWater: (x: number, z: number) => !land(x, z),
    world: undefined,
    emit: () => undefined,
    resting: () => o.resting ?? false,
    claimFoes: (_n: string, list: typeof foes, struck: Struck) => ([foes, strike] = [list, struck]),
    realm: {
      open: () => o.open ?? true,
      harbours: () => [{ id: 'home', x: 0, z: 0 }, { id: 'far', x: 400, z: 0 }],
      routes: () => [{ ship: 1, robbed: robbed.length }],
      rob: (id: number) => robbed.push(id),
    },
  };
  const rules = raid as unknown as { read(v: unknown): RouteRaidBag; install(o: { ctx: unknown; bag: RouteRaidBag; seed: number }): { api: RouteRaid } };
  const bag = rules.read(o.saved);
  s.content['route-raid'] = bag;
  const { api } = rules.install({ ctx, bag, seed: 7 });
  const t: Trader = { ship: 1, x: 100, z: 0, yaw: Math.PI / 2, sailing: true, guard: null };
  /** Sails on for `seconds`; what happened on the way. */
  const run = (seconds: number, guarded = false, each?: () => void): string[] => {
    const said: string[] = [];
    for (let k = 0; k < seconds * 20; k++) {
      s.played += 0.05;
      if (api.raider?.phase !== 'alongside') t.x += CRUISE * 0.05;
      t.guard = guarded ? { id: 3, x: t.x - 5, z: t.z + ROUTE_RAID.guard.off } : null;
      const did = api.step(0.05, [t]);
      if (did.came) said.push('came');
      if (did.end) said.push(did.end);
      each?.();
    }
    return said;
  };
  return { api, bag, t, run, robbed, s, foes: () => foes(), strike: () => strike(RAIDER_ID) };
}

describe('raiders on her routes', () => {
  test('the first gives her time; alone she loses her cargo, once, and the next is minutes off', () => {
    const w = make();
    expect(w.run(ROUTE_RAID.first - 5)).toEqual([]);
    expect(w.api.raider).toBeNull();
    // (Off the start again: it never comes close to a harbour.)
    w.t.x = 100;
    expect(w.run(70)).toEqual(['came', 'robbed']);
    expect(w.robbed).toEqual([1]);
    expect(w.bag.next! - ROUTE_RAID.first).toBeGreaterThanOrEqual(ROUTE_RAID.every[0]);
    expect(w.api.last).toMatchObject({ end: 'robbed', ship: 1 });
  });
  test.each([1, -1] as const)('an escort drives it off, whichever side it comes (%i), and nothing is taken', (side) => {
    const w = make();
    expect(w.api.come(w.t)).toBe(true);
    w.bag.raider!.side = side;
    expect(w.run(50, true)).toEqual(['driven']);
    expect(w.robbed).toEqual([]);
    expect(w.api.last).toMatchObject({ end: 'driven', guard: 3 });
    // It is gone, and no foe is left on the water.
    w.run(20, true);
    expect(w.foes()).toEqual([]);
  });
  test('(Home 33) none sets out while nobody is at the game', () => {
    const w = make({ resting: true });
    expect(w.run(ROUTE_RAID.first + 120)).toEqual([]);
    expect(w.api.raider).toBeNull();
  });
  test('it never sails over land, and a headland between them does not stop it', () => {
    // A long headland north of her way: the raider's straight line to her is cut soon after it sees her.
    const land = (x: number, z: number): boolean => x >= 104 && x < 128 && z >= 5 && z < 30;
    const w = make({ land });
    Object.assign(w.t, { x: 92 });
    expect(w.api.come(w.t)).toBe(true);
    let ashore = 0;
    const said = w.run(55, false, () => {
      const r = w.api.raider;
      if (r && land(Math.floor(r.x), Math.floor(r.z))) ashore++;
    });
    expect([said, ashore]).toEqual([['robbed'], 0]);
  });
  test('none comes where the sea fort guards', () => {
    const w = make({ open: false });
    expect(w.api.come(w.t)).toBe(false);
    w.run(ROUTE_RAID.first + 5);
    w.t.x = 150;
    expect(w.run(20)).toEqual([]);
  });
  test('sunk by her own guns it is gone', () => {
    const w = make();
    w.api.come(w.t);
    expect(w.foes()).toHaveLength(1);
    for (let k = 0; k < ROUTE_RAID.hits; k++) w.strike();
    expect(w.api.raider).toBeNull();
    expect(w.api.last?.end).toBe('sunk');
  });
  test('saved in the middle of a raid it goes on; a broken bag is a quiet sea', () => {
    const w = make();
    w.api.come(w.t);
    w.run(3);
    const again = make({ saved: JSON.parse(JSON.stringify(w.bag)) });
    again.t.x = w.t.x;
    expect(again.api.raider).toMatchObject({ ship: 1, phase: 'hunts' });
    expect(again.run(50)).toEqual(['robbed']);
    expect(make({ saved: { raider: { ship: 'x' }, next: 'soon' } }).bag).toEqual({ raider: null, next: null, n: 0 });
  });
});

test('in the whole game: sunk, its prize floats there as a wreck', () => {
  let ctx: Ctx | null = null;
  const asker = defineRules({ name: 'asker', read: () => ({}), install: (o) => ((ctx = o.ctx), {}) });
  const content = [wreckage, raid, asker] as never[];
  const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, content: { 'route-raid': { raider: { ship: 1, x: 60, z: 60, yaw: 0, phase: 'flees', t: 1, side: 1, laden: true }, next: 900, n: 1 } } }, 0, content);
  e.setFire(20, 20);
  e.setWater(() => true);
  for (let k = 0; k < ROUTE_RAID.hits; k++) strikeFoe(ctx!, RAIDER_ID);
  const left = JSON.parse(JSON.stringify(e.snapshot())) as { content: Record<string, unknown> };
  expect(left.content['route-raid']).toMatchObject({ raider: null });
  expect(JSON.stringify(left.content.wreckage)).toContain(`"gold":${PAY.routeRaider.gold},"blocks":${PAY.routeRaider.blocks}`);
});

test('an escort keeps with the ship it guards, out and back, and lies when she lies', () => {
  const g = new Ply(200);
  g.state = 'home';
  let p = 0.05;
  const go = (v: number, seconds: number): number => {
    let far = 0;
    for (let k = 0; k < seconds * 20; k++) {
      p += (v * 0.05) / 200;
      escortStep(g, { p, speed: v }, 0.05);
      if (k > seconds * 10) far = Math.max(far, Math.abs(p - g.p) * 200);
    }
    return far;
  };
  expect(go(CRUISE, 60)).toBeLessThan(2);
  expect(go(0, 20)).toBeLessThan(0.5);
  expect(g.speed).toBe(0);
  expect(go(-CRUISE, 40)).toBeLessThan(2);
});

test('an escort sails beside her trader, and draws in where the shore is near', () => {
  const lead = new SeaRoute([{ x: 0, z: 0 }, { x: 120, z: 0 }]);
  // Which hand is "beside" here, then a shore on that hand between 50 and 70, two columns off the trader's way.
  const hand = Math.sign(besideRoute(lead, 4, () => true).at(60).z);
  const open = (x: number, z: number): boolean => !(x >= 50 && x < 70 && z * hand > 2);
  const r = besideRoute(lead, 4, open);
  const off = (x: number): number => {
    let best = r.at(0);
    for (let s = 0; s <= r.length; s += 0.25) if (Math.abs(r.at(s).x - x) < Math.abs(best.x - x)) best = r.at(s);
    return best.z * hand;
  };
  expect(off(20)).toBeCloseTo(4, 1);
  expect(off(60)).toBeLessThan(0.6);
  expect(off(110)).toBeCloseTo(4, 1);
});
