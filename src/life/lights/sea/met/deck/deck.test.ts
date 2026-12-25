// The deck of things met at sea: the same seed and voyage count deal the same things; at most one at a time,
// never the same twice running, 25 seconds of sailing between one ending and the next, nothing near a pier or
// a lighthouse, each first appearing 20 columns or more ahead of her bow; cut short with the helm and gone on
// load; a broken or missing bag never throws.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import deck, { DECK, joinDeck, type Her } from './deck.rules';
import { FULL } from '../../../../../../tests/helpers/tier';

interface Dealt {
  name: string;
  at: { x: number; z: number };
  her: { x: number; z: number; heading: number };
  t: number;
  ended: number | null;
  cut: boolean;
}

/** Two entries that last `lasts` seconds, writing down what they were dealt. */
function entries(log: Dealt[], clock: { t: number }, lasts = 12) {
  const make = (name: string) =>
    defineRules({
      name,
      read: () => ({}),
      install({ ctx }) {
        let mine: Dealt | null = null;
        let left = 0;
        joinDeck(ctx, {
          name,
          begin(at, her) {
            mine = { name, at: { ...at }, her: { x: her.x, z: her.z, heading: her.heading }, t: clock.t, ended: null, cut: false };
            log.push(mine);
            left = lasts;
          },
          step(dt) {
            left -= dt;
            if (left > 0) return true;
            mine!.ended = clock.t;
            return false;
          },
          cut() {
            mine!.cut = true;
            mine!.ended = clock.t;
          },
        });
        return {};
      },
    });
  return [make('aa'), make('bb')];
}

const HOME = { x: 500, z: 500 };
const LIGHTHOUSE = { n: 1, id: 'beacon', x: 560, z: 500, kind: 'headland' as const, off: { x: 556, z: 500 } };

function sea(seed: number, saved: Record<string, unknown> = {}, lasts = 12) {
  const log: Dealt[] = [];
  const clock = { t: 0 };
  const content = [deck, ...entries(log, clock, lasts)];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ...saved }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([LIGHTHOUSE]);
  const d = contentOf(e, deck)!;
  const her: Her = { x: HOME.x, z: HOME.z, heading: 0, kind: 'first', helm: false, home: HOME, docked: true, wind: { x: 1, z: 0 }, dark: () => 40 };
  /** One voyage: out from home at 2.5 columns a second for `seconds`, turning now and then; then home. */
  const voyage = (v: number, seconds: number, dt = 0.25) => {
    her.x = HOME.x;
    her.z = HOME.z;
    her.heading = rand(seed, 'test', v) * 360;
    her.helm = true;
    her.docked = false;
    for (let s = 0; s < seconds; s += dt) {
      clock.t += dt;
      if (rand(seed, 'test', v, Math.floor(s / 7)) < 0.3) her.heading = (her.heading + 20 * dt) % 360;
      const [fx, fz] = directionOf(her.heading);
      her.x += fx * 2.5 * dt;
      her.z += fz * 2.5 * dt;
      d.step(dt, her);
      expect(log.filter((l) => l.ended === null).length).toBeLessThanOrEqual(1);
    }
    her.helm = false;
    clock.t += dt;
    d.step(dt, her);
    clock.t += 1000; // (time ashore: not sailing)
  };
  return { e, d, log, voyage, her, clock };
}

