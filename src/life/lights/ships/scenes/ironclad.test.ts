// (Sea 40) The ironclad's scenes, and her price: offered only once the Iron City is hers, paid in gold and Blocks.
import { beforeAll, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { SHIPS } from '@/empire/lights/sea/tuning';
import type { FoundScene } from '@/app/ready/scene';
import her from './her-ironclad.scene';
import building from './ironclad-building.scene';
import works from './iron-works.scene';
import fleet from '../../fighting/iron-city/ironclad-fleet.scene';

const NOW = Date.now();

beforeAll(async () => {
  await loadContentRules();
});

const made = (s: FoundScene) => {
  const r = readyScene(s.from, 12, NOW, [], s);
  return (r.boot.state as { empire: { ships: { kind: string; state: string }[]; relit: { id: string }[]; gold: number } }).empire;
};

test('her-ironclad: she lies at home with a galleon and a frigate', () => {
  const e = made(her);
  expect(e.ships.map((s) => [s.kind, s.state])).toEqual([['ironclad', 'idle'], ['galleon', 'idle'], ['frigate', 'idle']]);
  expect(e.relit.some((r) => r.id === 'wonder-iron-city')).toBe(true);
}, 60_000);

test('ironclad-building: she is on the slip', () => {
  expect(made(building).ships.find((s) => s.kind === 'ironclad')?.state).toBe('building');
}, 60_000);

test('iron-works: no ironclad yet, the city hers, gold enough for one', () => {
  const e = made(works);
  expect(e.ships.some((s) => s.kind === 'ironclad')).toBe(false);
  expect(e.gold).toBeGreaterThanOrEqual(SHIPS.ironclad.price);
}, 60_000);

test('ironclad-fleet: she leads three', () => {
  expect(made(fleet).ships.map((s) => s.kind)).toEqual(['ironclad', 'galleon', 'frigate', 'galleon']);
}, 60_000);
