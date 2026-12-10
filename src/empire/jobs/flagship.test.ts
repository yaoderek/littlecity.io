// The flagship's helm: the boat's keys over her hull, a click on the water fires the broadside that bears, the
// words for a hit and for a gun that does not bear, E for a prize, Leave gives her back to herself.

import { describe, expect, test } from 'vitest';
import { SeaFight, type FightEvent } from '@/life/lights/battle/fight';
import type { EyePose } from '@/render/api';
import { flagshipJob, type FlagshipTarget } from './flagship';
import type { JobContext, JobInput } from './types';

const open = (x: number, z: number): boolean => x < 2 || z < 2 || x > 198 || z > 198;
const NONE: JobInput = { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 };

function setup() {
  const sea = new SeaFight({ solid: open, seed: 3, ours: [{ id: 1, kind: 'cog', x: 100, z: 100, heading: 0, squads: 0 }] });
  const hints: (string | null)[] = [];
  const shows: string[] = [];
  const eyes: EyePose[] = [];
  let left = false;
  const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: (p) => void eyes.push(p), hint: (h) => void hints.push(h), show: (w) => void shows.push(w.title), leave: () => void (left = true) };
  const listeners = new Set<(e: FightEvent) => void>();
  let helm: { steer: number; throttle: number } | null = null;
  let acted = 0;
  const target: FlagshipTarget = {
    sea: () => sea,
    ship: () => 1,
    helm: (h) => void (helm = h),
    aim: () => undefined,
    canvas: { clientWidth: 1440, clientHeight: 900, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }) } as unknown as HTMLCanvasElement,
    follow: () => undefined,
    act: () => (acted++, true),
    inReach: () => (sea.prizeInReach() ? 'prize' : null),
    listen: (fn) => (listeners.add(fn), () => listeners.delete(fn)),
  };
  const job = flagshipJob();
  return { sea, job, ctx, target, hints, shows, eyes, helm: () => helm, acted: () => acted, left: () => left, tell: (e: FightEvent) => listeners.forEach((fn) => fn(e)) };
}

describe('the flagship’s helm', () => {
  test('W and D are the boat’s: her throttle and steer go to the fight; the chase eye follows her', () => {
    const s = setup();
    expect(s.job.start(s.ctx, s.target)).toBe(true);
    s.job.step(0.05, { ...NONE, moveY: 1, moveX: 1 });
    expect(s.helm()).toEqual({ steer: 1, throttle: 1 });
    expect(s.eyes.length).toBeGreaterThan(0);
    s.job.end();
    expect(s.helm()).toBeNull();
  });

  test('a point abeam fires; ahead, the guns do not bear and she says so; a second click waits for the reload', () => {
    const s = setup();
    s.job.start(s.ctx, s.target);
    expect(s.job.fireAt(100, 85)).toBe('bears-not'); // dead ahead (her bow is toward −z)
    s.job.step(0.05, NONE);
    expect(s.hints[s.hints.length - 1]).toBe('Her guns do not bear there: turn her side to it');
    expect(s.job.fireAt(112, 100)).toBe('fired'); // starboard
    expect(s.job.fireAt(88, 100)).toBe('loading');
    expect(s.sea.balls.length).toBe(1);
  });

  test('a hit of the player’s is called out; E takes a struck ship as a prize', () => {
    const s = setup();
    s.job.start(s.ctx, s.target);
    s.tell({ type: 'hit', hull: -1, x: 0, z: 0, byPlayer: true, sunk: false });
    s.tell({ type: 'hit', hull: -1, x: 0, z: 0, byPlayer: true, sunk: true });
    expect(s.shows).toEqual(['A hit!', 'Sunk!']);
    s.job.step(0.05, { ...NONE, act: true });
    expect(s.acted()).toBe(1);
  });
});