describe('the deck', () => {
  test('the same seed and voyage count deal the same things', () => {
    const a = sea(11), b = sea(11);
    for (let v = 0; v < 12; v++) {
      a.voyage(v, 100);
      b.voyage(v, 100);
    }
    expect(a.log.length).toBeGreaterThan(5);
    expect(b.log).toEqual(a.log);
    // Another save meets other things.
    const c = sea(12);
    for (let v = 0; v < 12; v++) c.voyage(v, 100);
    expect(c.log).not.toEqual(a.log);
    // The voyages are counted, and saved.
    expect(a.d.voyages).toBe(12);
    expect((a.e.snapshot() as { content: Record<string, { voyages: number }> }).content.deck!.voyages).toBe(12);
  });

  test('over 200 dealt voyages: one at a time, never twice running, 25 s apart, 20+ ahead, never near a pier or a lighthouse', () => {
    const { log, voyage } = sea(5);
    // (Sailing seconds: time at the helm only. The fake clock jumps 1000 between voyages.)
    let v = 0;
    while (log.length < 200 && v < 2000) voyage(v++, 90);
    expect(log.length).toBeGreaterThanOrEqual(200);
    for (let i = 0; i < log.length; i++) {
      const l = log[i]!;
      const d = Math.hypot(l.at.x - l.her.x, l.at.z - l.her.z);
      expect(d).toBeGreaterThanOrEqual(DECK.near);
      expect(d).toBeLessThanOrEqual(DECK.far + 1);
      const [fx, fz] = directionOf(l.her.heading);
      expect(((l.at.x - l.her.x) * fx + (l.at.z - l.her.z) * fz) / d).toBeGreaterThan(Math.cos(((DECK.cone + 3) * Math.PI) / 180));
      expect(Math.hypot(l.at.x - HOME.x, l.at.z - HOME.z)).toBeGreaterThanOrEqual(DECK.keep);
      expect(Math.hypot(l.at.x - LIGHTHOUSE.x - 0.5, l.at.z - LIGHTHOUSE.z - 0.5)).toBeGreaterThanOrEqual(DECK.keep);
      expect(Math.hypot(l.at.x - LIGHTHOUSE.off.x - 0.5, l.at.z - LIGHTHOUSE.off.z - 0.5)).toBeGreaterThanOrEqual(DECK.keep);
      if (i === 0) continue;
      const p = log[i - 1]!;
      expect(l.name).not.toBe(p.name);
      expect(p.ended).not.toBeNull();
      // Within one voyage (no jump of the clock), 25 seconds of sailing since the last ended.
      if (l.t - p.ended! < 500) expect(l.t - p.ended!).toBeGreaterThanOrEqual(DECK.gap - 1e-6);
    }
    // And something does come on a voyage of a minute and a half, most times.
    expect(log.length / v).toBeGreaterThan(0.8);
  });

  test('25 seconds of sailing after the helm is taken before the first; nothing in a dinghy; nothing ashore', () => {
    const { d, log, her } = sea(3);
    her.helm = true;
    her.docked = false;
    for (let s = 0; s < DECK.gap - 0.5; s += 0.5) d.step(0.5, her);
    expect(log).toEqual([]);
    her.kind = 'dinghy';
    for (let s = 0; s < 120; s += 0.5) d.step(0.5, her);
    expect(log).toEqual([]);
    her.kind = 'first';
    her.helm = false;
    for (let s = 0; s < 120; s += 0.5) d.step(0.5, her);
    expect(log).toEqual([]);
  });

  test('leaving the helm cuts it short; one under way when the game closes is gone on load', () => {
    const { e, d, log, her } = sea(4, {}, 1000);
    her.helm = true;
    her.docked = false;
    for (let s = 0; s < 300 && !d.now; s += 0.5) d.step(0.5, her);
    expect(d.now).not.toBeNull();
    const back = createEmpire(4, JSON.parse(JSON.stringify(e.snapshot())), 0, [deck, ...entries([], { t: 0 })]);
    expect(contentOf(back, deck)!.now).toBeNull();
    her.helm = false;
    d.step(0.5, her);
    expect(d.now).toBeNull();
    expect(log[0]!.cut).toBe(true);
  });

  test.runIf(FULL)('a prepared one is dealt at once, where the scene says, the next time she is at the helm; through a save', () => {
    const { e, her } = sea(6);
    expect(contentOf(e, deck)!.prepare('bb', { x: 530.5, z: 480.5 })).toBe(true);
    expect(contentOf(e, deck)!.prepare('nothing')).toBe(false);
    const log: Dealt[] = [];
    const back = createEmpire(6, JSON.parse(JSON.stringify(e.snapshot())), 0, [deck, ...entries(log, { t: 0 })]);
    const d = contentOf(back, deck)!;
    d.step(0.1, her);
    expect(log).toEqual([]);
    her.helm = true;
    d.step(0.1, her);
    expect(log.map((l) => [l.name, l.at])).toEqual([['bb', { x: 530.5, z: 480.5 }]]);
    expect((back.snapshot() as { content: { deck: Record<string, unknown> } }).content.deck.prepared).toBeUndefined();
  });

  test('a broken or missing bag never throws', () => {
    expect(deck.read(undefined)).toEqual({ voyages: 0, dealt: 0, last: null });
    expect(deck.read({ voyages: 'x', dealt: -3, last: 4, prepared: 5 })).toEqual({ voyages: 0, dealt: 0, last: null });
    expect(deck.read({ prepared: { name: 'squall', at: { x: 'a' } } })).toMatchObject({ prepared: { name: 'squall', at: null } });
    for (const bag of [null, 'deck', 7, [], { voyages: Infinity, prepared: { name: 3 } }]) {
      const base = createEmpire(1, null, 0, [deck]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { deck: bag } }, 0, [deck])).not.toThrow();
    }
  });
});

describe("(Home 32) her first sail, armed from the start", () => {
  /** Seconds of the voyage at which a fight was first dealt (null: none in `seconds`). */
  const firstFight = (bag: Record<string, unknown>, kind: Her['kind'], seconds: number): number | null => {
    let at: number | null = null, t = 0;
    const foe = defineRules({
      name: 'foe',
      read: () => ({}),
      install({ ctx }) {
        joinDeck(ctx, { name: 'foe', fight: true, begin: () => void (at ??= t), step: () => false, cut: () => {} });
        return {};
      },
    });
    const base = createEmpire(5, null, 0, [deck, foe]).snapshot() as Record<string, unknown>;
    const e = createEmpire(5, { ...base, chapter: 3, boatRepaired: true, content: { deck: bag } }, 0, [deck, foe]);
    e.setWater(() => true);
    e.setLighthouses([]);
    const d = contentOf(e, deck)!;
    const her: Her = { x: HOME.x, z: HOME.z + 200, heading: 0, kind, helm: true, home: HOME, docked: false, wind: { x: 1, z: 0 }, dark: () => 40 };
    for (; t < seconds && at === null; t += 0.25) d.step(0.25, her);
    return at;
  };
  test('nothing hunts her for the first four minutes in the first boat; after them, on a later sail and in a ship of her yard, as before', () => {
    expect(firstFight({}, 'first', DECK.green - 1)).toBeNull();
    expect(firstFight({}, 'first', DECK.green + 60)).toBeGreaterThanOrEqual(DECK.green);
    expect(firstFight({ voyages: 3 }, 'first', DECK.green - 1)).not.toBeNull();
    expect(firstFight({}, 'cog', DECK.green - 1)).not.toBeNull();
  });
});
