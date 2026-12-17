import { describe, expect, test } from 'vitest';
import type { EyePose } from '@/render/api';
import { eyeFocus } from '@/render/stream';
import { glidePose, glideSeconds, GLIDE_IN, smooth, TURN_MORE } from './glide';

// The builder's picture with a lens (as render/eyecam eyeMatchingOrbit makes it): the eye backs off along the view from
// the point it looks at as the lens narrows, so the picture there keeps its size (12 units half high).
const builder = (fov: number): EyePose => {
  const y = (30 * Math.PI) / 180, p = (-40 * Math.PI) / 180, d = 12 / Math.tan((fov * Math.PI) / 360);
  const f = [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
  return { eye: [10 - f[0]! * d, 0.5 - f[1]! * d, 10 - f[2]! * d], yaw: 30, pitch: -40, fov };
};
const job: EyePose = { eye: [12, 0.4, 14], yaw: 170, pitch: -10, fov: 70 };

/** Places on the water between the builder's view and the job's. */
const SEEN: [number, number, number][] = [[10, 0.5, 10], [11, 0.5, 20], [8, 0.5, 6], [14, 0.5, 8], [13, 1, 24]];
/** A place as an eye draws it: −1 to 1 across and up the picture, or null behind the eye. */
function onScreen(e: EyePose, p: readonly [number, number, number]): [number, number] | null {
  const y = (e.yaw * Math.PI) / 180, x = (e.pitch * Math.PI) / 180;
  const f = [-Math.sin(y) * Math.cos(x), Math.sin(x), -Math.cos(y) * Math.cos(x)], r = [Math.cos(y), 0, -Math.sin(y)];
  const u = [r[1]! * f[2]! - r[2]! * f[1]!, r[2]! * f[0]! - r[0]! * f[2]!, r[0]! * f[1]! - r[1]! * f[0]!];
  const d = [p[0] - e.eye[0], p[1] - e.eye[1], p[2] - e.eye[2]];
  const dot = (a: number[]): number => a[0]! * d[0]! + a[1]! * d[1]! + a[2]! * d[2]!;
  const z = dot(f), t = Math.tan((e.fov * Math.PI) / 360);
  return z > 0.1 ? [dot(r) / (z * t), dot(u) / (z * t)] : null;
}

describe('the glide into a job (art-1 fix 6)', () => {
  test('starts on the builder\'s own picture and ends on the job\'s eye', () => {
    expect(glidePose(builder, job, 0)).toEqual(builder(0.5));
    const end = glidePose(builder, job, 1);
    end.eye.forEach((v, i) => expect(v).toBeCloseTo(job.eye[i]!));
    expect(end.pitch).toBeCloseTo(job.pitch);
    expect(end.fov).toBeCloseTo(job.fov);
    expect(((end.yaw - job.yaw) % 360 + 360) % 360).toBeCloseTo(0);
  });

  test('moves without a jump: no step between two close moments is large', () => {
    let was = glidePose(builder, job, 0);
    for (let i = 1; i <= 400; i++) {
      // (Eased as the frame plays it.)
      const now = glidePose(builder, job, smooth(i / 400));
      // The dolly zoom moves the eye a long way at a narrow lens (where it changes nothing on screen): what is judged is
      // the picture, the places between the builder's view and the job's as they are drawn, each moving a little a step.
      for (const p of SEEN) {
        const a = onScreen(was, p), b = onScreen(now, p);
        if (a && b && Math.abs(a[0]) < 1.5 && Math.abs(a[1]) < 1.5) expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(0.04);
      }
      expect(Math.abs(now.pitch - was.pitch)).toBeLessThan(1);
      expect(Math.abs(((((now.yaw - was.yaw) % 360) + 540) % 360) - 180)).toBeLessThan(1);
      expect(Math.abs(now.fov - was.fov)).toBeLessThan(1);
      was = now;
    }
  });

  // (Sea 27) One move: the turn goes the short way and never back, the lens only opens, and the eye only comes nearer.
  test('turns the short way, never back; the lens opens and the eye comes in, all the way', () => {
    const turned = (y: number): number => ((((y - 30) % 360) + 540) % 360) - 180;
    let was = glidePose(builder, job, 0);
    for (let i = 1; i <= 200; i++) {
      const now = glidePose(builder, job, i / 200);
      // From 30 to 170: 140 the short way, by steps of one sign.
      expect(turned(now.yaw)).toBeGreaterThanOrEqual(turned(was.yaw) - 1e-9);
      expect(now.fov).toBeGreaterThanOrEqual(was.fov - 1e-9);
      const d = (p: EyePose): number => Math.hypot(p.eye[0] - job.eye[0], p.eye[1] - job.eye[1], p.eye[2] - job.eye[2]);
      expect(d(now)).toBeLessThanOrEqual(d(was) + 1e-6);
      was = now;
    }
  });

  test('settles from above: two thirds of the way it is still well above the job\'s eye', () => {
    const mid = glidePose(builder, job, 0.67);
    expect(mid.eye[1]).toBeGreaterThan(job.eye[1] + 1);
  });

  test('a turn of more than half way round goes the other way round, the short way', () => {
    const behind: EyePose = { ...job, yaw: 30 - 150 };
    const mid = glidePose(builder, behind, 0.5);
    expect(((mid.yaw % 360) + 360) % 360).toBeCloseTo(((30 - 75) % 360 + 360) % 360, 0);
  });

  test('looks at the place all the way (never off at the sky)', () => {
    for (let i = 0; i <= 20; i++) expect(glidePose(builder, job, i / 20).pitch).toBeLessThan(0);
  });

  // (Platform 24) The big world's stream stays on the middle of the builder's view, then slides to where the job's eye
  // has it, never jumping: centred on the far eye, every chunk near the view went back to its silhouette and was built
  // again at the glide's end.
  test('carries where the stream centres: the view\'s middle, sliding to the job\'s eye, without a jump', () => {
    const home = [10, 10] as const;
    expect(glidePose(builder, job, 0).stream).toBeUndefined();
    expect(glidePose(builder, job, 0, home).stream).toEqual([10, 10, 0]);
    const end = glidePose(builder, job, 1, home).stream!;
    eyeFocus(job.eye, job.yaw).forEach((v, i) => expect(end[i]).toBeCloseTo(v));
    let was = glidePose(builder, job, 0, home).stream!;
    for (let i = 1; i <= 400; i++) {
      const now = glidePose(builder, job, i / 400, home).stream!;
      expect(Math.hypot(now[0] - was[0], now[1] - was[1])).toBeLessThan(0.5);
      was = now;
    }
  });

  test('a longer turn takes a little longer, so it never whips round', () => {
    expect(glideSeconds(GLIDE_IN, 30, 40)).toBeCloseTo(GLIDE_IN * (1 + (TURN_MORE * 10) / 180));
    expect(glideSeconds(GLIDE_IN, 30, 30 + 180)).toBeGreaterThan(glideSeconds(GLIDE_IN, 30, 30 + 90));
    expect(glideSeconds(GLIDE_IN, 350, 10)).toBeCloseTo(glideSeconds(GLIDE_IN, 0, 20));
  });
});
