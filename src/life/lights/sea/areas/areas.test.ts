import { describe, expect, test } from 'vitest';
import '@/life/lights/towns/grow';
import { AREA } from '@/empire/lights/sea/pay';
import { LightField } from '@/empire/light';
import { areasOf } from '@/world/big/areas';
import { CHART_SIZE, nearAt, NEAR_SIZE } from '@/world/big/chart';
import { generateEmpireWorld } from '@/world/big/empire-world';
import rules from './areas.rules';

const plan = generateEmpireWorld(7, { landing: 9 }).plan;
const map = areasOf(plan);

function played(saved?: unknown): { api: NonNullable<ReturnType<typeof rules.install>['api']>; bag: ReturnType<typeof rules.read>; paid: number[] } {
  const paid: number[] = [], bag = rules.read(saved);
  const s = { fire: plan.landing.fire, content: { areas: bag } };
  const ctx = { s, rate: 0, restaff() {}, emit() {}, payGold: (g: number) => void paid.push(g) };
  return { api: rules.install({ ctx: ctx as never, bag, seed: 7 }).api!, bag, paid };
}

describe('the chart’s areas', () => {
  test('every column of the near sea lies in one area, and each area opens all of its own', () => {
    const near = nearAt(9), count = map.list.map(() => 0);
    let none = 0;
    for (let z = 0; z < CHART_SIZE; z++)
      for (let x = 0; x < CHART_SIZE; x++) {
        const i = map.at(x, z);
        if (i >= 0) count[i]!++;
        else if (x >= near.x && z >= near.z && x < near.x + NEAR_SIZE && z < near.z + NEAR_SIZE) none++;
      }
    expect(none).toBe(0);
    map.list.forEach((_a, i) => expect(map.columns(i, near.x, near.z).at.length).toBe(count[i]));
    expect(new Set(map.list.map((a) => a.name ?? a.id)).size).toBe(map.list.length);
  });

  test('an area pays once, and home never', () => {
    const { api, paid } = played();
    expect(api.begin(map, () => 0, 0 as never)).toBeNull();
    const i = map.list.findIndex((a) => a.name === 'Haverstock');
    expect(api.discover(i, 0 as never)?.gold).toBe(AREA[0]);
    expect(api.discover(i, 0 as never)).toBeNull();
    expect(api.discover(0, 0 as never)).toBeNull();
    expect(paid).toEqual([AREA[0]]);
  });

  test('an older save has the areas she had been in, paid in one sum, once', () => {
    const been = new Set([1, 2]);
    const { api, bag, paid } = played(undefined);
    expect(api.begin(map, (i) => (been.has(i) ? 0.4 : 0.02), 0 as never)?.n).toBe(2);
    expect(paid.length).toBe(1);
    const again = played(JSON.parse(JSON.stringify(bag)));
    expect(again.api.begin(map, () => 1, 0 as never)).toBeNull();
    expect(again.api.has(1) && again.api.has(2) && !again.api.has(3)).toBe(true);
  });

  test('an area opened stays open in what is saved, under a lamp come and gone', () => {
    const seen = new Uint8Array(64 * 64), f = new LightField(64, seen);
    f.open([65, 66]);
    f.rebuild([{ id: 'l', x: 2, z: 2, reach: 6 } as never]);
    f.rebuild([]);
    expect(new LightField(64, seen.slice()).bytes[65]).toBe(3);
  });
});
