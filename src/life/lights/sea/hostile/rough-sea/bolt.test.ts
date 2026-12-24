// A bolt of the storm comes from past the picture's top and ends where it strikes, from every tilt and at every distance.
import { expect, test } from 'vitest';
import { boltPose, skyBoltMesh } from './bolt';

const DEG = Math.PI / 180;
/** Where a point falls in the picture (y: -1 the bottom to 1 the top), for an eye looking `pitch` degrees up. */
const seenAt = (eye: readonly number[], yaw: number, pitch: number, fov: number, p: readonly number[]): [number, number] => {
  const [dx, dy, dz] = [p[0]! - eye[0]!, p[1]! - eye[1]!, p[2]! - eye[2]!];
  const s = Math.sin(yaw * DEG), c = Math.cos(yaw * DEG), sp = Math.sin(pitch * DEG), cp = Math.cos(pitch * DEG);
  const deep = -dx * s * cp + dy * sp - dz * c * cp, up = dx * s * sp + dy * cp + dz * c * sp, right = dx * c - dz * s;
  return [right / (deep * Math.tan((fov / 2) * DEG)), up / (deep * Math.tan((fov / 2) * DEG))];
};

test('from any eye it begins past the top of the picture and ends at its strike', () => {
  const m = new Array<number>(16).fill(0), fov = 50;
  for (const pitch of [4, 0, -12, -35, -60, -80])
    for (const off of [6, 20, 90])
      for (const yaw of [0, 70, 215]) {
        const strike = [500, 2.4, 500];
        // The eye set back along its own look, so the strike is a little under the picture's middle.
        const s = Math.sin(yaw * DEG), c = Math.cos(yaw * DEG), low = (pitch - 8) * DEG;
        const eye = [500 + s * Math.cos(low) * off, 2.4 - Math.sin(low) * off, 500 + c * Math.cos(low) * off];
        expect(boltPose({ getEyeCamera: () => ({ eye, yaw, pitch, fov }) }, 500, 2.4, 500, m)).toBe(true);
        const foot = seenAt(eye, yaw, pitch, fov, [m[12]!, m[13]!, m[14]!]), top = seenAt(eye, yaw, pitch, fov, [m[12]! + m[4]!, m[13]! + m[5]!, m[14]! + m[6]!]);
        const at = seenAt(eye, yaw, pitch, fov, strike);
        expect(foot[1]).toBeCloseTo(at[1], 4);
        expect(top[1]).toBeCloseTo(1.14, 3);
        expect(top[0]).toBeCloseTo(at[0], 3);
      }
  // Behind the eye: none.
  expect(boltPose({ getEyeCamera: () => ({ eye: [500, 5, 490], yaw: 0, pitch: 0, fov }) }, 500, 2, 500, m)).toBe(false);
});

test('each look stands on its foot, a unit tall', () => {
  for (let look = 0; look < 3; look++) {
    const p = skyBoltMesh(look).position;
    let lo = 9, hi = -9;
    for (let i = 1; i < p.length; i += 3) [lo, hi] = [Math.min(lo, p[i]!), Math.max(hi, p[i]!)];
    expect(Math.abs(lo)).toBeLessThan(0.02);
    expect(hi).toBeGreaterThan(0.99);
  }
});
