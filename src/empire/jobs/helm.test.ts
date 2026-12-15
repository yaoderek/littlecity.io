// The helm (Stage 2): the keys steer, a finger looks (with a mouse its movement does: Fighting 10d), a click acts.
import { describe, expect, test } from 'vitest';
import type { EyePose } from '@/render/api';
import type { Voyage } from '@/empire/voyage/voyage';
import { askHelm, HELM_VIEW, helmJob, takeHerHelm, TILT, WONDER, type HelmClick } from './helm';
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
    craft: { kind: 'first', ship: null },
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

describe('(Lighthouses 08b) the craft she takes', () => {
  /** A voyage with these ships of hers lying whole; `last`: the ship she was last at the helm of. */
  function fleetOf(ships: number[], last: number | null = null) {
    const took: (boolean | number)[] = [];
    const v = {
      craft: { kind: last === null ? 'first' : 'galleon', ship: last },
      takeHelm(on: boolean | number) {
        took.push(on);
        if (on === true || (typeof on === 'number' && ships.includes(on))) {
          v.craft = { kind: on === true ? 'first' : 'galleon', ship: on === true ? null : on };
          return true;
        }
        return false;
      },
    };
    return { v: v as unknown as Voyage, took };
  }

  test('the ship the target names (her first boat lost: the duel names the next), not the first boat', () => {
    const { v, took } = fleetOf([3, 4]);
    expect(takeHerHelm(v, 4)).toBe(true);
    expect(took).toEqual([4]);
    expect(v.craft.ship).toBe(4);
  });

  test('none named: the ship she was last at the helm of (the galleon picked at her pier), while she has it', () => {
    const { v, took } = fleetOf([3, 4], 4);
    expect(takeHerHelm(v, undefined)).toBe(true);
    expect(took).toEqual([4]);
    const gone = fleetOf([3], 4);
    expect(takeHerHelm(gone.v, undefined)).toBe(true);
    expect(gone.took).toEqual([4, true]);
    expect(gone.v.craft.ship).toBeNull();
  });

  test('never been at a ship: her first boat; null: nothing is taken', () => {
    const { v, took } = fleetOf([3]);
    expect(takeHerHelm(v, undefined)).toBe(true);
    expect(took).toEqual([true]);
    const none = fleetOf([3]);
    expect(takeHerHelm(none.v, null)).toBe(false);
    expect(none.took).toEqual([]);
  });

  test('the helm job takes the craft its target names', () => {
    const { v, took } = fleetOf([7]);
    const voyage = Object.assign(v, { repaired: true, relighting: null, launching: false, helm: false, boat: { x: 100, z: 100, heading: 0, speed: 0, throttle: 0 }, steer: 0, throttle: 0, on: () => () => {}, reached: null, course: null });
    const inner = voyage.takeHelm.bind(voyage);
    (voyage as { takeHelm(on: boolean | number): boolean }).takeHelm = (on) => ((voyage as { helm: boolean }).helm = inner(on) && on !== false);
    const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: () => {}, hint: () => {}, show: () => {}, leave: () => {} };
    const job = helmJob();
    expect(job.start(ctx, { voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, craft: () => 7 })).toBe(true);
    expect(took).toEqual([7]);
  });
  test('(08c) a ship asked for by her tag at the pier: the next helm job takes it, once; never while at a helm', () => {
    const { v, took } = fleetOf([3, 4]);
    const voyage = Object.assign(v, { repaired: true, relighting: null, launching: false, helm: false, boat: { x: 100, z: 100, heading: 0, speed: 0, throttle: 0 }, steer: 0, throttle: 0, on: () => () => {}, reached: null, course: null });
    const inner = voyage.takeHelm.bind(voyage);
    (voyage as { takeHelm(on: boolean | number): boolean }).takeHelm = (on) => ((voyage as { helm: boolean }).helm = inner(on) && on !== false);
    const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: () => {}, hint: () => {}, show: () => {}, leave: () => {} };
    const target = { voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, craft: () => undefined };
    expect(askHelm(voyage, 4)).toBe(true);
    const job = helmJob();
    expect(job.start(ctx, target)).toBe(true);
    expect(took).toEqual([4]);
    expect(voyage.craft.ship).toBe(4);
    // At a helm: nothing is asked.
    expect(askHelm(voyage, 3)).toBe(false);
    // Asked once: the next job takes what the target names (here the one she was last at).
    (voyage as { helm: boolean }).helm = false;
    expect(helmJob().start(ctx, target)).toBe(true);
    expect(took).toEqual([4, 4]);
  });
});

describe('(Slice 01b) the eye near a wonder', () => {
  test('within reach and looking at it, the eye draws back slowly until the whole of it shows, and eases back in as she sails off; never a snap', () => {
    const boat = { x: 100, z: 100, heading: 0, speed: 0, throttle: 0 };
    const voyage = { repaired: true, relighting: null, launching: false, helm: false, boat, held: 0, rough: 0, reached: null, course: null, steer: 0, throttle: 0, craft: { kind: 'first', ship: null }, takeHelm: () => {}, on: () => () => {}, isLit: () => false };
    const eyes: EyePose[] = [];
    const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: (p) => eyes.push(p), hint: () => {}, show: () => {}, leave: () => {} };
    // A wonder 64 columns ahead of her bow (heading 0 looks toward -z), 70 high and 40 across; null once she is off.
    let there = true;
    const wonder = { x: 100, z: 36, top: 70, across: 40 };
    const job = helmJob();
    job.start(ctx, { voyage: voyage as unknown as Voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, mouseLook: true, wonder: () => (there ? wonder : null) });
    const far = (): number => Math.hypot(eyes[eyes.length - 1]!.eye[0] - boat.x, eyes[eyes.length - 1]!.eye[2] - boat.z);
    job.step(0.05, none);
    const close = far();
    let last = close, jump = 0;
    for (let i = 0; i < 200; i++) {
      job.step(0.05, none);
      jump = Math.max(jump, Math.abs(far() - last));
      last = far();
    }
    // Drawn well back; the whole of it in the picture: its top and her hull both inside the view's height.
    expect(last).toBeGreaterThan(close + 10);
    const e = eyes[eyes.length - 1]!;
    const toEye = Math.hypot(e.eye[0] - wonder.x, e.eye[2] - wonder.z);
    const topAngle = (Math.atan2(wonder.top - e.eye[1], toEye) * 180) / Math.PI;
    const hullAngle = (Math.atan2(-e.eye[1], far()) * 180) / Math.PI;
    expect(topAngle).toBeLessThan(e.pitch + e.fov / 2);
    expect(hullAngle).toBeGreaterThan(e.pitch - e.fov / 2);
    // Sailed off (out of reach): it eases back in behind her.
    there = false;
    for (let i = 0; i < 200; i++) {
      job.step(0.05, none);
      jump = Math.max(jump, Math.abs(far() - last));
      last = far();
    }
    expect(last).toBeLessThan(close + 2);
    // Never more than a step's small share at once.
    expect(jump).toBeLessThan(2);
    expect(WONDER.ease).toBeLessThan(1.5);
  });
});
