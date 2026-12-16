import { describe, expect, test } from 'vitest';
import type { EyePose } from '@/render/api';
import { eyeFocus } from '@/render/stream';
import { glidePose } from './glide';

// The builder's picture with a lens: the eye backs off along the view as the lens narrows.
const builder = (fov: number): EyePose => ({ eye: [10, 5 + 200 / fov, 10 + 200 / fov], yaw: 30, pitch: -40, fov });
const job: EyePose = { eye: [12, 0.4, 14], yaw: 170, pitch: -10, fov: 70 };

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
      const now = glidePose(builder, job, i / 400);
      // The dolly zoom moves the eye a long way at a narrow lens (where it changes nothing on screen); past it, small steps.
      if (now.fov > 20 && was.fov > 20) expect(Math.hypot(now.eye[0] - was.eye[0], now.eye[1] - was.eye[1], now.eye[2] - was.eye[2])).toBeLessThan(0.5);
      expect(Math.abs(now.pitch - was.pitch)).toBeLessThan(1);
      was = now;
    }
  });

  test('comes down late: halfway across it is still well above the job\'s eye', () => {
    const mid = glidePose(builder, job, 0.7);
    expect(mid.eye[1]).toBeGreaterThan(job.eye[1] + 1);
  });

  test('looks at the place all the way (never off at the sky)', () => {
    for (let i = 0; i <= 20; i++) expect(glidePose(builder, job, i / 20).pitch).toBeLessThan(0);
  });

  // (Platform 24) The big world's stream stays on the middle of the builder's view through the dolly zoom (whose eye
  // stands far back), then slides to where the job's eye has it, never jumping: centred on the far eye, every chunk
  // near the view went back to its silhouette and was built again at the glide's end.
  test('carries where the stream centres: the view\'s middle, sliding to the job\'s eye, without a jump', () => {
    const home = [10, 10] as const;
    expect(glidePose(builder, job, 0).stream).toBeUndefined();
    expect(glidePose(builder, job, 0, home).stream).toEqual([10, 10, 0]);
    expect(glidePose(builder, job, 0.3, home).stream).toEqual([10, 10, 0]);
    const end = glidePose(builder, job, 1, home).stream!;
    eyeFocus(job.eye, job.yaw).forEach((v, i) => expect(end[i]).toBeCloseTo(v));
    let was = glidePose(builder, job, 0, home).stream!;
    for (let i = 1; i <= 400; i++) {
      const now = glidePose(builder, job, i / 400, home).stream!;
      expect(Math.hypot(now[0] - was[0], now[1] - was[1])).toBeLessThan(0.5);
      was = now;
    }
  });
});
