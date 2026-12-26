// (Home 32.5) A ship sent home comes home and moors, through a reload; never out of a fight; called off by her helm.
import { beforeAll, describe, expect, test } from 'vitest';
import { tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { FleetShip } from './fleet.rules';
import { fleetSea, HOME, type FleetSea } from './fleet.sea';
import homeward, { type Berth, type Homeward } from './homeward.rules';

beforeAll(async () => {
  await loadContentRules();
});

/** Her berths off the home pier: the first boat's at it, the cogs' below. */
const berth = (ship: FleetShip): Berth => (ship === 'first' ? { ...HOME, heading: 90 } : { x: HOME.x, z: HOME.z + 8 * ship, heading: 90 });
const sea = (o: Parameters<typeof fleetSea>[0] = {}): { w: FleetSea; h: Homeward } => {
  const w = fleetSea({ ...o, more: [homeward] });
  const h = contentOf(w.e, homeward)!;
  h.berths(berth);
  return { w, h };
};
const lies = (w: FleetSea, ship: FleetShip) => w.f.ships().find((s) => s.ship === ship)!;

describe('sent home', () => {
  test('all of them, from far out: each comes to her berth and lies moored at home', () => {
    const { w, h } = sea();
    w.f.lay('first', HOME.x + 60, HOME.z, 90);
    w.f.lay(1, HOME.x + 70, HOME.z + 12, 90);
    expect(h.sendAll()).toEqual({ sent: 2, fight: false });
    w.run(3);
    expect(h.going(1)).toBe(true);
    w.run(150);
    for (const s of ['first', 1] as const) expect(lies(w, s).lies).toBe('home');
    expect(h.going('first') || h.going(1)).toBe(false);
    const f = lies(w, 'first');
    expect(Math.hypot(f.x - HOME.x, f.z - HOME.z)).toBeLessThan(0.1);
    expect(h.send(1)).toBe('home');
  });

  test('round the land in her way; and a foe that comes on the way does not stop her: told once', () => {
    const { w, h } = sea({ land: (x, z) => x >= 70 && x < 76 && z > 30 && z < 150 });
    let foe = false;
    w.ctx().claimFoes('sentry', () => (foe ? [{ id: 'sentry-1', x: 60, z: 156, hits: 9, taken: 0, afloat: true, armed: { reach: 12, lay: 90, wait: 90, reload: 90 } }] : []), () => {});
    w.f.lay(1, HOME.x + 60, HOME.z + 10, 90);
    expect(h.send(1)).toBe('sent');
    let far = 0;
    // (Come once she is on her way past there: known before, she goes round it.)
    w.run(120, () => (foe = (far = Math.max(far, lies(w, 1).z)) > 145));
    expect(far).toBeGreaterThan(149);
    expect(lies(w, 1).lies).toBe('home');
    expect(h.met).toEqual([1]);
  });

  test('sent from beside the ship at the helm she leaves her line; a reload does not stop her', () => {
    const { w, h } = sea();
    const her = { x: HOME.x + 70, z: HOME.z + 40 };
    const tell = (): void => tellHer(w.ctx(), { ...her, heading: 90, craft: { kind: 'cog', ship: 2 } as never });
    w.f.lay(1, her.x, her.z + 6, 90);
    w.run(2, tell);
    expect(lies(w, 1).lies).toBe('with');
    expect(h.send(1)).toBe('sent');
    w.run(5, tell);
    expect(lies(w, 1).following).toBe(false);
    const again = sea({ saved: w.e.snapshot() as unknown as Record<string, unknown> });
    expect(again.h.going(1)).toBe(true);
    again.w.run(150);
    expect(lies(again.w, 1).lies).toBe('home');
  });

  test('"Join fleet" and "Stay here" call her off', () => {
    const { w, h } = sea();
    w.f.lay(1, HOME.x + 70, HOME.z, 90);
    h.send(1);
    w.run(2);
    h.stay(1);
    const at = lies(w, 1);
    w.run(5);
    expect(Math.hypot(lies(w, 1).x - at.x, lies(w, 1).z - at.z)).toBeLessThan(0.01);
    h.send(1);
    const tell = (): void => tellHer(w.ctx(), { x: at.x, z: at.z + 12, heading: 90, craft: { kind: 'cog', ship: 2 } as never });
    w.run(1, tell);
    expect(w.f.loose(1)).toBe(true);
    w.run(1, tell);
    expect(h.going(1)).toBe(false);
    expect(lies(w, 1).lies).toBe('with');
  });
});
