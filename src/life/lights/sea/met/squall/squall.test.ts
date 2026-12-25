// The squall: dealt only in dark water; 18 columns across, crossing her course at 1.2 columns a second; under
// it a rough patch adding 20 columns of dark, deepening from its edge over 6, her sight closed to 8, a set of up
// to 0.4 columns a second sideways (a cog or a galleon rides it); it ends 25 columns astern, one time in two
// leaving a spar that is picked up for 2 blocks; a broken bag never throws; its prepared scene opens.
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import deck, { type Her } from '../deck/deck.rules';
import squall, {  } from './squall.rules';

const HOME = { x: 500, z: 500 };

function sea(seed: number, dark = 40, saved: Record<string, unknown> = {}) {
  const content = [deck, squall];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ...saved }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([]);
  const d = contentOf(e, deck)!;
  const q = contentOf(e, squall)!;
  const her: Her = { x: HOME.x + 80, z: HOME.z, heading: 0, kind: 'first', helm: true, home: HOME, docked: false, wind: { x: 1, z: 0 }, dark: () => dark };
  return { e, d, q, her };
}

/** Sail on at `speed` until the deck deals the squall (or `limit` seconds). */
function untilDealt(s: ReturnType<typeof sea>, limit = 600, speed = 2.5, dt = 0.25) {
  for (let t = 0; t < limit && !s.q.now; t += dt) {
    const [fx, fz] = directionOf(s.her.heading);
    s.her.x += fx * speed * dt;
    s.her.z += fz * speed * dt;
    s.d.step(dt, s.her);
  }
  return s.q.now;
}

describe('the squall', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('the spar is saved; the squall itself is not', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = sea(seed);
      untilDealt(s);
      for (let t = 0; t < 300 && s.q.now; t += 0.25) {
        s.her.x += directionOf(s.her.heading)[0] * 0.625;
        s.her.z += directionOf(s.her.heading)[1] * 0.625;
        s.d.step(0.25, s.her);
      }
      if (!s.q.spar) continue;
      const back = createEmpire(seed, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [deck, squall]);
      expect(contentOf(back, squall)!.spar).toEqual(s.q.spar);
      expect(contentOf(back, squall)!.now).toBeNull();
      return;
    }
    throw new Error('no spar in 20 seeds');
  });

  test('a broken or missing bag never throws', () => {
    expect(squall.read(undefined)).toEqual({ spar: null, spars: 0 });
    expect(squall.read({ spar: { x: 'a', z: 1 }, spars: -2 })).toEqual({ spar: null, spars: 0 });
    for (const bag of [null, 'squall', 7, [], { spar: 5, spars: NaN }]) {
      const base = createEmpire(1, null, 0, [deck, squall]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { squall: bag } }, 0, [deck, squall])).not.toThrow();
    }
  });
});
