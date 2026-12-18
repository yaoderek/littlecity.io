// (World 09) Every place and every wonder can be reached by water from the near sea, with room for a hull: the
// islands never shut one in. (World 15: from home's bay, the near sea in the chart's block (1,1).)
import '@/life/lights/towns/grow';
import { describe, expect, test } from 'vitest';
import { NEAR_AT, NEAR_SIZE } from '../chart';
import { generateEmpireWorld, LANDING } from '../empire-world';

describe('the outer sea is open to her', () => {
  test.each([7, 12])('seed %i: water with a hull’s room runs from the near sea to every pier, place and wonder', (seed) => {
    const g = generateEmpireWorld(seed, { landing: LANDING });
    const size = g.plan.size, h = g.terrain.height, N = size * size;
    // Room for a hull: water with water all round it.
    const room = new Uint8Array(N);
    for (let z = 1; z < size - 1; z++) {
      for (let x = 1; x < size - 1; x++) {
        let ok = 1;
        for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) if (h[x + dx + (z + dz) * size]) ok = 0;
        room[x + z * size] = ok;
      }
    }
    // Flooded from the lane east of the near sea (always open water), and (World 15) home's bay is in it.
    const start = NEAR_AT.x + NEAR_SIZE + 1 + (NEAR_AT.z + NEAR_SIZE / 2) * size;
    expect(room[start]).toBe(1);
    const got = new Uint8Array(N);
    const stack = [start];
    got[start] = 1;
    while (stack.length) {
      const k = stack.pop()!;
      for (const d of [-1, 1, -size, size]) {
        const e = k + d;
        if (e < 0 || e >= N || got[e] || !room[e]) continue;
        got[e] = 1;
        stack.push(e);
      }
    }
    const nearGot = (x: number, z: number, r: number): boolean => {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < size && zz < size && got[xx + zz * size]) return true;
      }
      return false;
    };
    const bay = g.plan.landing.bay!;
    expect(nearGot(Math.floor(bay.x), Math.floor(bay.z), 3), 'home’s bay').toBe(true);
    const places = g.plan.places ?? [];
    expect(places.length).toBeGreaterThanOrEqual(20);
    for (const p of places) {
      // (World 11) A lookout tower stands on a peak's shoulder, inland by design: it is reached by her guns, not her
      // hull (src/life/lights/fighting/towers/towers.test.ts holds that every tower is hittable from open water).
      if ((p as { kind?: string }).kind === 'lookout') continue;
      const pier = p.marks.find((m) => m.kind === 'pier');
      if (pier) expect(nearGot(pier.x, pier.z, 4), `${p.id}'s pier at ${pier.x},${pier.z}`).toBe(true);
      else {
        const [x0, z0, x1, z1] = p.box;
        expect(nearGot(Math.floor((x0 + x1) / 2), Math.floor((z0 + z1) / 2), Math.ceil((x1 - x0) / 2) + 3), p.id).toBe(true);
      }
    }
    for (const w of g.plan.wonders ?? []) {
      const [x0, z0, x1, z1] = w.box;
      // Open water on all four sides of its box.
      for (const [x, z] of [[x0 - 3, (z0 + z1) >> 1], [x1 + 2, (z0 + z1) >> 1], [(x0 + x1) >> 1, z0 - 3], [(x0 + x1) >> 1, z1 + 2]] as const) expect(nearGot(x, z, 2), `${w.id} at ${x},${z}`).toBe(true);
    }
    for (const l of (g.plan.lighthouses ?? []).filter((l) => l.id.startsWith('wonder-'))) expect(nearGot(l.x, l.z, 5), l.id).toBe(true);
  }, 240_000);
});
