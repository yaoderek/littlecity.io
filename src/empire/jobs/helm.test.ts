// The helm (Stage 2): the keys steer, a finger looks (with a mouse its movement does: Fighting 10d), a click acts.
import { describe, expect, test } from 'vitest';
import type { EyePose } from '@/render/api';
import type { Voyage } from '@/empire/voyage/voyage';
import { HELM_VIEW, helmJob, TILT, type HelmClick } from './helm';
import type { JobContext, JobInput } from './types';

const none: JobInput = { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 };

function rig(speed = 0, touch = true) {
  const voyage: Record<string, unknown> = {
    repaired: true,
    relighting: null,
    launching: false,
    helm: false,
    boat: { x: 100, z: 100, heading: 0, speed, throttle: 0 },
    held: 0,
    rough: 0,
    reached: null,
    course: null,
    steer: 0,
    throttle: 0,
    takeHelm(on: boolean) {
      voyage.helm = on;
    },
    on: () => () => {},
    isLit: () => false,
  };
  const eyes: EyePose[] = [];
  const clicks: HelmClick[] = [];
  let acts = 0;
  const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: (p) => eyes.push(p), hint: () => {}, show: () => {}, leave: () => {} };
  const job = helmJob();
  job.start(ctx, { voyage: voyage as unknown as Voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, touch, mouseLook: true, click: (_x, _y, _e, at) => clicks.push(at), act: () => acts++ });
  return { job, voyage: voyage as unknown as Voyage, eyes, clicks, acts: () => acts };
}

describe('the helm', () => {
  test('a drag looks round her and never steers; the keys steer', () => {
    const { job, voyage } = rig();
    job.step(0.05, { ...none, held: true, pressed: true });
    for (let i = 0; i < 10; i++) job.step(0.05, { ...none, held: true, dx: 20, dy: 4 });
    expect(voyage.steer).toBe(0);
    expect(Math.abs(job.debug().look.yaw)).toBeGreaterThan(30);
    job.step(0.05, { ...none, moveX: 1 });
    expect(voyage.steer).toBe(1);
  });

  test('with a mouse its movement turns the view round her at once, all the way round, and a still mouse is a still view', () => {
    const { job, voyage, eyes } = rig(0, false);
    const yawOf = (): number => eyes[eyes.length - 1]!.yaw;
    const y0 = yawOf();
    // 200 pixels to the right: the view turns right (the yaw falls) by 200 × look degrees, in the one frame.
    job.step(0.05, { ...none, dx: 200 });
    expect(((y0 - yawOf()) % 360 + 360) % 360).toBeCloseTo(200 * HELM_VIEW.look, 0);
    expect(voyage.steer).toBe(0);
    // A still mouse: the view does not move (nothing eases it back behind her), even under way.
    const held = yawOf();
    for (let i = 0; i < 100; i++) job.step(0.05, none);
    expect(yawOf()).toBeCloseTo(held, 5);
    // All the way round, and back: she is kept at the same distance and the eye never goes under the water.
    const d = (e: EyePose): number => Math.hypot(e.eye[0] - 100, e.eye[2] - 100);
    const d0 = d(eyes[eyes.length - 1]!);
    for (let i = 0; i < 24; i++) job.step(0.05, { ...none, dx: 15 / HELM_VIEW.look });
    expect(d(eyes[eyes.length - 1]!)).toBeCloseTo(d0, 1);
    expect(((yawOf() - held) % 360 + 360) % 360).toBeCloseTo(0, 0);
  });

  test('with a mouse the view keeps its way on the water as she turns under it', () => {
    const { job, voyage, eyes } = rig(0, false);
    job.step(0.05, { ...none, dx: 300 });
    const y0 = eyes[eyes.length - 1]!.yaw;
    (voyage.boat as { heading: number }).heading = 70;
    for (let i = 0; i < 60; i++) job.step(0.05, none);
    expect(eyes[eyes.length - 1]!.yaw).toBeCloseTo(y0, 3);
  });

  test('with a mouse up and down tilt the view within limits', () => {
    const { job, eyes } = rig(0, false);
    const p0 = eyes[eyes.length - 1]!.pitch;
    job.step(0.05, { ...none, dy: -20 });
    expect(eyes[eyes.length - 1]!.pitch).toBeCloseTo(p0 + 20 * HELM_VIEW.look * TILT.per, 1);
    job.step(0.05, { ...none, dy: -5000 });
    expect(eyes[eyes.length - 1]!.pitch).toBeCloseTo(p0 + TILT.up, 1);
    job.step(0.05, { ...none, dy: 5000 });
    expect(eyes[eyes.length - 1]!.pitch).toBeCloseTo(p0 - TILT.down, 1);
    // Never over the horizon: the view's middle always meets the water.
    expect(p0 + TILT.up).toBeLessThan(-2);
  });

  test('stopped, the look stays where it was left; under way it eases back after a hold', () => {
    const still = rig(0);
    for (let i = 0; i < 10; i++) still.job.step(0.05, { ...none, held: true, dx: 20 });
    const yaw = still.job.debug().look.yaw;
    for (let i = 0; i < 200; i++) still.job.step(0.05, none);
    expect(still.job.debug().look.yaw).toBeCloseTo(yaw, 5);
    const moving = rig(2);
    for (let i = 0; i < 10; i++) moving.job.step(0.05, { ...none, held: true, dx: 20 });
    const y0 = moving.job.debug().look.yaw;
    for (let i = 0; i < 40; i++) moving.job.step(0.05, none);
    // Held for the three seconds after the drag.
    expect(moving.job.debug().look.yaw).toBeCloseTo(y0, 5);
    for (let i = 0; i < 60; i++) moving.job.step(0.05, none);
    expect(Math.abs(moving.job.debug().look.yaw)).toBeLessThan(Math.abs(y0) * 0.1);
  });

  test('the wheel zooms within limits, the look never goes under the water or straight down', () => {
    const { job, eyes } = rig();
    for (let i = 0; i < 50; i++) job.step(0.05, { ...none, wheel: 500 });
    expect(job.debug().look.zoom).toBeLessThanOrEqual(HELM_VIEW.maxZoom);
    for (let i = 0; i < 50; i++) job.step(0.05, { ...none, held: true, dy: 80 });
    for (let i = 0; i < 50; i++) job.step(0.05, { ...none, held: true, dy: -80 });
    for (const e of eyes) expect(e.eye[1]).toBeGreaterThan(0.5);
  });

  test('a click and E are passed on to act', () => {
    const { job, clicks, acts } = rig();
    job.step(0.05, { ...none, click: { x: 300, y: 200 } });
    job.step(0.05, { ...none, act: true });
    expect(clicks).toEqual([{ x: 300, y: 200 }]);
    expect(acts()).toBe(1);
  });
});
