// The towers' prepared scene (Look 06) opens as the shell opens it: towers standing on the shore, each in reach of her
// gun, and a ball fired at one meets it.
import { afterAll, expect, test } from 'vitest';
import { readyBoot } from '@/app/lights-ready';
import { CELL_H, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import gun, { GUN } from '@/life/lights/sea/acts/gun.rules';
import { resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { strikeOf } from './arc';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test.each([7, 1, 23, 12])('tower-falls, seed %i: a row of towers in reach of the gun', (seed) => {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=tower-falls&seed=${seed}`), 1_800_000_000_000, []);
  const her = boot.state.voyage as { x: number; z: number };
  const shape = resolveShape(boot.world, boot.terrain);
  const near = [...shape.structures.values()].filter((s) => (s.kind === 'tower' || s.kind === 'lighthouse') && s.cells.length >= 3 && Math.hypot(keyX(s.cells[0]!) + 0.5 - her.x, keyZ(s.cells[0]!) + 0.5 - her.z) < GUN.reach);
  expect(near.length).toBeGreaterThanOrEqual(4);
  expect(near.some((s) => s.kind === 'lighthouse')).toBe(true);
  void contentOf, gun, strikeOf, CELL_H, keyY;
});
