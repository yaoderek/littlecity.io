// The ending's one line (Look 12): wherever she lights it from, the view never jumps or whips round, and the ring only goes outward
// and is home when its music says so.
import { describe, expect, it } from 'vitest';
import { MID, placeOf } from '@/life/lights/wonders/great-lighthouse.plan';
import made from '../../../../../tools/music/ending.made.json';
import { END, ringAt } from './beats';
import { eyePath } from './path';

const home = { x: 339, z: 345 };

describe('the ending', () => {
  it('flies one smooth line from anywhere she may light it', () => {
    for (const from of [...[0, 60, 120, 165, 240, 300, 345].map((bearing) => ({ bearing, r: 63 })), { bearing: 0, r: 34 }, { bearing: 90, r: 34 }, { bearing: 200, r: 34 }, { bearing: 270, r: 50 }]) {
      const at = eyePath(placeOf(from), home), dt = 1 / 30;
      for (let t = 0; t < END.length; t += dt) {
        const a = at(t, 1.6), b = at(t + dt, 1.6), turn = Math.abs(((b.yaw - a.yaw + 540) % 360) - 180) / dt;
        const said = `from ${from.bearing}/${from.r} at ${t.toFixed(1)} s`;
        expect(Math.hypot(...a.eye.map((v, i) => b.eye[i]! - v)) / dt, said).toBeLessThan(75);
        expect(turn, said).toBeLessThan(75);
        // (Never through the tower, its lamp room some ten columns wide.)
        if (a.eye[1] < 80) expect(Math.hypot(a.eye[0] - MID.x, a.eye[2] - MID.z), said).toBeGreaterThan(14);
      }
    }
  });
  it('sends the ring outward only, home on the beat its music was made to', () => {
    for (let t = 0; t < END.length; t += 0.1) expect(ringAt(t + 0.1, 785)).toBeGreaterThanOrEqual(ringAt(t, 785));
    expect(ringAt(END.home, 785)).toBeCloseTo(785);
    expect(made.END).toMatchObject({ ring: END.ring, home: END.home, length: END.length });
  });
});
