// (Platform 16) A ship's station on a foe on land asks only for the nearest open point round it, so her way over water
// (`layWay`) is laid only as far as the nearest goal's ring. That must pick the very point the whole field picks:
// the same fewest steps, the same first point of those, on seas with islands, a goal at her start, and none reachable.
import { describe, expect, test } from 'vitest';
import { layWay, type Field } from './fleet.rules';

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const stepsAt = (f: Field, x: number, z: number): number => {
  const cx = Math.floor(x) - f.x0, cz = Math.floor(z) - f.z0;
  return cx < 0 || cz < 0 || cx >= f.w || cz >= f.h ? -1 : f.d[cx + cz * f.w]!;
};
/** The station's pick: the first goal of the fewest steps (as `stationOn`). */
function pick(f: Field, goals: readonly { x: number; z: number }[]): { at: number; d: number } {
  let at = -1, bd = Infinity;
  goals.forEach((g, i) => {
    const d = stepsAt(f, g.x, g.z);
    if (d >= 0 && d < bd) [at, bd] = [i, d];
  });
  return { at, d: bd };
}

describe('the way laid only to the nearest goal (Platform 16)', () => {
  test('picks the same point, at the same steps, as the whole field, on 60 seas with islands', () => {
    let reached = 0, laid = 0, all = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const r = rng(seed);
      const N = 120;
      const land = new Uint8Array(N * N);
      for (let k = 0; k < 14; k++) {
        const ix = r() * N, iz = r() * N, rad = 3 + r() * 14;
        for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (Math.hypot(x - ix, z - iz) < rad) land[x + z * N] = 1;
      }
      const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < N && z < N && !land[x + z * N];
      const fx = 20 + r() * 80, fz = 20 + r() * 80, stand = 6 + r() * 6;
      const goals: { x: number; z: number }[] = [];
      for (const rr of [stand, stand - 1.5, stand - 3])
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * 2 * Math.PI, x = fx + Math.cos(a) * rr, z = fz + Math.sin(a) * rr;
          if (water(x, z)) goals.push({ x, z });
        }
      // Her start: a goal itself now and then, else somewhere afloat.
      let cx = Math.floor(r() * N), cz = Math.floor(r() * N);
      if (seed % 7 === 0 && goals.length) [cx, cz] = [Math.floor(goals[0]!.x), Math.floor(goals[0]!.z)];
      const rad = Math.ceil((Math.hypot(fx - cx, fz - cz) + stand + 2 + 24) / 16) * 16;
      const whole = layWay(cx, cz, rad, water), part = layWay(cx, cz, rad, water, goals);
      expect(pick(part, goals), `seed ${seed}`).toEqual(pick(whole, goals));
      if (pick(whole, goals).at < 0) expect(Array.from(part.d)).toEqual(Array.from(whole.d));
      else reached++;
      laid += part.d.filter((v) => v >= 0).length;
      all += whole.d.filter((v) => v >= 0).length;
    }
    expect(reached).toBeGreaterThanOrEqual(30); // most seas have a way to the foe
    expect(laid).toBeLessThan(all * 0.7); // and less of the sea is laid
  });
});
