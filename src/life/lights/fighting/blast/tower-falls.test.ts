// The towers' prepared scene (Look 06) opens as the shell opens it: towers standing on the shore, each in reach of her
// gun, and a ball fired at one meets it.
import { afterAll, expect, test } from 'vitest';
import { readyBoot } from '@/app/lights-ready';
import { CELL_H, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { GUN } from '@/life/lights/sea/acts/gun.rules';
import { resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { MUZZLE_Y, shotOf } from './arc';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test.each([7, 23])('tower-falls, seed %i: a row of towers in reach of the gun', (seed) => {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=tower-falls&seed=${seed}`), 1_800_000_000_000, []);
  const her = boot.state.voyage as { x: number; z: number };
  const shape = resolveShape(boot.world, boot.terrain);
  const near = [...shape.structures.values()].filter((s) => (s.kind === 'tower' || s.kind === 'lighthouse') && s.cells.length >= 3 && Math.hypot(keyX(s.cells[0]!) + 0.5 - her.x, keyZ(s.cells[0]!) + 0.5 - her.z) < GUN.reach);
  expect(near.length).toBeGreaterThanOrEqual(4);
  expect(near.some((s) => s.kind === 'lighthouse')).toBe(true);
  // A ball laid on each (a storey up) comes down on that tower.
  for (const s of near) {
    const x = keyX(s.cells[0]!) + 0.5, z = keyZ(s.cells[0]!) + 0.5, foot = Math.min(...s.cells.map(keyY));
    const hit = shotOf(boot.world, her.x, her.z, x, z, MUZZLE_Y, (foot + 1.5) * CELL_H);
    expect(hit && Math.hypot(hit.x - x, hit.z - z)).toBeLessThan(0.8);
  }
});
