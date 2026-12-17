// (World 12) `ready=harbour-full`, opened as the shell opens it: a shipyard of every tier on the bay's shore, a ship of
// every kind built there and launched, her fire at its last level, the camera over the bay.
import '@/life/lights/towns/grow';
import { beforeAll, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { findPieceYards } from '@/empire/lights/sea/yard';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import harbourFull from './harbour-full.scene';

beforeAll(async () => {
  await loadContentRules();
});

test('harbour-full: a yard of every tier by the bay, a ship of every kind, the camera over the bay', { timeout: 240_000 }, () => {
  const r = readyScene(harbourFull.from, 7, 1_800_000_000_000, [], harbourFull);
  const h = r.boot.terrain.height;
  const water = (x: number, z: number) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && h[x + z * EMPIRE_SIZE] === 0;
  expect(findPieceYards(r.boot.world, water).map((y) => y.tier)).toEqual([5]);
  const s = r.boot.state.empire as { ships: { kind: string; state: string }[]; fire: { level: number } };
  expect(s.ships.map((x) => x.kind).sort()).toEqual(['cog', 'frigate', 'galleon', 'pathfinder', 'skiff']);
  expect(s.ships.every((x) => x.state !== 'building')).toBe(true);
  expect(s.fire.level).toBe(3);
  const bay = r.boot.plan.landing.bay!;
  expect(Math.hypot(r.look.x - bay.x, r.look.z - bay.z)).toBeLessThanOrEqual(6);
});
