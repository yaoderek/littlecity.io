// (Home 32) The two aboard sit on her benches: hips on the wood, bolt upright to her deck, however she heaves, pitches
// and rolls, and over land too (nothing lifts them off her there).
import { describe, expect, test } from 'vitest';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { compose, rotationX, rotationY, rotationZ, translation, type Mat4Like } from '@/core/mat4';
import { boatMesh, RIG } from '../sea/meshes';
import { Walker } from '../walker';

describe('the two aboard her', () => {
  test('sit on her benches, in her frame, whatever way she lies', () => {
    boatMesh();
    const drawn: number[][] = [];
    const stage = {
      spawnMesh: () => {
        const i = drawn.push([]) - 1;
        return { setMatrix: (m: Mat4Like) => void (drawn[i] = Array.from(m)), release: () => {} } as unknown as InstanceHandle;
      },
    } as unknown as LifeStage;
    const her = compose(translation(40, 1.3, -12), compose(rotationY(1.1), compose(rotationX(0.2), rotationZ(-0.25))));
    // Abaft the tiller's end on one side, and on the middle thwart on the other: two benches, clear of each other.
    expect(RIG.sits[0]!.x).toBeGreaterThan(0.1);
    expect(RIG.sits[1]!.x).toBeLessThan(-0.1);
    expect(RIG.sits[1]!.z - RIG.sits[0]!.z).toBeGreaterThan(0.6);
    for (const at of RIG.sits) {
      drawn.length = 0;
      const w = new Walker(stage, 7, 0);
      w.sitAboard(her, at.x, at.y, at.z);
      w.update(0);
      // The body's foot (its hip line) in her frame: over the bench, a thigh's thickness above it, no more.
      const body = drawn[0]!, d = [body[12]! - her[12]!, body[13]! - her[13]!, body[14]! - her[14]!];
      const local = [0, 1, 2].map((c) => d[0]! * her[c * 4]! + d[1]! * her[c * 4 + 1]! + d[2]! * her[c * 4 + 2]!);
      // (The body's own origin is at the feet's height standing: a leg's length under the bench once he sits.)
      expect(local[0]!).toBeCloseTo(at.x, 5);
      expect(local[1]!).toBeLessThan(at.y);
      expect(local[1]!).toBeGreaterThan(at.y - 0.25);
      expect(Math.abs(local[2]! - at.z)).toBeLessThan(0.05);
      // Stood up from it, he is where he is told, upright.
      w.at({ x: 1, y: 2, z: 3 }, 0);
      w.still = 'stand';
      w.update(0);
      expect(drawn[0]![4]).toBeCloseTo(0, 5);
    }
  });
});
