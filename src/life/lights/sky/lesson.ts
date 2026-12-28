// Her first flight teaches itself (Fighting 48): five short steps, one line and one pin at a time, each done by doing it. Meanwhile
// her clock stands still and nobody shoots. Once through, or left (X, or home with Escape), it never comes again. Pure. Owner: Fighting.

import { SEA_Y } from '@/core/grid';
import type { Lift } from './clouds';
import type { Plane } from './fly';
import { onStrip, STRIP, type Strip } from './strip';

export const STEPS = ['up', 'turn', 'cloud', 'bomb', 'land'] as const;
export type Step = (typeof STEPS)[number];
export const LEARN = {
  /** World units to climb; degrees to turn in all; how near a bomb is to the raft to count (columns). */
  climb: 9,
  turn: 70,
  near: 5.5,
  /** The raft lies this far from the strip's far end, and has this much open water round it (columns). */
  raft: [26, 34, 44, 56, 70],
  room: 5,
  /** Seconds a step's "done" is seen before the next. */
  done: 0.7,
} as const;

export interface Lesson {
  step: Step;
  /** Seconds since the last step was done; steps done so far. */
  since: number;
  done: number;
  /** The raft: where it lies, and whether it was hit. Null: there is no open water near, and that step is left out. */
  raft: { x: number; z: number; hit: boolean } | null;
  from: number;
  turned: number;
  heading: number;
}

/** Open water in reach of the strip for the raft, ahead of it if there is any. */
export function raftAt(strip: Strip, ground: (x: number, z: number) => number, size: number): { x: number; z: number } | null {
  const end = onStrip(strip, STRIP.long), a0 = Math.atan2(strip.az, strip.ax);
  for (const far of LEARN.raft) for (const turn of [0, 25, -25, 50, -50, 80, -80, 115, -115, 150, -150]) {
    const a = a0 + (turn * Math.PI) / 180, x = end.x + Math.cos(a) * far, z = end.z + Math.sin(a) * far;
    if (x < 40 || z < 40 || x > size - 40 || z > size - 40) continue;
    let open = true;
    for (let i = 0; i < 12 && open; i++) for (const r of [0, 2.5, LEARN.room]) if (ground(Math.floor(x + Math.cos(i * 0.5236) * r), Math.floor(z + Math.sin(i * 0.5236) * r)) > 0) open = false;
    if (open) return { x, z };
  }
  return null;
}
export const lessonFor = (p: Plane, strip: Strip, ground: (x: number, z: number) => number, size: number): Lesson => {
  const raft = raftAt(strip, ground, size);
  return { step: 'up', since: 9, done: 0, raft: raft && { ...raft, hit: false }, from: p.y, turned: 0, heading: p.heading };
};

/** On by `dt`. True: a step was done just now (the last one is done by landing). */
export function learns(l: Lesson, p: Plane, lifts: number, dt: number): boolean {
  l.since += dt;
  l.turned += Math.abs(((((p.heading - l.heading) % 360) + 540) % 360) - 180);
  l.heading = p.heading;
  if (l.done > 0 && l.since < LEARN.done) return false;
  const did = l.step === 'up' ? p.y > l.from + LEARN.climb : l.step === 'turn' ? l.turned > LEARN.turn : l.step === 'cloud' ? lifts > 0 : l.step === 'bomb' ? !!l.raft?.hit : false;
  if (!did) return false;
  let i = STEPS.indexOf(l.step) + 1;
  if (STEPS[i] === 'bomb' && !l.raft) i++;
  l.step = STEPS[i]!;
  l.since = 0;
  l.done++;
  l.turned = 0;
  return true;
}
/** Where its pin stands now, or null: up and turn are done anywhere. */
export function lessonAt(l: Lesson, p: Plane, clouds: readonly Lift[]): { x: number; y: number; z: number; what: 'cloud' | 'raft' } | null {
  if (l.step === 'bomb' && l.raft) return { x: l.raft.x, y: SEA_Y + 1.6, z: l.raft.z, what: 'raft' };
  if (l.step !== 'cloud') return null;
  let best: Lift | null = null, near = Infinity;
  for (const c of clouds) {
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    if (c.taken === null && d < near) [best, near] = [c, d];
  }
  return best && { x: best.x, y: best.y + 3, z: best.z, what: 'cloud' };
}
/** A bomb came down here. */
export function lessonBomb(l: Lesson, x: number, z: number): boolean {
  if (!l.raft || l.raft.hit || Math.hypot(l.raft.x - x, l.raft.z - z) > LEARN.near) return false;
  return (l.raft.hit = true);
}
