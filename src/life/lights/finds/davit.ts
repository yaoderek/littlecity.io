// (Sea 17b) The davit her salvage boat is put over the side by and taken up by. Owner: Finds.
//
//   the davit   a small wooden crane stepped on her rail at her side nearest the wreck, in the rowing boat's own
//               paint (its rail wood, its spar-coloured rope): a post, an arm curving out over the water, a block
//               at the arm's head and the fall hanging from it to the boat's sling
//   putting out (E) the post comes up out of her rail with the boat lifted from her waist; the arm swings out
//               over the side with the boat hanging square under it; the boat is lowered to the water; the fall
//               is hauled up short as it rows away, the davit standing swung out to wait for it
//   taking up   the fall comes down as the boat comes alongside; it is hoisted clear of the water (only then are
//               the crates paid), swung in over her rail, lowered into her waist, and the post goes down
//
// The davit's own frame: the post's foot at the origin on her rail, the arm out along +Z at the post's top. The fall
// is drawn one column long downward from the origin, scaled to its length.

import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { boatPaint } from '@/parts/actors/boats/paint';
import { ball } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { place } from '../../motion/pose';
import { BOAT, HAND } from './road';

/** The rowing boat's look (its paint): the davit wears the same. */
export const BOAT_LOOK = 3;

/**
 * Its size (columns): the post's `tall` above her rail; the arm's `reach` out from the post (over the boat's
 * middle as it lies alongside: half its beam, the hand's width and the post's stand in from her side); `inset` how
 * far in from her side the post stands; `sling` how high over the boat's waterline the fall's hook rides; `hang` how
 * far over her rail the boat's waterline is hoisted (its keel clear of the rail); `stowed` where it lies in her waist.
 */
export const DAVIT = { tall: 0.8, inset: 0.05, sling: 0.5, hang: 0.12, stowed: -0.15 } as const;
export const DAVIT_REACH = BOAT.beam / 2 + HAND + DAVIT.inset;

/**
 * Its timing (seconds). Putting out: `up` the post rises and the boat comes up out of her waist, `swing` the arm
 * swings out, `lower` the boat goes down to the water (all within `OUT_TOTAL`), `shove` it is shoved off her side.
 * Taking up: `haul` the fall hauls it in alongside, `hoist` it is lifted clear (then paid), `swing` back in, `stow`
 * down into her waist and the post goes down.
 */
export const DAVIT_TIME = { up: 0.15, swing: 0.22, lower: 0.28, shove: 0.25, haul: 0.22, hoist: 0.28, stow: 0.18 } as const;
export const OUT_TOTAL = DAVIT_TIME.up + DAVIT_TIME.swing + DAVIT_TIME.lower;
export const UP_TOTAL = DAVIT_TIME.hoist + DAVIT_TIME.swing + DAVIT_TIME.stow;

/** Her rail over the water (columns), for her beam: the first boat's (1.25 wide) is about 0.3 up. */
export function railOf(beam: number): number {
  return 0.24 * beam;
}

/** The post and its arm. */
export function davitMesh(): MeshData {
  return cached('finds-davit', () => {
    const b = new MeshBuilder({ ink: 'finds-davit' });
    const paint = boatPaint(BOAT_LOOK);
    const top = DAVIT.tall, reach = DAVIT_REACH;
    b.with({ color: paint.rail, ink: 'davit' }, () => {
      // A foot block on her rail, the post, and the arm curving over (a quarter round, then out to its head).
      stick(b, [0, -0.02, -0.04], [0, 0.04, 0.04], 0.07, 0.05);
      stick(b, [0, 0, 0], [0, top - 0.12, 0], 0.045);
      const bend = 0.12;
      let was: [number, number, number] = [0, top - bend, 0];
      for (let i = 1; i <= 4; i++) {
        const a = (i / 4) * (Math.PI / 2);
        const p: [number, number, number] = [0, top - bend + Math.sin(a) * bend, bend - Math.cos(a) * bend];
        stick(b, was, p, 0.04);
        was = p;
      }
      stick(b, was, [0, top, reach], 0.035);
    });
    // The block at the arm's head.
    b.with({ color: paint.spar, ink: 'davit-block' }, () => ball(b, 0, top - 0.035, reach, 0.032, 0.04, 0.026, 8, 4));
    return b.build();
  });
}

/** The fall: a rope one column long hanging down from the origin, a hook at its foot. */
export function fallMesh(): MeshData {
  return cached('finds-davit-fall', () => {
    const b = new MeshBuilder({ ink: 'finds-davit-fall' });
    const paint = boatPaint(BOAT_LOOK);
    b.with({ color: paint.spar, ink: 'fall' }, () => stick(b, [0, 0, 0], [0, -1, 0], 0.014));
    return b.build();
  });
}

/** The hook block at the fall's foot (drawn apart, so it keeps its size as the fall's length changes). */
export function hookMesh(): MeshData {
  return cached('finds-davit-hook', () => {
    const b = new MeshBuilder({ ink: 'finds-davit-hook' });
    const paint = boatPaint(BOAT_LOOK);
    b.with({ color: paint.accent, ink: 'hook' }, () => ball(b, 0, 0, 0, 0.03, 0.035, 0.03, 8, 4));
    return b.build();
  });
}

/** Where the davit stands and how it is drawn this frame. */
export interface DavitPose {
  /** The post's foot (world), on her rail. */
  x: number;
  y: number;
  z: number;
  /** The arm's way (radians, +Z toward (sin, cos)). */
  yaw: number;
  /** How far up the post stands (0 down in her rail, 1 up). */
  up: number;
  /** The fall's length below the arm's head (columns). */
  fall: number;
}

/** The davit's matrices: the post and arm, the fall, the hook. */
export function davitMatrices(p: DavitPose, out: { post: number[]; fall: number[]; hook: number[] }): void {
  const s = Math.max(0.001, p.up);
  place(p.x, p.y, p.z, p.yaw, 1, s, 1, out.post);
  const hx = p.x + Math.sin(p.yaw) * DAVIT_REACH, hz = p.z + Math.cos(p.yaw) * DAVIT_REACH, hy = p.y + (DAVIT.tall - 0.06) * s;
  const len = Math.max(0.001, p.fall * s);
  place(hx, hy, hz, p.yaw, 1, len, 1, out.fall);
  place(hx, hy - len, hz, p.yaw, s, s, s, out.hook);
}

/** The fall's length (below the arm's head) for the boat's sling to ride at `boatY` (its waterline, world). */
export function fallTo(post: { y: number }, boatY: number): number {
  return Math.max(0.05, post.y + DAVIT.tall - 0.06 - (boatY + DAVIT.sling));
}
