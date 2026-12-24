// (Home 30) What the guide offers while she waits for gold (./earner-plan.ts): where it fits, that it is offered in the wait and no
// longer, and that a Plaza laid where it says makes the shop, and the pay, it said.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { night, Stage } from '@/app/lights-ready';
import { key, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { loadContentRules } from '@/empire/lights/shared/content';
import { breadTown } from '@/life/lights/home/bread/bread-field.scene';
import { bakesAt } from '@/rules/life/L23.jobs.rule';
import { shopTypeOf } from '@/rules/roles/R-H07.shop.rule';
import { setBuildGate } from '@/world/world';
import { planBakery, planShop, type EarnerGround } from './earner-plan';
import { factsAt, firstStep, STEPS, type Facts } from './steps';
import { todoRows } from './todo';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const flat = (built: readonly string[] = []): EarnerGround => ({ level: () => 1, bare: (x, z) => !built.includes(`${x},${z}`), may: () => true });

test('a shop: four squares against a wall, at the house whose shop pays most, on its own level', () => {
  const homes = [{ cols: [{ x: 10, z: 10 }], y: 1, pays: 0.21 }, { cols: [{ x: 20, z: 10 }], y: 1, pays: 0.38 }];
  const p = planShop(flat(['10,10', '20,10']), homes, { x: 10, z: 12 })!;
  expect(p.pays).toBe(0.38);
  expect(new Set(p.cols.map((c) => `${c.x},${c.z}`)).size).toBe(4);
  expect(p.cols.some((c) => Math.abs(c.x - 20) + Math.abs(c.z - 10) === 1)).toBe(true);
  // Two houses on one Plaza are two shops: what both pay is said.
  expect(planShop(flat(['20,10', '21,10']), [homes[1]!, { cols: [{ x: 21, z: 10 }], y: 1, pays: 0.38 }], { x: 10, z: 12 })!.pays).toBeCloseTo(0.76, 5);
  expect(planShop({ ...flat(), level: () => 2 }, homes, { x: 10, z: 12 })).toBeNull();
});

test('a second bakery: beside the windmill, touching no other house, a side open for its door', () => {
  const built = ['5,5', '6,5'];
  const p = planBakery(flat(built), [{ x: 5, z: 5 }], (x, z) => built.includes(`${x},${z}`))!;
  const c = p.cols[0]!;
  expect(Math.abs(c.x - 5) + Math.abs(c.z - 5)).toBe(1);
  expect(Math.abs(c.x - 6) + Math.abs(c.z - 5)).toBeGreaterThan(1);
  expect(planBakery({ ...flat(built), may: () => false }, [{ x: 5, z: 5 }], () => false)).toBeNull();
});

describe('offered in the wait for the boat’s gold', () => {
  const wait: Partial<Facts> = {
    chapter: 3, inHand: null, gold: 30, orchards: 1, stall: { price: 0, blocks: 1, held: 0, built: 1, earning: 1 }, bread: { part: null, short: 0, sold: false },
    boat: { repaired: false, cost: 150 }, seen: new Set(['mend', 'almanac-more', 'felled']), earn: { kind: 'shop', gain: 0.38, short: 0 },
  };
  const said = (o: Partial<Facts>): string | undefined => firstStep(STEPS, factsAt({ ...wait, ...o }))?.id;
  test('one at a time, the shop then the stall, then the mend; none once the gold is there or before bread', () => {
    expect(said({})).toBe('earn-shop');
    expect(said({ shops: 1, earn: { kind: 'stall', gain: 0.3, short: 0 } })).toBe('earn-stall');
    expect(said({ earn: null })).toBe('boat-mend');
    expect(said({ gold: 150 })).toBe('boat-mend');
    expect(said({ bread: { part: 'mill', short: 0, sold: false } })).toBe('bread-mill');
    expect(todoRows(factsAt({ ...wait }))[0]).toMatchObject({ id: 'earn-shop', text: 'earn.log-shop', cost: { free: true }, pays: { rate: 0.38 } });
  });
});

describe('the shop it says is the shop she gets', () => {
  test.each([7, 12, 31, 48])('seed %i', { timeout: 60_000 }, (seed) => {
    const st = new Stage(seed);
    night(st);
    // (Bread is made already, as when the shop is offered: a town with no bakery bakes in its shop.)
    breadTown(st, null, { x: 72, z: 93, zoom: 2.6 });
    st.look();
    const w = () => st.b.world;
    const level = (x: number, z: number): number => st.b.ground(x, z);
    const g: EarnerGround = { level, bare: (x, z) => !w().blocks.has(key(x, level(x, z), z)) && !w().floors.has(key(x, level(x, z), z)), may: () => true };
    const houses = [...st.plans!.shape.structures.values()].filter((s) => s.kind === 'house' && st.plans!.shape.roles.get(s.id)?.role !== 'mill-house' && Math.hypot(keyX(s.cells[0]!) - st.fire.x, keyZ(s.cells[0]!) - st.fire.z) < 20);
    let laid = 0;
    for (const s of houses) {
      const ground = s.cells.filter((c) => keyY(c) === level(keyX(c), keyZ(c)));
      const p = ground.length ? planShop(g, [{ cols: ground.map((c) => ({ x: keyX(c), z: keyZ(c) })), y: keyY(ground[0]!), pays: 1 }], st.fire) : null;
      if (!p) continue;
      const type = shopTypeOf(w().seed, s.cells[0]!, false);
      const bakes = type === 'bakery' || bakesAt(w().seed, s.id);
      for (const c of p.cols) st.b.plaza(c.x, c.z);
      st.look();
      const shape = st.plans!.shape;
      const now = [...shape.structures.values()].find((q) => q.cells.includes(s.cells[0]!))!;
      expect(shape.roles.get(now.id)?.role).toBe('shop');
      expect([...shape.tags.get(now.id)!]).toContain(`shop:${type}`);
      // (A third of shops are given a baker, and pay as a bakery does.)
      expect(st.e.producers().find((q) => q.key.endsWith(`@${s.cells[0]}`))?.kind).toBe(bakes ? 'bakery' : 'shop');
      laid++;
      break;
    }
    expect(laid).toBe(1);
  });
});
