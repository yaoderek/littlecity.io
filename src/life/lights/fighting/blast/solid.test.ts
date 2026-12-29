// (Lighthouses 11) No ball passes a lighthouse, whoever fired it, and none breaks a block of it.
import { afterEach, expect, test } from 'vitest';
import { FALL_Y, shotOf, stopBall } from './arc';
import { standSolid } from './solid';

afterEach(() => standSolid('light', null));

test('every ball stops on the face of a drawn tower, at its drawn width', () => {
  standSolid('light', { x: 50, z: 50, foot: 0, outline: [[3, 0], [3, 4], [1, 4], [1, 12]] });
  const hers = shotOf(null, 50, 38, 50, 53)!;
  expect(hers.on).toBe('solid');
  expect(Math.hypot(hers.x - 50, hers.z - 50)).toBeLessThanOrEqual(3);
  expect(hers.face!.nz).toBeCloseTo(-1);
  const foes = stopBall(null, null, { fromX: 38, fromZ: 50, x: 62, z: 50, fired: 0, lands: 1 }, { through: true });
  expect(foes.stop?.stone?.nx).toBeCloseTo(-1);
  expect(foes.lands).toBeLessThan(1);
  // Past it, beside it: on to the water.
  expect(shotOf(null, 38, 58, 62, 58, undefined, FALL_Y)).toBeNull();
});

test('a stretch of a round wall stops a ball on either face, and lets one through where it is open', () => {
  standSolid('light', { x: 50, z: 50, foot: 0, outline: [[30, 0], [28, 20]], inner: [[20, 0], [22, 20]], arc: { bearing: 0, half: 40 } });
  expect(shotOf(null, 95, 50, 72, 50)!.face!.nx).toBeCloseTo(1);
  expect(shotOf(null, 55, 50, 78, 50)!.face!.nx).toBeCloseTo(-1);
  expect(shotOf(null, 5, 50, 28, 50, undefined, FALL_Y)).toBeNull();
});
