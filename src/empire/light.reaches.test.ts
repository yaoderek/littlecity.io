// (Platform 33) `reaches` of a box answers as a look at each of its columns does, the boat's own light and a survivor town's left out.
import { expect, test } from 'vitest';
import { LightField, type Light } from './light';

test('a box is reached when one of its columns is', () => {
  let s = 7;
  const r = (n: number): number => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n;
  const size = 96;
  let hit = 0, miss = 0;
  for (let k = 0; k < 40; k++) {
    const boat: Light = { id: 'boat', x: r(size) + 0.5, z: r(size) + 0.5, great: true, reach: 4.5 };
    const lights: Light[] = [boat];
    for (let i = 0; i < 6; i++) lights.push({ id: `l${i}`, x: r(size), z: r(size), great: i < 3, reach: 2 + r(9), ...(i === 1 ? { asleep: true } : {}), ...(i === 2 ? { town: 'theirs' } : {}) });
    const f = new LightField(size, new Uint8Array(size * size));
    f.setLights(lights);
    const own = (x: number, z: number): boolean => f.ownLightsAt(x, z) - (Math.hypot(x - boat.x, z - boat.z) <= boat.reach ? 1 : 0) > 0;
    for (let i = 0; i < 60; i++) {
      const x0 = r(size - 1), z0 = r(size - 1), x1 = Math.min(size, x0 + 1 + r(20)), z1 = Math.min(size, z0 + 1 + r(20));
      let any = false;
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) any ||= own(x, z);
      expect(f.reaches(x0, z0, x1, z1, 'boat')).toBe(any);
      if (any) hit++;
      else miss++;
    }
  }
  expect(Math.min(hit, miss)).toBeGreaterThan(100);
});
