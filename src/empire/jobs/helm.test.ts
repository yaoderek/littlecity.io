// The helm (Stage 2): the keys steer, a finger looks (with a mouse the cursor does: Fighting 10b), a click acts.
import { describe, expect, test } from 'vitest';
import type { EyePose } from '@/render/api';
import type { Voyage } from '@/empire/voyage/voyage';
import { AIM_HOLD, aimHoldStep, aimHoldTurn, aimOnFoe, HELM_VIEW, helmJob } from './helm';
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
  const clicks: [number, number][] = [];
  let acts = 0;
  const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: (p) => eyes.push(p), hint: () => {}, show: () => {}, leave: () => {} };
  const job = helmJob();
  job.start(ctx, { voyage: voyage as unknown as Voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, touch, click: (x, y) => clicks.push([x, y]), act: () => acts++ });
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

  test('with a mouse a drag does not look round (the cursor at the edge does, in the sea shell)', () => {
    const { job, voyage } = rig(0, false);
    job.step(0.05, { ...none, held: true, pressed: true });
    for (let i = 0; i < 10; i++) job.step(0.05, { ...none, held: true, dx: 20, dy: 4 });
    expect(job.debug().look.yaw).toBe(0);
    expect(voyage.steer).toBe(0);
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
    expect(clicks).toEqual([[300, 200]]);
    expect(acts()).toBe(1);
  });
});

describe('the aim holds the view (Fighting 10c)', () => {
  // A sloop 4 long and 1.2 wide lying east–west (heading 90: her bow to −x).
  const sloop = { x: 50, z: 50, long: 4, beam: 1.2, heading: 90 };

  test('a circle on the hull, or within one hull length of it, is on the foe; farther off it is not', () => {
    expect(aimOnFoe({ x: 50, z: 50, r: 0.8 }, [sloop])).toBe(true);
    // Off her bow: the hull ends at x 48; one length (4) and the circle's radius (1) beyond is the limit.
    expect(aimOnFoe({ x: 48 - 4 - 1 + 0.1, z: 50, r: 1 }, [sloop])).toBe(true);
    expect(aimOnFoe({ x: 48 - 4 - 1 - 0.2, z: 50, r: 1 }, [sloop])).toBe(false);
    // Abeam: the hull's side is at z 50.6.
    expect(aimOnFoe({ x: 50, z: 50.6 + 4 + 1 - 0.1, r: 1 }, [sloop])).toBe(true);
    expect(aimOnFoe({ x: 50, z: 50.6 + 4 + 1 + 0.2, r: 1 }, [sloop])).toBe(false);
    // Lying north–south the same point abeam is now off her bow, nearer.
    expect(aimOnFoe({ x: 50, z: 50.6 + 4 + 1 + 0.2, r: 1 }, [{ ...sloop, heading: 0 }])).toBe(true);
    expect(aimOnFoe({ x: 50, z: 50, r: 1 }, [])).toBe(false);
  });

  test('on the foe the edge turn eases to nothing within 0.3 s, and comes back as smoothly off it', () => {
    expect(AIM_HOLD.ease).toBeLessThanOrEqual(0.3);
    let hold = 0;
    const turns: number[] = [];
    for (let t = 0; t < 0.3 + 1e-9; t += 1 / 60) {
      hold = aimHoldStep(hold, true, 1 / 60);
      turns.push(aimHoldTurn(hold));
    }
    expect(turns[turns.length - 1]).toBe(0);
    // Never a jolt: each frame's change is small, and it only falls.
    for (let i = 1; i < turns.length; i++) {
      expect(turns[i]!).toBeLessThanOrEqual(turns[i - 1]!);
      expect(turns[i - 1]! - turns[i]!).toBeLessThan(0.1);
    }
    const back: number[] = [];
    for (let t = 0; t < 0.3 + 1e-9; t += 1 / 60) {
      hold = aimHoldStep(hold, false, 1 / 60);
      back.push(aimHoldTurn(hold));
    }
    expect(back[0]!).toBeLessThan(0.1);
    expect(back[back.length - 1]).toBe(1);
    for (let i = 1; i < back.length; i++) expect(back[i]! - back[i - 1]!).toBeLessThan(0.1);
  });
});
