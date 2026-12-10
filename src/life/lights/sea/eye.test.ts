// Seeing through the helm's eye: a point projected and the ray back through it meet.
import { expect, test } from 'vitest';
import { eyeRay, eyeToScreen } from './eye';

test('a world point and the ray back through its pixel agree', () => {
  const eye = { eye: [100, 5, 120] as const, yaw: 30, pitch: -20, fov: 55 };
  for (const p of [[95, 0.5, 105], [110, 2, 100], [100, 0.5, 110]] as [number, number, number][]) {
    const s = eyeToScreen(eye, p, 1440, 900)!;
    expect(s).not.toBeNull();
    const r = eyeRay(eye, s[0], s[1], 1440, 900);
    const d = Math.hypot(p[0] - r.origin[0], p[1] - r.origin[1], p[2] - r.origin[2]);
    for (let i = 0; i < 3; i++) expect(r.origin[i]! + r.dir[i]! * d).toBeCloseTo(p[i]!, 3);
  }
  // Straight ahead is the middle of the picture.
  const ahead = eyeToScreen({ eye: [0, 0, 0], yaw: 0, pitch: 0, fov: 60 }, [0, 0, -10], 1440, 900)!;
  expect(ahead[0]).toBeCloseTo(720, 3);
  expect(ahead[1]).toBeCloseTo(450, 3);
});
