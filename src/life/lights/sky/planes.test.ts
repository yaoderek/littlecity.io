// Her planes are never lost, and cost what the card says (Fighting 48).
import { expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { SEA_Y } from '@/core/grid';
import { BOMB, lifted, planeAt, toward } from './fly';
import planesRules, { PLANE_LIST, PLANE_PRICE } from './planes.rules';

type Snap = { gold: number; blocksIn: number; owned: Record<string, number>; content: Record<string, unknown> };
const opened = (change: (s: Snap) => void = () => {}, from?: unknown) => {
  const s = structuredClone(from ?? createEmpire(7, null, 1000, [planesRules]).snapshot()) as Snap;
  change(s);
  const e = createEmpire(7, s, 1000, [planesRules]);
  return { e, p: contentOf(e, planesRules)! };
};
const rich = (s: Snap): void => void ((s.gold = 100_000), (s.blocksIn = 2000));

test('a plane costs its gold and Blocks once, and none is built without them', () => {
  const poor = opened((s) => void (s.gold = 10));
  expect(poor.p.build('glider')).toBe(false);
  expect(poor.e.gold).toBe(10);
  const { e, p } = opened(rich), gold = e.gold, blocks = e.blocks;
  expect(p.build('biplane')).toBe(true);
  expect(gold - e.gold).toBe(PLANE_PRICE.biplane.gold);
  expect(blocks - e.blocks).toBe(PLANE_PRICE.biplane.blocks);
  expect(p.build('biplane')).toBe(false);
  expect(gold - e.gold).toBe(PLANE_PRICE.biplane.gold);
});

test('every plane comes back: shot down, fetched, or the page closed while she flew', () => {
  for (const k of PLANE_LIST) {
    const { e, p } = opened(rich);
    p.build(k);
    expect(p.launch(k)).toBe(true);
    // The page is closed in the air: opened again, she is hers and on her way.
    const again = opened(undefined, e.snapshot());
    expect(again.p.has(k)).toBe(true);
    expect(again.p.waits(k)).toBeLessThanOrEqual(PLANE_PRICE[k].anew);
    p.back(k, 'lost');
    expect(p.has(k)).toBe(true);
    expect(p.waits(k)).toBe(PLANE_PRICE[k].anew);
    const gold = e.gold;
    expect(p.hurry(k)).toBe(true);
    expect(gold - e.gold).toBe(p.hurryFor(k));
    expect(p.waits(k)).toBe(0);
    p.launch(k);
    p.back(k, 'strip');
    expect(p.waits(k)).toBe(0);
  }
});

test("a glider bought in the ship's shop is hers at the runway, with one runway given, once", () => {
  const { e, p } = opened((s) => void (s.content.shop = { open: ['glider'] }));
  const runways = (x: unknown): number => (x as Snap).owned.runway ?? 0;
  expect(p.has('glider')).toBe(true);
  expect(runways(e.snapshot())).toBe(1);
  expect(p.news()).toBe(true);
  expect(p.news()).toBe(false);
  // (Kept by the save, though the Shop knows no glider any more: still hers, no second runway, not told again.)
  const again = opened(undefined, e.snapshot());
  expect(runways(again.e.snapshot())).toBe(1);
  expect(again.p.has('glider')).toBe(true);
  expect(again.p.news()).toBe(false);
});

test('a bag gone wrong opens', () => {
  for (const bad of [null, 7, { have: 'x', ready: { glider: 1e12 }, out: 'zeppelin' }, { have: ['glider', 'ufo'], ready: { glider: 1e12 } }]) {
    const { p } = opened((s) => void (s.content.planes = bad));
    expect(p.waits('glider')).toBeLessThanOrEqual(PLANE_PRICE.glider.anew);
  }
});

test('clouds stretch a flight, and never keep a plane up for good', () => {
  for (const k of PLANE_LIST) {
    const p = planeAt(k, 0, 10, 0, 0);
    let up = 0;
    // (A cloud every five seconds, as often as anybody could meet one.)
    while (p.left > 0 && up < 999) {
      p.left -= 5;
      up += 5;
      lifted(p);
    }
    expect(up).toBeGreaterThan(p.how.time);
    expect(up).toBeLessThan(p.how.time * 1.6);
  }
});

test('a bomb let go near a ship finds it, sailing or not', () => {
  const ship = { x: 40, y: SEA_Y, z: 0 }, b = { x: 36, y: SEA_Y + 9, z: 14, vx: 0, vy: 0, vz: -17 };
  for (let i = 0; i < 400 && b.y > SEA_Y; i++) {
    ship.x += 2.4 * 0.01;
    toward(b, ship);
    b.vy -= BOMB.falls * 0.01;
    b.x += b.vx * 0.01;
    b.y += b.vy * 0.01;
    b.z += b.vz * 0.01;
  }
  expect(Math.hypot(b.x - ship.x, b.z - ship.z)).toBeLessThan(0.5);
});
