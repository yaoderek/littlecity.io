// (Platform 44) What comes behind a new Empire's first island: every drawing is in one of the two lists and none in both, and one that
// comes late is made, told of the town and run in its place among the others.
import { expect, test } from 'vitest';
import { defineSystem, type System } from './api';
import first from './content-all';
import behind from './content-later';
import { createLife } from './runtime';
import { createSignals } from './signals';
import { recordingStage, step } from './testing/stage';
import { emptyWorld } from '@/world/world';
import { flatTerrain, TownBuilder } from '@/scenario';
import { resolveTown } from '@/resolve/index';

test('every drawing comes, once: at the start or behind it', () => {
  const all = Object.keys(import.meta.glob('/src/life/**/*.show.ts')), now = Object.keys(first), later = Object.keys(behind);
  expect(later.length).toBeGreaterThan(20);
  expect(later.filter((f) => now.includes(f))).toEqual([]);
  expect([...now.filter((f) => f.endsWith('.show.ts')), ...later].sort()).toEqual(all.sort());
});

test('systems that come late are made one a frame, told of the town, and run in their order; one already there is not made twice', () => {
  const log: string[] = [];
  const one = (id: string, order: number): System => defineSystem({ id, order, create: () => (log.push(`make ${id}`), {}), sync: () => void log.push(`sync ${id}`), update: () => void log.push(id) });
  const b = new TownBuilder(emptyWorld(9), flatTerrain(9)), town = resolveTown(b.world, flatTerrain(9), { rules: [] });
  const rec = recordingStage(town), signals = createSignals(9), life = createLife(rec.stage, signals, { behaviours: [], systems: [one('b', 2), one('d', 4)] });
  life.sync(town);
  log.length = 0;
  life.add([one('c', 3), one('a', 1), one('b', 2)]);
  step(life, signals, 0);
  for (let i = 0; i < 40; i++) {
    signals.advance(1 / 60);
    life.update(1 / 60);
  }
  expect(log.filter((l) => l.startsWith('make'))).toEqual(['make c', 'make a']);
  expect(log.filter((l) => l.startsWith('sync'))).toEqual(['sync c', 'sync a']);
  expect(log.slice(-4)).toEqual(['a', 'b', 'c', 'd']);
  expect(log.indexOf('sync c')).toBe(log.indexOf('make c') + 1);
  life.dispose();
});
