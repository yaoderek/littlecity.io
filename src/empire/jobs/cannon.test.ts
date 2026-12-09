import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { EyePose } from '@/render/api';
import type { Battery, GunState } from '@/life/empire/cannon-guns';
import type { JobContext, JobInput } from '../api';
import { AIM, createCannonJob } from './cannon';

const CELL = key(20, 1, 20);
const idle: JobInput = { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 };

/** A battery with one gun at (20, 20) and a ship due east; firing loads it for 3 s. */
function fakeBattery() {
  const g: GunState = { gun: { id: 1, cell: CELL, x: 20.5, y: 0.8, z: 20.5, rest: Math.PI }, heading: Math.PI, elevation: 0, reload: 0, shots: 0, held: false, crew: null, manned: false, mustered: NaN, climb: false, up: null, unseen: false, target: null, since: 99 };
  const log: string[] = [];
  const b: Battery & { on: boolean } = {
    on: true,
    guns: new Map([[CELL, g]]),
    get raidOn() {
      return this.on;
    },
    take: (cell) => (cell === CELL ? ((g.held = true), log.push('take'), g) : null),
    lay: (_c, h, e) => {
      g.heading = h;
      g.elevation = e;
    },
    fire: () => {
      if (g.reload > 0) return false;
      g.reload = 3;
      g.shots++;
      log.push('fire');
      return true;
    },
    give: () => {
      g.held = false;
      log.push('give');
    },
    ships: () => [{ x: 30.5, z: 20.5 }],
    onLand: null,
    landing: () => null,
  };
  return { b, g, log };
}

function fakeCtx() {
  const eyes: EyePose[] = [];
  const hints: (string | null)[] = [];
  const shown: string[] = [];
  let left = false;
  const ctx: JobContext = {
    empire: {} as JobContext['empire'],
    eye: (p) => eyes.push(p),
    hint: (h) => hints.push(h),
    show: (w) => shown.push(w.title),
    leave: () => {
      left = true;
    },
  };
  return { ctx, eyes, hints, shown, left: () => left };
}

describe('the cannon job', () => {
  test('takes the gun laid on the nearest ship, and looks along the barrel at it', () => {
    const { b, g, log } = fakeBattery();
    const { ctx, eyes } = fakeCtx();
    const job = createCannonJob();
    expect(job.start(ctx, { cell: CELL, battery: b })).toBe(true);
    expect(log).toEqual(['take']);
    expect(g.heading).toBeCloseTo(Math.PI / 2, 6); // east
    const eye = eyes.at(-1)!;
    expect(eye.eye[0]).toBeLessThan(20.5); // behind the gun, west of it
    expect(Math.abs(eye.yaw + 90)).toBeLessThan(5); // looking east (CameraPose yaw: 90 is west), turned in a little from over the shoulder
  });

  test('a drag turns and raises it, within limits; press fires once, then it must reload', () => {
    const { b, g, log } = fakeBattery();
    const { ctx, hints } = fakeCtx();
    const job = createCannonJob();
    job.start(ctx, { cell: CELL, battery: b });
    const h0 = g.heading;
    job.step(1 / 60, { ...idle, dx: 100, dy: -50 });
    expect(g.heading).toBeCloseTo(h0 + 100 * AIM.turnPerPx, 6);
    expect(g.elevation).toBeGreaterThan(0.25);
    job.step(1 / 60, { ...idle, dy: -100000 });
    expect(g.elevation).toBe(AIM.maxRise);
    job.step(1 / 60, { ...idle, pressed: true });
    job.step(1 / 60, { ...idle, pressed: true });
    expect(log.filter((l) => l === 'fire').length).toBe(1);
    expect(hints).toContain('Reloading…');
    g.reload = 0;
    job.step(1 / 60, idle);
    expect(hints.at(-1)).toBe('Move the mouse to aim, click to fire');
  });

  test('the gun kicks the view back when it fires and it settles again', () => {
    const { b } = fakeBattery();
    const { ctx, eyes } = fakeCtx();
    const job = createCannonJob();
    job.start(ctx, { cell: CELL, battery: b });
    job.step(1 / 60, idle);
    const rest = eyes.at(-1)!.eye[0];
    job.step(1 / 60, { ...idle, pressed: true });
    for (let i = 0; i < 4; i++) job.step(1 / 60, idle);
    expect(eyes.at(-1)!.eye[0]).toBeLessThan(rest - 0.1);
    for (let i = 0; i < 90; i++) job.step(1 / 60, idle);
    expect(eyes.at(-1)!.eye[0]).toBeCloseTo(rest, 3);
  });

  test('a hit is called out; when the raid is over it leaves, and gives the gun back', () => {
    const { b, log } = fakeBattery();
    const { ctx, shown, left } = fakeCtx();
    const job = createCannonJob();
    job.start(ctx, { cell: CELL, battery: b });
    b.onLand!(true, 30, 20, true);
    b.onLand!(true, 30, 20, false); // the town's own gun: not the player's
    expect(shown).toEqual(['A hit!']);
    b.on = false;
    for (let i = 0; i < 200 && !left(); i++) job.step(1 / 60, idle);
    expect(left()).toBe(true);
    job.end();
    expect(log.at(-1)).toBe('give');
    expect(b.onLand).toBeNull();
  });
});
