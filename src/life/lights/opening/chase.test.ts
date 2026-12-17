// The opening's view (Home 15): from right behind her, over the water and the ground, she in the picture and never
// hidden by a crest, moving with no jump or jerk, and ending as the builder's own picture.
import { afterAll, describe, expect, test } from 'vitest';
import { CELL_H, columnIndex, inColumnBounds, SEA_Y, setMapSize } from '@/core/grid';
import type { CameraPose } from '@/render/api';
import { stormLift, type SeaStorm } from '@/render/sea-storm';
import { generateLanding } from '@/world/big/empire-world';
import { layBeach } from '../beach';
import { OPENING, stormAt } from './beats';
import { between, builderOrbit, CHASE, chaseOf, CLEAR, eyeOf, MOVES, type ChaseWorld } from './chase';
import { stormCourse } from './course';
import { shoreAway, voyageOf } from './voyage';

afterAll(() => setMapSize(48));

const DEG = Math.PI / 180;
const SEEDS = [1, 7, 12, 23];
/** The eye never rises or falls faster than this (columns a second: its fastest is as the great wave rises between it and her). */
const RISE = 1.6;

function film(seed: number) {
  const g = generateLanding(seed);
  const wreck = layBeach(g.terrain, g.landing, seed).wreck;
  const h = g.terrain.height;
  const land = (cx: number, cz: number): boolean => !inColumnBounds(cx, cz) || (h[columnIndex(cx, cz)] ?? 0) > 0;
  const c = stormCourse(land, wreck);
  const v = voyageOf(c, { land }, wreck);
  const tmp = {} as SeaStorm;
  const w: ChaseWorld = {
    water: (t, x, z) => stormLift(v.sea(t, stormAt(t).heavy, tmp), x, z, shoreAway({ land }, x, z)),
    ground: (x, z) => {
      const cx = Math.floor(x), cz = Math.floor(z);
      const l = inColumnBounds(cx, cz) ? (h[columnIndex(cx, cz)] ?? 0) : 0;
      return l > 0 ? l * CELL_H : SEA_Y;
    },
  };
  const home: CameraPose = { yaw: 45, pitch: 35, zoom: 1.5, target: [wreck.x + 4, 3, wreck.z - 3] };
  const side = v.dir.z * Math.sin(home.yaw * DEG) - v.dir.x * Math.cos(home.yaw * DEG) >= 0 ? 1 : -1;
  return { c, v, w, wreck, home, chase: chaseOf(c, v, w, wreck, home, side) };
}
const forward = (yaw: number, pitch: number): [number, number, number] => [-Math.sin(yaw * DEG) * Math.cos(pitch * DEG), Math.sin(pitch * DEG), -Math.cos(yaw * DEG) * Math.cos(pitch * DEG)];

