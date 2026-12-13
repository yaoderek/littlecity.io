// People start from the first town (Home 03b): a home is reached by a walk from the first town's pier, or
// near a place people were set down at by boat; an unreached home stays empty. Old saves keep their people.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { resolveScenario, scenario } from '@/scenario';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../lights-api';
import { play } from './testing';
import { BOAT_EVERY } from './tuning';

/** Flat land, a channel of water eight columns wide down the middle (x 20 to 27). */
const channel = (t: TerrainBuilder) => {
  t.flat(1);
  t.water(20, 0, 27, 47);
};
const onChannel = (build: (b: TownBuilder) => void) => resolveScenario(scenario({ name: 'lights.reach', seed: 1, terrain: channel, build }));

/** Two houses by the fire on the near shore; four across the channel. */
const near = (b: TownBuilder) => {
  b.house(8, 8, { w: 2, d: 2, floors: 2 }).house(12, 8, { w: 2, d: 2, floors: 2 });
};
const far = (b: TownBuilder) => {
  for (let i = 0; i < 4; i++) b.house(30, 6 + i * 5, { w: 2, d: 2, floors: 2, color: i });
};
/** Arches across the channel (the base game's bridge). */
const bridge = (b: TownBuilder) => {
  for (let x = 20; x <= 27; x++) b.put('arch', x, 12);
};

/**
 * The empire, its fire on the near shore, sees an empty channel, then `build`, and plays `seconds`; then (`full`)
 * reopened with as many people as the homes hold, as if the boats had come for every home.
 */
function settle(build: (b: TownBuilder) => void, e: Empire = createEmpire(1, null, 0), seconds = BOAT_EVERY * 2, full = true) {
  e.setFire(10, 12);
  const empty = onChannel(() => {});
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = onChannel(build);
  e.see(t.world, t.shape, t.dressing, null);
  play(e, seconds);
  if (!full) return { e, t };
  const all = createEmpire(1, { ...(e.snapshot() as object), people: e.homes }, 0);
  all.see(t.world, t.shape, t.dressing, null);
  return { e: all, t };
}
const housed = (e: Empire) => e.homeTowns().reduce((a, t) => a + t.people, 0);

describe('people start from the first town', () => {
  test('houses over the water stay empty and report why; their people wait at the pier', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
    });
    const u = e.unreached();
    expect(u.length).toBe(4);
    expect(u.every((h) => h.why === 'no-walk')).toBe(true);
    expect(e.people).toBe(e.homes); // the boats came for every home
    expect(housed(e)).toBe(8); // the two near houses only
    expect(e.people - housed(e)).toBeGreaterThan(0); // the rest have no home
  });

  test('filled once a bridge joins the two shores', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
    });
    const homes = e.homes;
    const t = onChannel((b) => {
      near(b);
      far(b);
      bridge(b);
    });
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.unreached()).toEqual([]);
    expect(housed(e)).toBe(homes);
  });

  test('filled by embark and land without a bridge', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
    });
    const waiting = e.people - housed(e);
    expect(e.embark(100)).toBe(waiting);
    expect(e.carrying()).toBe(waiting);
    expect(e.embark(1)).toBe(0); // nobody left without a home
    expect(e.land(waiting, key(29, 1, 14))).toBe(waiting);
    expect(e.carrying()).toBe(0);
    expect(e.unreached()).toEqual([]);
    expect(housed(e)).toBe(e.homes);
    // Kept in the save.
    const back = createEmpire(1, e.snapshot(), 0);
    const t = onChannel((b) => {
      near(b);
      far(b);
    });
    back.see(t.world, t.shape, t.dressing, null);
    expect(back.unreached()).toEqual([]);
  });

  test('carried people are kept in the save; land answers 0 with none aboard or no ground', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
    });
    expect(e.land(3, key(29, 1, 14))).toBe(0);
    e.embark(3);
    expect(e.land(3, key(23, 0, 40))).toBe(0); // mid-channel: no ground within three columns
    const back = createEmpire(1, e.snapshot(), 0);
    expect(back.carrying()).toBe(3);
  });

  test('an old save with homes over the water keeps every person it had', () => {
    // Made before this rule: the far houses already lived in, no `reach` in Home's bag.
    const { e } = settle((b) => {
      near(b);
      far(b);
      bridge(b);
    });
    const people = e.people;
    expect(housed(e)).toBe(e.homes);
    const old = e.snapshot() as Record<string, unknown>;
    const content = { ...(old.content as Record<string, unknown>) };
    const bag = { ...(content['@home'] as Record<string, unknown>) };
    delete bag.reach;
    content['@home'] = bag;
    const back = createEmpire(1, { ...old, content }, 0);
    // The bridge has since gone: the homes over the water count as reached from the day the save was made.
    const t = onChannel((b) => {
      near(b);
      far(b);
    });
    back.see(t.world, t.shape, t.dressing, null);
    expect(back.unreached()).toEqual([]);
    expect(back.people).toBe(people);
    expect(housed(back)).toBe(people);
  });

  test('a new home built across the water after the keeping still waits for a walk', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
      bridge(b);
    });
    const old = e.snapshot() as Record<string, unknown>;
    const content = { ...(old.content as Record<string, unknown>), '@home': { once: ['gold'] } };
    const back = createEmpire(1, { ...old, content }, 0);
    const t = onChannel((b) => {
      near(b);
      far(b);
    });
    back.see(t.world, t.shape, t.dressing, null);
    const t2 = onChannel((b) => {
      near(b);
      far(b);
      b.house(42, 40, { w: 2, d: 2, floors: 2 });
    });
    back.see(t2.world, t2.shape, t2.dressing, null);
    expect(back.unreached().length).toBe(1);
  });

  test('every saved fixture loads without a throw and keeps its people', () => {
    const root = join(__dirname);
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, f.name);
        if (f.isDirectory()) walk(p);
        else if (dir.endsWith('fixtures') && f.name.endsWith('.json')) files.push(p);
      }
    };
    walk(root);
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const saved = JSON.parse(readFileSync(f, 'utf8')) as { people?: number };
      const e = createEmpire(1, saved, 1000);
      const t = onChannel((b) => {
        near(b);
        far(b);
      });
      e.see(t.world, t.shape, t.dressing, null);
      expect(e.carrying(), f).toBe(0);
      expect(e.unreached().length, f).toBeGreaterThanOrEqual(0);
      expect((e.snapshot() as { people: number }).people, f).toBe(Math.min(saved.people ?? 0, e.homes));
    }
    // A broken bag never throws.
    for (const reach of [null, 7, 'x', { landed: 'x', carried: 'y' }, { landed: [1, 'a', null], carried: -4 }, { landed: [], carried: 1e9 }]) {
      const e = createEmpire(1, { ...(createEmpire(1, null, 0).snapshot() as object), played: 5, content: { '@home': { once: [], reach } } }, 0);
      expect(() => settle(near, e, 1, false)).not.toThrow();
      expect(e.carrying()).toBeGreaterThanOrEqual(0);
    }
  });
});
