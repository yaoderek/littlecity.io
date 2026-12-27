import { describe, expect, test } from 'vitest';
import '@/life/lights/towns/grow';
import { AREA } from '@/empire/lights/sea/pay';
import { LightField } from '@/empire/light';
import { areasOf } from '@/world/big/areas';
import { CHART_SIZE } from '@/world/big/chart';
import { generateEmpireWorld } from '@/world/big/empire-world';
import rules from './areas.rules';
import { sailedIn } from './sailed';

const plan = generateEmpireWorld(7, { landing: 9 }).plan;
const map = areasOf(plan);

function played(saved?: unknown, sailed = true): { api: NonNullable<ReturnType<typeof rules.install>['api']>; bag: ReturnType<typeof rules.read>; paid: number[] } {
  const paid: number[] = [], bag = rules.read(saved);
  const s = { fire: plan.landing.fire, content: { areas: bag }, sea: { sailed } };
  const ctx = { s, rate: 0, restaff() {}, emit() {}, payGold: (g: number) => void paid.push(g) };
  return { api: rules.install({ ctx: ctx as never, bag, seed: 7 }).api!, bag, paid };
}

describe('the chart’s areas', () => {
  test('every column of the chart lies in one area, and each area opens all of its own', () => {
    const count = map.list.map(() => 0);
    let none = 0;
    for (let z = 0; z < CHART_SIZE; z++)
      for (let x = 0; x < CHART_SIZE; x++) {
        const i = map.at(x, z);
        if (i < 0) none++;
        else count[i]!++;
      }
    expect(none).toBe(0);
    map.list.forEach((_a, i) => expect(map.columns(i, 0, 0).at.length).toBe(count[i]));
    expect(new Set(map.list.map((a) => a.id)).size).toBe(map.list.length);
    // (Every area is a real piece of sea to sail into: none is swallowed by its neighbours.)
    expect(Math.min(...count)).toBeGreaterThan(1500);
  });

  test('an area pays once, and home never', () => {
    const { api, paid } = played();
    expect(api.begin(map, () => false, 0 as never)).toBeNull();
    const i = map.list.findIndex((a) => a.name === 'Haverstock');
    expect(api.discover(i, 0 as never)?.gold).toBe(AREA[0]);
    expect(api.discover(i, 0 as never)).toBeNull();
    expect(api.discover(0, 0 as never)).toBeNull();
    expect(paid).toEqual([AREA[0]]);
  });

  test('an older save has the areas she had been in, paid in one sum, once', () => {
    const been = new Set([1, 2]);
    const { api, bag, paid } = played(undefined);
    expect(api.begin(map, (i) => been.has(i), 0 as never)?.n).toBe(2);
    expect(paid.length).toBe(1);
    const again = played(JSON.parse(JSON.stringify(bag)));
    expect(again.api.begin(map, () => true, 0 as never)).toBeNull();
    expect(again.api.has(1) && again.api.has(2) && !again.api.has(3)).toBe(true);
  });

  test('only water she sailed counts: not what land, a rocket or a lane beside it has seen, and nothing before she ever sailed', () => {
    const c = map.middle(map.list.findIndex((a) => a.id === 'middleholm')), i = map.at(c.x, c.z);
    const been = (line: (x: number, z: number) => boolean, clear = (_x: number, _z: number): boolean => false): boolean => sailedIn(map, CHART_SIZE, line, clear)[i]!;
    expect(been((x) => Math.abs(x - c.x) <= 18)).toBe(true);
    expect(been((x, z) => Math.hypot(x - c.x, z - c.z) <= 44)).toBe(false);
    let west = c.x;
    while (map.at(west, c.z) === i) west--;
    expect(been((x, z) => Math.hypot(x - (west - 12), Math.max(0, Math.abs(z - c.z) - 20)) <= 18)).toBe(false);
    expect(been((x, z) => Math.hypot(x - c.x, z - c.z) <= 40, (x, z) => Math.hypot(x - c.x, z - c.z) <= 32)).toBe(false);
    expect(played(undefined, false).api.begin(map, () => true, 0 as never)).toBeNull();
  });

  test('an area opened stays open in what is saved, under a lamp come and gone', () => {
    const seen = new Uint8Array(64 * 64), f = new LightField(64, seen);
    f.open([65, 66]);
    f.rebuild([{ id: 'l', x: 2, z: 2, reach: 6 } as never]);
    f.rebuild([]);
    expect(new LightField(64, seen.slice()).bytes[65]).toBe(3);
  });
});
