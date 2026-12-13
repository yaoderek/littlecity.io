// The boat that was promised (Home 05b): her stations on the water, her bow lantern, and the hand-over to the
// settlers' own skiff. Owner: Shore. Pure but for the registry at the foot.
//
// After the third spar of the first night a boat is promised. She is the settlers' skiff, on the line the
// settlers' skiffs come in by, so that when the rules send a boat for an empty home she is that boat: the
// settlers' system takes her as she lies (`takePromised`) and sails her in with the people she has aboard.

import type { InstanceHandle, LifeStage } from '@/life/api';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { RAMPS } from '@/style/palette';
import type { Walker } from '../walker';

/** Spars burnt before the boat is promised (the rules' own number: ./promised.rules.ts keeps the promise with the save). */
export { PROMISED_AFTER } from './promised.rules';
/** How far off her berth she lies at anchor in the morning, columns. */
export const ANCHOR_OFF = 3.2;
/** The farthest from the fire her lantern first shows, columns: far out, but hers to see. */
export const FIRST_FAR = 22;
/** How far inside every edge of the picture her lantern first shows, px. */
export const INSIDE = 190;

interface P2 {
  x: number;
  z: number;
}
/** The line she comes in by: from far out to her berth, `length` columns of open water. */
export interface Run {
  far: P2;
  berth: P2;
}

/** A point `s` columns along a run `length` long. */
export function onRun(run: Run, s: number, length: number): P2 {
  const u = Math.max(0, Math.min(1, s / length));
  return { x: run.far.x + (run.berth.x - run.far.x) * u, z: run.far.z + (run.berth.z - run.far.z) * u };
}

/**
 * Where she lies, columns along her run (pure): after the third, fourth and fifth spar, each nearer than the
 * last, and at anchor in the morning. The first is the farthest place out that is inside the picture (`seen`
 * says so; none given: anywhere) and within FIRST_FAR columns of the fire.
 */
export function stations(run: Run, length: number, fire: P2, seen: ((p: P2) => boolean) | null): { spar: readonly [number, number, number]; anchor: number } {
  const anchor = length - ANCHOR_OFF;
  let first = anchor - 2;
  for (let s = 0; s < anchor - 2; s += 0.25) {
    const p = onRun(run, s, length);
    if (Math.hypot(p.x - fire.x, p.z - fire.z) > FIRST_FAR || (seen && !seen(p))) continue;
    first = s;
    break;
  }
  return { spar: [first, first + (anchor - first) * 0.34, first + (anchor - first) * 0.68], anchor };
}

/** Where the lantern hangs in the skiff's own frame (bow +Z, waterline y 0): the glass's middle. */
export const LAMP_AT = { y: 0.62, z: 0.84 } as const;

/** The bow lantern on its post, in the skiff's frame: a short crooked post at the stem and a round glass under a dark cap. */
export function bowLanternMesh(): MeshData {
  return cached('shore-bow-lantern', () => {
    const b = new MeshBuilder({ ink: 'shore-bow-lantern' });
    b.with({ color: RAMPS.wood[5]!, ink: 'post' }, () => {
      b.boxAt([0, 0.14, LAMP_AT.z - 0.1], [0.035, 0.6, 0.035]);
      b.boxAt([0, 0.71, LAMP_AT.z - 0.1], [0.03, 0.03, 0.13]);
    });
    b.with({ color: '#ffd98a', pattern: PATTERN.glow, ink: 'glass' }, () => ball(b, 0, LAMP_AT.y, LAMP_AT.z, 0.075, 0.085, 0.075, 8, 5));
    b.with({ color: RAMPS.wood[5]!, ink: 'cap' }, () => b.boxAt([0, LAMP_AT.y + 0.075, LAMP_AT.z], [0.1, 0.025, 0.1]));
    return b.build();
  });
}

/** Her lantern once another hand sails her: posed with her hull each frame, let go with her. */
export interface BowLamp {
  /** `hull`: the hull's world matrix this frame. */
  pose(hull: readonly number[]): void;
  release(): void;
}

/** The promised boat as she is handed over: where she lies on her run, and everything drawn of her. */
export interface Promised<L extends Run = Run> {
  run: L;
  s: number;
  hull: InstanceHandle;
  boatman: Walker;
  people: Walker[];
  lamp: BowLamp;
}

const offers = new WeakMap<LifeStage, () => Promised | null>();

/** The shore offers her (the lantern's system, once): `take` hands her over, or says null when she is not out there. */
export function offerPromised(stage: LifeStage, take: (() => Promised | null) | null): void {
  if (take) offers.set(stage, take);
  else offers.delete(stage);
}

/** The settlers' system takes her for the boat the rules have sent (null: no boat was promised, or she is taken). */
export function takePromised<L extends Run>(stage: LifeStage): Promised<L> | null {
  return (offers.get(stage)?.() as Promised<L> | null | undefined) ?? null;
}
