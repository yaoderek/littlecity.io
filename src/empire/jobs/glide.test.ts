import { describe, expect, test } from 'vitest';
import type { EyePose } from '@/render/api';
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

  test('turns the short way round', () => {
    const a = glidePose(() => ({ ...builder(50), yaw: 170 }), { ...job, yaw: -170 }, 0.9);
    expect(Math.abs(a.yaw)).toBeGreaterThan(169);
  });
});
