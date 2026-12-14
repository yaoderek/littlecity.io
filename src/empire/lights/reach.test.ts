// Every home is lived in the moment it stands (Home 12c, after Home 03b): a home over the water with no bridge is
// lived in at once, the boat carries nobody, and an old save with people carried has them back in the town.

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

describe('every home is lived in the moment it stands', () => {
  test('houses on an island with no bridge are lived in at once; nobody waits at the pier', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
    });
    expect(e.unreached()).toEqual([]);
    expect(e.people).toBe(e.homes);
    expect(housed(e)).toBe(e.homes); // the four over the water too
  });

  test('the boat is kept on the API and carries nobody', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
    });
    const people = e.people;
    expect(e.embark(3)).toBe(0);
    expect(e.carrying()).toBe(0);
    expect(e.land(3, key(29, 1, 14))).toBe(0);
    expect(e.people).toBe(people);
    expect(housed(e)).toBe(e.homes);
  });

  test('an old save with 3 carried keeps its people and fills its homes, and is never saved carrying again', () => {
    const { e } = settle((b) => {
      near(b);
      far(b);
    });
    const people = e.people;
    const old = e.snapshot() as Record<string, unknown>;
    const content = { ...(old.content as Record<string, unknown>) };
    content['@home'] = { ...(content['@home'] as Record<string, unknown>), reach: { landed: [key(29, 1, 14)], carried: 3, keep: true } };
    const back = createEmpire(1, { ...old, content }, 0);
    const t = onChannel((b) => {
      near(b);
      far(b);
    });
    back.see(t.world, t.shape, t.dressing, null);
    play(back, 5);
    expect(back.people).toBe(people);
    expect(back.carrying()).toBe(0);
    expect(back.unreached()).toEqual([]);
    expect(housed(back)).toBe(people);
    const saved = (back.snapshot() as { content: Record<string, { reach?: { carried: number } }> }).content['@home']!.reach!;
    expect(saved.carried).toBe(0);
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
      expect(e.unreached(), f).toEqual([]);
      expect((e.snapshot() as { people: number }).people, f).toBe(Math.min(saved.people ?? 0, e.homes));
    }
    // A broken bag never throws.
    for (const reach of [null, 7, 'x', { landed: 'x', carried: 'y' }, { landed: [1, 'a', null], carried: -4 }, { landed: [], carried: 1e9 }]) {
      const e = createEmpire(1, { ...(createEmpire(1, null, 0).snapshot() as object), played: 5, content: { '@home': { once: [], reach } } }, 0);
      expect(() => settle(near, e, 1, false)).not.toThrow();
      expect(e.carrying()).toBe(0);
    }
  });
});
