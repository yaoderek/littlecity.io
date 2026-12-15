// The chain of lighthouses' rules (order Lighthouses 02) on seed 7's world: which is lit, contested or dead, the
// next and the far one, each one's price, the Great one last; and saves from before the chain load as they were.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { greatLighthouseReach } from '@/empire/light';
import { CHART_SIZE, NEAR_SIZE } from '@/world/big/chart';
import { EMPIRE_SIZE, generateEmpireWorld } from '@/world/big/empire-world';
import { createEmpire, type Empire } from '../../lights-api';
import { BEACON } from '../tuning';
import { newChain } from './state';
import { CHAIN, GREAT } from './tuning';

afterAll(() => setMapSize(48));

const { plan } = generateEmpireWorld(7);
const fixture = (name: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
/** An empire on seed 7's world, opened from `saved`, handed the world as the shell does. */
function opened(saved: unknown): Empire {
  const e = createEmpire(7, saved, 1000);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setLighthouses(plan.lighthouses);
  e.setNations(plan.nations.map((n) => ({ id: n.id, x: n.x, z: n.z })));
  return e;
}
const stateOf = (e: Empire, id: string) => e.lighthouses().find((l) => l.id === id)?.state;
const ten = plan.lighthouses.filter((l) => l.n <= 10);
const at = (id: string) => plan.lighthouses.find((l) => l.id === id)!;

describe('the chain on seed 7', () => {
  test('the tuning: the map, the first price', () => {
    // (World 01.) The chain is the seeded world's, the chart's near sea.
    expect(CHAIN.map).toBe(NEAR_SIZE);
    expect(EMPIRE_SIZE).toBe(CHART_SIZE);
    expect(BEACON.price).toBe(CHAIN.gold[0]);
    expect(plan.lighthouses.map((l) => l.id)).toEqual(['beacon', 'beacon-2', 'beacon-3', 'beacon-4', 'beacon-5', 'fort:red-sails', 'beacon-7', 'beacon-8', 'beacon-9', 'beacon-10', GREAT.id]);
  });

  test("today's save with the beacon relit: number 1 is lit, the next is number 2 at 1,400", () => {
    const e = opened(fixture('save-beacon-lit'));
    expect(stateOf(e, 'beacon')).toBe('lit');
    expect(e.lighthouses().filter((l) => l.state === 'lit').map((l) => l.n)).toEqual([1]);
    expect(e.nextLighthouse()).toEqual({ id: 'beacon-2', x: at('beacon-2').x, z: at('beacon-2').z });
    expect(e.beaconPrice).toBe(600);
    expect(e.lighthousePrice('beacon-2')).toEqual({ gold: 600 });
    expect(e.lights().some((l) => l.id === 'beacon:beacon')).toBe(true);
    expect(e.finds().relit).toEqual(['beacon']);
  });

  test('a save with the Red Sails beaten: number 6 is lit', () => {
    const e = opened(fixture('save-red-sails-beaten'));
    expect(stateOf(e, 'fort:red-sails')).toBe('lit');
    expect(stateOf(e, 'beacon')).toBe('lit');
    expect(e.nextLighthouse()?.id).toBe('beacon-2');
    expect(e.litWater().some((w) => w.id === 'fort:red-sails')).toBe(true);
  });

  test('a save with neither and no chain: all dark, the next is the beacon at 400', () => {
    const e = opened(fixture('save-neither'));
    expect(e.lighthouses().every((l) => l.state === 'dead')).toBe(true);
    expect(e.nextLighthouse()?.id).toBe('beacon');
    expect(e.beaconPrice).toBe(400);
    expect((e.snapshot() as { chain: unknown }).chain).toEqual(newChain());
  });

  test('a save whose chain is broken loads with what was lit still lit', () => {
    const saved = fixture('save-chain-broken');
    expect(typeof saved.chain).toBe('string');
    const e = opened(saved);
    expect(stateOf(e, 'beacon')).toBe('lit');
    expect(e.lighthouses().filter((l) => l.state === 'contested')).toEqual([]);
    for (const chain of [null, 5, [], { begun: 'x' }, { begun: [1, 'beacon-3', 'beacon-3'] }]) {
      const o = opened({ ...saved, chain });
      expect(o.lighthouses().filter((l) => l.state === 'contested').map((l) => l.id)).toEqual(Array.isArray((chain as { begun?: unknown })?.begun) ? ['beacon-3'] : []);
    }
  });

  test('contested: dark with its taking begun, kept in the save', () => {
    const e = opened({ ...fixture('save-beacon-lit'), chain: { begun: ['beacon-4', 'beacon'] } });
    expect(stateOf(e, 'beacon-4')).toBe('contested');
    expect(stateOf(e, 'beacon')).toBe('lit');
    expect((e.snapshot() as { chain: unknown }).chain).toMatchObject({ begun: ['beacon-4', 'beacon'] });
  });

  test('each one is bought at its own price, out of order too; a fort never; the Great one last', () => {
    const e = opened({ ...fixture('save-beacon-lit'), gold: 100_000 });
    for (const l of plan.lighthouses) e.found(l.id);
    // Number 4 before 2 and 3: its own 1,200 (2 and 3 want oil and blocks carried out first: price.test.ts).
    expect(e.relight('beacon-4')).not.toBeNull();
    expect(e.gold).toBe(100_000 - 1200);
    expect(e.nextLighthouse()?.id).toBe('beacon-2');
    // The fort is not bought; nor the Great one while any of the ten is dark.
    expect(e.relight('fort:red-sails')).toBeNull();
    expect(e.relight(GREAT.id)).toBeNull();
    expect(e.gold).toBe(98_800);
    expect(e.lighthouses().map((l) => l.gold)).toEqual([...CHAIN.gold, CHAIN.great]);
  });

  test('all ten lit: the Great one next at 8,000; lit, its light and water cover the map; then none', () => {
    const relit = ten.filter((l) => l.kind !== 'fort').map((l) => ({ id: l.id, x: l.x, z: l.z }));
    const beaten = fixture('save-red-sails-beaten');
    const e = opened({ ...beaten, relit, seen: plan.lighthouses.map((l) => l.id), gold: 25_000 });
    expect(e.nextLighthouse()?.id).toBe(GREAT.id);
    expect(e.beaconPrice).toBe(CHAIN.great);
    expect(e.farLighthouse()).toBeNull();
    const light = e.relight(GREAT.id)!;
    expect(light.reach).toBe(greatLighthouseReach(NEAR_SIZE));
    expect(e.gold).toBe(17_000);
    expect(e.nextLighthouse()).toBeNull();
    expect(e.beaconPrice).toBe(0);
    const water = e.litWater().find((w) => w.id === `beacon:${GREAT.id}`)!;
    expect(water.reach).toBeGreaterThanOrEqual(Math.hypot(NEAR_SIZE, NEAR_SIZE));
    // Reopened: still the Great one's reach.
    const again = opened(e.snapshot());
    expect(again.lights().find((l) => l.id === `beacon:${GREAT.id}`)?.reach).toBe(greatLighthouseReach(NEAR_SIZE));
    expect(stateOf(again, GREAT.id)).toBe('lit');
  });

  test('the far lighthouse: none until three are lit, then the lowest dark past the next within 105 of the fire or a lit one', () => {
    const lit = (ids: string[]) => opened({ ...fixture('save-neither'), relit: ids.map((id) => ({ id, x: at(id).x, z: at(id).z })) });
    expect(lit(['beacon', 'beacon-2']).farLighthouse()).toBeNull();
    const e = lit(['beacon', 'beacon-2', 'beacon-3']);
    expect(e.nextLighthouse()?.id).toBe('beacon-4');
    const fire = plan.landing.fire;
    const from = [fire, at('beacon'), at('beacon-2'), at('beacon-3')];
    const want = ten.find((l) => l.n > 4 && from.some((p) => Math.hypot(p.x - l.x, p.z - l.z) <= CHAIN.far))!;
    expect(e.farLighthouse()).toEqual({ id: want.id, x: want.x, z: want.z });
    expect(want.n).toBe(5);
  });
});

describe('with no chain handed over', () => {
  test('every beacon find is one: the chain ids keep their numbers, the others take the next free in the order given', () => {
    const e = createEmpire(1, null, 0);
    e.setFinds([
      { id: 'b1', kind: 'beacon', x: 120, z: 100, landmass: 1 },
      { id: 'beacon-3', kind: 'beacon', x: 150, z: 100, landmass: 1 },
      { id: 'w', kind: 'wreck', x: 1, z: 1, landmass: 0 },
      { id: 'b2', kind: 'beacon', x: 160, z: 140, landmass: 1 },
    ]);
    expect(e.lighthouses().map((l) => [l.id, l.n, l.gold])).toEqual([
      ['b1', 1, 400],
      ['b2', 2, 600],
      ['beacon-3', 3, 900],
    ]);
    expect(e.nextLighthouse()?.id).toBe('b1');
    e.setLighthouses([]);
    expect(e.lighthouses().length).toBe(3);
  });
});