describe('the opening\'s view from right behind her (Home 15)', () => {
  test.each(SEEDS)('seed %i: the chase stands astern of her, over the water, she in the picture, her rail never behind a crest', (seed) => {
    const { v, w, chase } = film(seed);
    for (let t = 0; t <= MOVES.up[0]; t += 1 / 30) {
      const e = chase.at(t), a = v.at(t);
      const [ex, ey, ez] = e.eye;
      // Over the water and the ground under it.
      expect(ey).toBeGreaterThan(SEA_Y + w.water(t, ex, ez) + CLEAR - 1e-3);
      expect(ey).toBeGreaterThan(w.ground(ex, ez) + CLEAR - 1e-3);
      // Astern of her: she is ahead of the eye, the way she goes, neither on top of it nor far off.
      const dx = a.x - ex, dz = a.z - ez, far = Math.hypot(dx, dz);
      expect(far).toBeGreaterThan(CHASE.back * 0.7);
      expect(far).toBeLessThan(CHASE.back * 2.1);
      if (t < OPENING.strike - 1) expect(dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)).toBeGreaterThan(0.8 * far);
      // In the picture: within the lens, with room round her.
      const f = forward(e.yaw, e.pitch), dy = a.y + 0.4 - ey, d = Math.hypot(far, dy);
      const off = Math.acos((dx * f[0] + dy * f[1] + dz * f[2]) / d) / DEG;
      expect(off).toBeLessThan(e.fov * 0.42);
      // Her rail in sight over the water between (all but the water close astern of her: a crest at her stern may hide her hull).
      for (let k = 0.15; k < 0.7; k += 0.11) {
        const line = ey + (a.y + 0.42 - ey) * k;
        expect(line).toBeGreaterThan(SEA_Y + w.water(t, ex + dx * k, ez + dz * k) - 0.12);
      }
    }
  });
  test.each(SEEDS)('seed %i: one move from first frame to last: no jump, no jerk, no whip round', (seed) => {
    const { chase } = film(seed);
    const dt = 1 / 60;
    let was = chase.at(0), wasTurn = 0, wasUp = 0;
    for (let t = dt; t <= OPENING.length; t += dt) {
      const e = chase.at(t);
      const fa = forward(was.yaw, was.pitch), fb = forward(e.yaw, e.pitch);
      const turned = Math.acos(Math.min(1, fa[0] * fb[0] + fa[1] * fb[1] + fa[2] * fb[2])) / DEG / dt;
      // Never faster round than a slow pan, and its turning never changes at a blow.
      expect(turned).toBeLessThan(48);
      if (t > 2 * dt) expect(Math.abs(turned - wasTurn)).toBeLessThan(4);
      // While it rides the sea its height changes as a float's does: gently.
      if (t < MOVES.up[0]) {
        const up = (e.eye[1] - was.eye[1]) / dt;
        expect(Math.abs(up), `at ${t.toFixed(2)} s`).toBeLessThan(RISE);
        if (t > 2 * dt) expect(Math.abs(up - wasUp)).toBeLessThan(0.25);
        wasUp = up;
      }
      wasTurn = turned;
      was = e;
    }
  });
  test.each(SEEDS)('seed %i: it ends as the builder\'s own picture, and looks at the wreck on the way', (seed) => {
    const { chase, home, wreck } = film(seed);
    const end = chase.at(MOVES.out[1]), town = eyeOf(builderOrbit(home));
    expect(end.fov).toBeCloseTo(town.fov, 6);
    expect(end.yaw).toBeCloseTo(town.yaw, 6);
    expect(end.pitch).toBeCloseTo(town.pitch, 6);
    for (let i = 0; i < 3; i++) expect(end.eye[i]).toBeCloseTo(town.eye[i]!, 3);
    // Half way up to the beach view the wreck is near the picture's middle.
    const e = chase.at(MOVES.up[1]), f = forward(e.yaw, e.pitch);
    const d = [wreck.x - e.eye[0], wreck.y - e.eye[1], wreck.z - e.eye[2]], l = Math.hypot(d[0]!, d[1]!, d[2]!);
    expect(Math.acos((d[0]! * f[0] + d[1]! * f[1] + d[2]! * f[2]) / l) / DEG).toBeLessThan(e.fov * 0.35);
  });
  test('between two orbits: the ends are the ends, the lens narrows evenly in its tangent, the turn is the short way', () => {
    const a = { at: [0, 0, 0] as [number, number, number], yaw: 170, pitch: -5, half: 2, fov: 40 };
    const b = { at: [10, 2, 0] as [number, number, number], yaw: -170, pitch: -35, half: 16, fov: 0.5 };
    expect(between(a, b, 0)).toBe(a);
    expect(between(a, b, 1)).toBe(b);
    const m = between(a, b, 0.5);
    expect(m.yaw).toBeCloseTo(180, 6);
    expect(m.half).toBeCloseTo(Math.sqrt(32), 6);
    expect(Math.tan((m.fov * DEG) / 2)).toBeCloseTo((Math.tan(20 * DEG) + Math.tan(0.25 * DEG)) / 2, 9);
  });
});
