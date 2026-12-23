// The helm (Stage 2): the keys steer, a finger looks (with a mouse its movement does: Fighting 10d), a click acts.
import { describe, expect, test } from 'vitest';
import type { EyePose } from '@/render/api';
import type { Voyage } from '@/empire/voyage/voyage';
import { askHelm, FRAME, HELM_VIEW, helmJob, helmSize, takeHerHelm, TILT, WONDER, type HelmClick } from './helm';
import { SEA_Y } from '@/core/grid';
import { eyeFrame, eyeProject } from '@/render/eyecam';
import type { JobContext, JobInput } from './types';

const none: JobInput = { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 };

function rig(speed = 0, touch = true, screen?: { w: number; h: number }) {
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
  job.start(ctx, { voyage: voyage as unknown as Voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, touch, mouseLook: true, click: (_x, _y, _e, at) => clicks.push(at), act: () => acts++, ...(screen ? { screen: () => screen } : {}) });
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

  test('(Sea 39) with a mouse she sails where the view points; A and D to its left and right; S backs her', () => {
    const { job, voyage } = rig(0, false);
    // The view turned 90 degrees right of her bow: W brings her round to the right, at full way.
    job.step(0.05, { ...none, dx: 90 / HELM_VIEW.look, moveY: 1 });
    expect(voyage.steer).toBe(1);
    expect(voyage.throttle).toBe(1);
    // Come round to it, she holds it.
    (voyage.boat as { heading: number }).heading = 270;
    job.step(0.05, { ...none, moveY: 1 });
    expect(voyage.steer).toBeCloseTo(0, 5);
    // A alone: to the left across the view, under way.
    job.step(0.05, { ...none, moveX: -1 });
    expect(voyage.steer).toBe(-1);
    expect(voyage.throttle).toBe(1);
    (voyage.boat as { heading: number }).heading = 0;
    job.step(0.05, { ...none, moveX: -1 });
    expect(voyage.steer).toBeCloseTo(0, 5);
    // No key: she glides, the view is free.
    job.step(0.05, { ...none, dx: 300 });
    expect([voyage.steer, voyage.throttle]).toEqual([0, 0]);
    job.step(0.05, { ...none, moveY: -1, moveX: 1 });
    expect([voyage.steer, voyage.throttle]).toEqual([1, -1]);
  });

  test('with a mouse up and down tilt the view within limits', () => {
    const { job, eyes } = rig(0, false);
    const p0 = eyes[eyes.length - 1]!.pitch;
    job.step(0.05, { ...none, dy: -20 });
    expect(eyes[eyes.length - 1]!.pitch).toBeCloseTo(p0 + 20 * HELM_VIEW.look * TILT.per, 0);
    job.step(0.05, { ...none, dy: -5000 });
    const far = eyes[eyes.length - 1]!;
    expect(job.debug().look.tilt).toBe(TILT.up);
    // Never over the horizon: the view's middle always meets the water.
    expect(far.pitch).toBeLessThan(-2);
    job.step(0.05, { ...none, dy: 5000 });
    expect(job.debug().look.tilt).toBe(-TILT.down);
    expect(eyes[eyes.length - 1]!.eye[1]).toBeGreaterThan(far.eye[1]);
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

describe("a wonder's look round (Derek, 2026-12-15: the view stays his)", () => {
  const setup = (firstVisit: (id: string) => boolean) => {
    const boat = { x: 100, z: 100, heading: 0, speed: 0, throttle: 0 };
    const voyage = { repaired: true, relighting: null, launching: false, helm: false, boat, held: 0, rough: 0, reached: null, course: null, steer: 0, throttle: 0, craft: { kind: 'first', ship: null }, takeHelm: () => {}, on: () => () => {}, isLit: () => false };
    const eyes: EyePose[] = [];
    const shown: string[] = [];
    const clicks: number[] = [];
    const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: (p) => eyes.push(p), hint: () => {}, show: (c) => void shown.push(c.title), leave: () => {} };
    // A wonder 64 columns ahead of her bow (heading 0 looks toward -z), 70 high and 40 across.
    const wonder = { id: 'colossus', name: 'The Colossus', x: 100, z: 36, top: 70, across: 40 };
    const job = helmJob();
    job.start(ctx, { voyage: voyage as unknown as Voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, mouseLook: true, wonder: () => wonder, firstVisit, click: () => void clicks.push(1) });
    const last = (): EyePose => eyes[eyes.length - 1]!;
    const fromHer = (): number => Math.hypot(last().eye[0] - boat.x, last().eye[2] - boat.z);
    return { job, wonder, shown, clicks, last, fromHer };
  };

  test('near a wonder already seen the eye stays on her: no pull-back, whatever the view looks at', () => {
    const { job, fromHer } = setup(() => false);
    job.step(0.05, none);
    const close = fromHer();
    for (let i = 0; i < 300; i++) job.step(0.05, { ...none, dx: i < 100 ? 0 : 2 });
    expect(Math.abs(fromHer() - close)).toBeLessThan(1);
    expect(job.showing()).toBeNull();
  });

  test('coming into its waters the first time, the eye swings out round the whole of it, its name up, then back to her by itself; never a snap', () => {
    let asked = 0;
    const { job, wonder, shown, last, fromHer } = setup(() => ++asked === 1);
    job.step(0.05, none);
    expect(asked).toBe(1);
    expect(shown).toEqual(['The Colossus']);
    expect(job.showing()).toBe('colossus');
    let prev = last().eye, jump = 0, out = 0, sawWhole = false;
    for (let i = 0; i < Math.ceil((WONDER.hold + 6) / 0.05); i++) {
      job.step(0.05, none);
      const e = last();
      jump = Math.max(jump, Math.hypot(e.eye[0] - prev[0], e.eye[1] - prev[1], e.eye[2] - prev[2]));
      prev = e.eye;
      const toEye = Math.hypot(e.eye[0] - wonder.x, e.eye[2] - wonder.z);
      out = Math.max(out, toEye);
      const topAngle = (Math.atan2(wonder.top - e.eye[1], toEye) * 180) / Math.PI;
      const footAngle = (Math.atan2(-e.eye[1], toEye) * 180) / Math.PI;
      if (topAngle < e.pitch + e.fov / 2 && footAngle > e.pitch - e.fov / 2) sawWhole = true;
    }
    expect(sawWhole).toBe(true);
    expect(out).toBeGreaterThan(60);
    // Back on her, asked once only (still in its waters), and the eye moved a step's small share at a time.
    expect(fromHer()).toBeLessThan(14);
    expect(job.showing()).toBeNull();
    expect(asked).toBe(1);
    expect(jump).toBeLessThan(6);
  });

  test('its name asks for it again; a fresh steering key ends it, a click during it fires nothing', () => {
    const { job, clicks, fromHer } = setup(() => false);
    job.step(0.05, none);
    const close = fromHer();
    expect(job.showWonder()).toBe(true);
    // A click ends it and fires nothing; asked again it begins again.
    job.step(0.05, { ...none, click: { x: 5, y: 5 } });
    expect(clicks).toEqual([]);
    expect(job.showWonder()).toBe(true);
    // W still held from before it began: not yet; let go and pressed again: it ends.
    for (let i = 0; i < 20; i++) job.step(0.05, { ...none, moveY: 1 });
    expect(job.showing()).toBe('colossus');
    job.step(0.05, none);
    job.step(0.05, { ...none, moveY: 1 });
    for (let i = 0; i < 160; i++) job.step(0.05, none);
    expect(job.showing()).toBeNull();
    expect(Math.abs(fromHer() - close)).toBeLessThan(2);
  });
});

describe('(Sea 31) S backs her; Escape leaves (the frame\'s)', () => {
  const start = (touch: boolean) => {
    let left = 0;
    const voyage = { repaired: true, relighting: null, launching: false, helm: false, boat: { x: 100, z: 100, heading: 0, speed: 3, throttle: 0 }, reached: null, course: null, steer: 0, throttle: 0, craft: { kind: 'first', ship: null }, takeHelm(on: boolean) { voyage.helm = on; return true; }, on: () => () => {} };
    const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: () => {}, hint: () => {}, show: () => {}, leave: () => void left++ };
    const job = helmJob();
    job.start(ctx, { voyage: voyage as unknown as Voyage, aspect: () => 1.6, follow: () => {}, brail: () => {}, touch, mouseLook: true });
    return { job, voyage, left: () => left };
  };
  test('S held (moveY -1) backs her and never leaves; let go, she glides', () => {
    const { job, voyage, left } = start(false);
    expect(job.keyLeaves).toBe(true);
    for (let i = 0; i < 10; i++) job.step(0.05, { ...none, moveY: -1 });
    expect(voyage.throttle).toBe(-1);
    expect(left()).toBe(0);
    job.step(0.05, { ...none, moveY: 0 });
    expect(voyage.throttle).toBe(0);
  });
  test('a phone\'s stick pulled down backs her as before', () => {
    const { job, voyage, left } = start(true);
    job.step(0.05, { ...none, moveY: -1 });
    expect(voyage.throttle).toBe(-1);
    expect(left()).toBe(0);
  });
});

describe('(Sea 22c) the helm stands back by her size', () => {
  test('the first boat and the dinghy keep the view they had', () => {
    expect(helmSize('first').size).toBe(1);
    expect(helmSize('dinghy').size).toBe(1);
  });
  test('a big ship is seen from further back, the tallest furthest', () => {
    const cog = helmSize('cog').size, pathfinder = helmSize('pathfinder').size;
    for (const k of ['pathfinder', 'galleon', 'frigate'] as const) expect(helmSize(k).size).toBeGreaterThan(1.5);
    expect(pathfinder).toBeGreaterThan(cog);
    expect(helmSize('galleon').half).toBeGreaterThan(helmSize('first').half);
  });
});

// (Sea 27) Derek, 2026-12-16: "Your view should always be locked to the cursor no matter where you're at… There should not
// be a dead zone." And: "Have the boat be higher on my screen."
describe('(Sea 27) the helm\'s view', () => {
  const W = 1440, H = 900;
  const last = (eyes: EyePose[]): EyePose => eyes[eyes.length - 1]!;

  test('no dead zone: the least movement of the mouse turns the view at once, and the crosshair stays at the middle', () => {
    const { job, eyes } = rig(0, false, { w: W, h: H });
    const y0 = last(eyes).yaw;
    job.step(0.05, { ...none, dx: 4 });
    expect(((y0 - last(eyes).yaw) % 360 + 360) % 360).toBeCloseTo(4 * HELM_VIEW.look, 3);
    const p0 = last(eyes).pitch;
    job.step(0.05, { ...none, dy: -6 });
    expect(last(eyes).pitch).toBeGreaterThan(p0);
    for (let i = 0; i < 20; i++) job.step(0.05, { ...none, dx: 300, dy: 40 });
    expect(job.cursor()).toEqual({ x: W / 2, y: H / 2 });
  });

  test('her boat sits about the lower third, seen from well above her', () => {
    const { job, eyes } = rig(0, false, { w: W, h: H });
    for (let i = 0; i < 10; i++) job.step(0.05, none);
    const e = last(eyes);
    const f = eyeFrame(e, W, H, true);
    const [, y] = eyeProject(f, [100, SEA_Y + 0.2, 100], W, H);
    expect(y / H).toBeGreaterThan(0.6);
    expect(y / H).toBeLessThan(0.76);
    expect(y / H).toBeCloseTo(0.5 + FRAME.low / 2, 1);
    // (Sea 39) From above: the eye over 45 degrees up round her, and she stands in the middle across.
    const [x] = eyeProject(f, [100, SEA_Y + 0.2, 100], W, H);
    expect(x / W).toBeCloseTo(0.5, 2);
    expect((Math.atan2(e.eye[1] - SEA_Y, Math.hypot(e.eye[0] - 100, e.eye[2] - 100)) * 180) / Math.PI).toBeGreaterThan(45);
  });

  test('the helm passed to another ship of hers: the view carries across to her, no cut', () => {
    const { job, voyage, eyes } = rig(0, false, { w: W, h: H });
    for (let i = 0; i < 5; i++) job.step(0.05, none);
    const before = last(eyes);
    const v = voyage as unknown as { boat: { x: number; z: number; heading: number }; craft: { kind: string; ship: number | null } };
    v.boat.x = 130;
    v.boat.z = 90;
    v.boat.heading = 90;
    v.craft = { kind: 'cog', ship: 4 };
    job.step(1 / 60, none);
    const first = last(eyes);
    expect(Math.hypot(first.eye[0] - before.eye[0], first.eye[2] - before.eye[2])).toBeLessThan(1);
    let was = first;
    for (let i = 0; i < 120; i++) {
      job.step(1 / 60, none);
      const now = last(eyes);
      expect(Math.hypot(now.eye[0] - was.eye[0], now.eye[1] - was.eye[1], now.eye[2] - was.eye[2])).toBeLessThan(1.5);
      was = now;
    }
    // Across: behind her new ship.
    expect(Math.hypot(was.eye[0] - 130, was.eye[2] - 90)).toBeLessThan(40);
    expect(Math.hypot(was.eye[0] - before.eye[0], was.eye[2] - before.eye[2])).toBeGreaterThan(15);
  });
});
