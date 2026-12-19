// The squall: dealt only in dark water; 18 columns across, crossing her course at 1.2 columns a second; under
// it a rough patch adding 20 columns of dark, deepening from its edge over 6, her sight closed to 8, a set of up
// to 0.4 columns a second sideways (a cog or a galleon rides it); it ends 25 columns astern, one time in two
// leaving a spar that is picked up for 2 blocks; a broken bag never throws; its prepared scene opens.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { seaAt } from '@/empire/lights/sea/water';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import deck, { type Her } from '../deck/deck.rules';
import scene from './squall.scene';
import squall, { SQUALL, squallPatches } from './squall.rules';
import { FULL } from '../../../../../../tests/helpers/tier';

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

  test('only in dark water: never dealt where it is lit or shallow-dark, dealt where it is dark', () => {
    const lit = sea(3, 4);
    expect(untilDealt(lit, 900)).toBeNull();
    const dark = sea(3, 40);
    expect(untilDealt(dark, 900)).not.toBeNull();
  });

  test('18 columns across, crossing her course square to her heading at 1.2 columns a second', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = sea(seed);
      const now = untilDealt(s)!;
      expect(now).not.toBeNull();
      expect(now.r * 2).toBe(SQUALL.wide);
      expect(Math.hypot(now.vx, now.vz)).toBeCloseTo(SQUALL.pace, 6);
      const [fx, fz] = directionOf(s.her.heading);
      expect(Math.abs(now.vx * fx + now.vz * fz)).toBeLessThan(1e-9);
      // Toward her course line (or across it, dead ahead).
      const side = (now.x - s.her.x) * -fz + (now.z - s.her.z) * fx;
      if (Math.abs(side) > 0.5) expect(Math.sign(side * (now.vx * -fz + now.vz * fx))).toBe(-1);
    }
  });

  test('under it: 20 columns of dark added at its middle, deepening from its edge over 6; heavy for her, ridden by a cog or a galleon', () => {
    const p = squallPatches(100.5, 100.5);
    const felt = (d: number) => seaAt('first', 0, p, 100.5 + d, 100.5).dark;
    expect(felt(0)).toBeCloseTo(SQUALL.adds, 6);
    expect(felt(SQUALL.wide / 2 - SQUALL.deepens)).toBeCloseTo(SQUALL.adds, 6);
    expect(felt(SQUALL.wide / 2 + 0.01)).toBe(0);
    // Deepening: never less further in, and steps no bigger than a twelfth.
    let last = 0;
    for (let d = SQUALL.wide / 2; d >= 0; d -= 0.25) {
      const f = felt(d);
      expect(f).toBeGreaterThanOrEqual(last - 1e-9);
      expect(f - last).toBeLessThanOrEqual(SQUALL.adds / SQUALL.rings + 1e-9);
      last = f;
    }
    expect(seaAt('first', 10, p, 100.5, 100.5).heavy).toBe(1);
    for (const kind of ['cog', 'galleon'] as const) {
      const r = seaAt(kind, 10, p, 100.5, 100.5);
      expect(r.dark).toBe(10);
      expect(r.heavy).toBe(0);
    }
  });

  test('her sight closed to 8 under it, and a set sideways of up to 0.4 columns a second (half for a cog), as numbers', () => {
    const s = sea(4);
    const now = untilDealt(s)!;
    // She lies under its middle now: what the deck hands the sea.
    s.her.x = now.x;
    s.her.z = now.z;
    let most = 0;
    for (let i = 0; i < 40; i++) {
      s.d.step(0.1, s.her);
      if (!s.q.now) break;
      s.her.x = s.q.now.x;
      s.her.z = s.q.now.z;
      const f = s.d.effect;
      expect(f.sight).toBe(SQUALL.sight);
      expect(f.patches.length).toBe(SQUALL.rings);
      const set = Math.hypot(f.set.x, f.set.z);
      expect(set).toBeLessThanOrEqual(SQUALL.set + 1e-9);
      expect(set).toBeGreaterThanOrEqual(SQUALL.set * 0.7 - 1e-9);
      // The way the squall goes.
      expect(f.set.x * s.q.now.vx + f.set.z * s.q.now.vz).toBeGreaterThan(0);
      most = Math.max(most, set);
    }
    expect(most).toBeGreaterThan(0.3);
    s.her.kind = 'cog';
    s.d.step(0.1, s.her);
    expect(Math.hypot(s.d.effect.set.x, s.d.effect.set.z)).toBeLessThanOrEqual(SQUALL.set / 2 + 1e-9);
    // Outside it: her sight is her own, no set.
    s.her.kind = 'first';
    s.her.x = s.q.now!.x + 30;
    s.d.step(0.1, s.her);
    expect(s.d.effect.sight).toBeNull();
    expect(Math.hypot(s.d.effect.set.x, s.d.effect.set.z)).toBe(0);
  });

  test('it ends 25 columns astern; one time in two it leaves a spar, picked up for 2 blocks', () => {
    let spars = 0, runs = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = sea(seed);
      const now = untilDealt(s)!;
      expect(now).not.toBeNull();
      runs++;
      // Sail on straight until it is over.
      let ended: { d: number; ahead: number } | null = null;
      for (let t = 0; t < 300; t += 0.25) {
        const before = s.q.now ? { ...s.q.now } : null;
        const [fx, fz] = directionOf(s.her.heading);
        s.her.x += fx * 2.5 * 0.25;
        s.her.z += fz * 2.5 * 0.25;
        s.d.step(0.25, s.her);
        if (before && !s.q.now) {
          ended = { d: Math.hypot(before.x - s.her.x, before.z - s.her.z), ahead: (before.x - s.her.x) * fx + (before.z - s.her.z) * fz };
          break;
        }
      }
      expect(ended).not.toBeNull();
      expect(ended!.ahead).toBeLessThan(0);
      expect(ended!.d).toBeGreaterThanOrEqual(SQUALL.astern - 1);
      expect(ended!.d).toBeLessThan(SQUALL.astern + 2);
      const sp = s.q.spar;
      if (!sp) continue;
      spars++;
      // Picked up by sailing within reach of it.
      const blocks = (s.e.snapshot() as { blocksIn: number }).blocksIn;
      s.her.x = sp.x + SQUALL.reach + 1;
      s.her.z = sp.z;
      s.d.step(0.25, s.her);
      expect(s.q.spar).not.toBeNull();
      s.her.x = sp.x + SQUALL.reach - 0.5;
      s.d.step(0.25, s.her);
      expect(s.q.spar).toBeNull();
      expect(s.q.spars).toBe(1);
      expect((s.e.snapshot() as { blocksIn: number }).blocksIn - blocks).toBe(SQUALL.blocks);
    }
    expect(spars / runs).toBeGreaterThan(0.3);
    expect(spars / runs).toBeLessThan(0.7);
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

  test.runIf(FULL)('its scene opens as the shell opens it: the fitted boat in dark water, the squall 22 columns off her bow, dealt at once at the helm', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
    expect(lying).toBeTruthy();
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: { deck: { prepared: { name: string; at: { x: number; z: number } } } } };
    const p = saved.content.deck.prepared;
    expect(p.name).toBe('squall');
    const d = Math.hypot(p.at.x - lying.x, p.at.z - lying.z);
    expect(d).toBeGreaterThan(20);
    expect(d).toBeLessThan(24);
    const [fx, fz] = directionOf(lying.heading);
    expect((p.at.x - lying.x) * fx + (p.at.z - lying.z) * fz).toBeGreaterThan(18);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
