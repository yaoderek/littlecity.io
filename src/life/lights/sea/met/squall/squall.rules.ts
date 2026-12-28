// A squall (Sea, order 07): a thing met at sea, dealt by the deck (../deck/deck.rules.ts). Pure.
//
// Only in dark water. A squall SQUALL.wide columns across comes over the sea crossing her course (square to her
// heading as it is dealt, toward the line she was steering) at SQUALL.pace columns a second. Under it:
//   - a rough patch that adds SQUALL.adds columns of dark at its middle, deepening from its edge over
//     SQUALL.deepens columns (as rings of patches, water.ts adding each one's share): she is seen to ride low
//     before anything worse; a cog or a galleon rides it (water.ts);
//   - her sight closed to SQUALL.sight columns;
//   - gusts that set her sideways, the way the squall goes, up to SQUALL.set columns a second (deepest at its
//     middle; 0.6 of it for a cog or a galleon; a third of it near home).
// It ends SQUALL.astern columns astern of her (or SQUALL.lost columns off however it lies, steered round and
// left behind, or as its middle comes into lit water). One time in two (by the seed) it leaves a spar adrift
// where it passed nearest her: sailing within SQUALL.reach of it picks it up for SQUALL.blocks blocks.
//
// Its bag (`state.content.squall`): the spar left (columns) or null, and the spars picked up, counted.

import { rand } from '@/core/rand';
import { ridesRough } from '@/empire/lights/sea/water';
import type { RoughPatch } from '@/empire/lights/sea/water';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { joinDeck, type Her, type MetEffect } from '../deck/deck.rules';

export const SQUALL = {
  /** Columns across. */
  wide: 18,
  /** Columns a second, crossing her course. */
  pace: 1.2,
  /** Columns of dark added at its middle, and over how many columns in from its edge it deepens to that. */
  adds: 20,
  deepens: 6,
  /** Rings the patch is laid in (each adds its share: the dark felt deepens in steps this fine). */
  rings: 12,
  /** Her sight under it (columns). */
  sight: 8,
  /** The sideways set at a gust's height, at its deepest (columns a second); this near home (columns) a third of it, whole from `all` on. */
  set: 1.1,
  gentle: 90,
  all: 200,
  /** It ends this many columns astern; or this far off however it lies. */
  astern: 25,
  lost: 45,
  /** Its middle must lie this deep in the dark to be dealt (so the whole of it is in dark water). */
  dark: 9,
  /** The spar: one time in `spar`; picked up within `reach` columns, for `blocks` blocks. */
  spar: 0.5,
  reach: 3,
  blocks: 2,
} as const;

interface SquallBag {
  spar: { x: number; z: number } | null;
  spars: number;
}

/** The squall dealt now (not saved). */
export interface SquallNow {
  /** Its middle (columns), and its way (columns a second). */
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** Its radius (columns). */
  r: number;
}

/** What the squall offers the drawing and the scenes. */
export interface Squall {
  /** The squall over the sea now, or null. */
  readonly now: Readonly<SquallNow> | null;
  /** The spar it left (columns), or null. */
  readonly spar: { x: number; z: number } | null;
  /** Spars picked up, counted (the drawing plays one going aboard as this rises). */
  readonly spars: number;
  /** How deep under it a point lies: 0 outside, 1 from SQUALL.deepens columns in from its edge. */
  depth(x: number, z: number): number;
}

const R = SQUALL.wide / 2;
const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);

/** The patch as rings: the dark felt at `d` columns from its middle is SQUALL.adds × depth, in fine steps. */
export function squallPatches(x: number, z: number): RoughPatch[] {
  const out: RoughPatch[] = [];
  for (let k = 0; k < SQUALL.rings; k++) out.push({ x, z, radius: R - (k * SQUALL.deepens) / (SQUALL.rings - 1), adds: SQUALL.adds / SQUALL.rings });
  return out;
}

export default defineRules<SquallBag, Squall>({
  name: 'squall',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const sp = o.spar as Record<string, unknown> | null | undefined;
    const ok = !!sp && typeof sp === 'object' && Number.isFinite(sp.x) && Number.isFinite(sp.z);
    return { spar: ok ? { x: sp.x as number, z: sp.z as number } : null, spars: Math.max(0, Math.floor(num(o.spars, 0))) };
  },
  install({ ctx, bag, seed }) {
    let now: SquallNow | null = null;
    let n = 0;
    /** Seconds since it was dealt (its gusts). */
    let t = 0;
    /** Where its middle passed nearest her, and how near. */
    let nearest: { x: number; z: number; d: number } | null = null;
    const depth = (x: number, z: number): number => {
      if (!now) return 0;
      const d = Math.hypot(x - now.x, z - now.z);
      return d >= R ? 0 : Math.min(1, (R - d) / SQUALL.deepens);
    };
    const water = (x: number, z: number): boolean => !ctx.isWater || ctx.isWater(Math.floor(x), Math.floor(z));

    joinDeck(ctx, {
      name: 'squall',
      may: (at, her) => her.dark(at.x, at.z) >= SQUALL.dark,
      begin(at, her, dealt) {
        n = dealt;
        // Square to her heading, toward the line she is steering (dead ahead: either way, by the seed).
        const [fx, fz] = directionOf(her.heading);
        const side = (at.x - her.x) * -fz + (at.z - her.z) * fx;
        const sign = Math.abs(side) > 0.5 ? -Math.sign(side) : rand(seed, 'squall', n, 'way') < 0.5 ? -1 : 1;
        now = { x: at.x, z: at.z, vx: -fz * sign * SQUALL.pace, vz: fx * sign * SQUALL.pace, r: R };
        nearest = null;
        t = 0;
      },
      step(dt, her: Readonly<Her>) {
        const q = now;
        if (!q) return false;
        t += dt;
        q.x += q.vx * dt;
        q.z += q.vz * dt;
        const d = Math.hypot(q.x - her.x, q.z - her.z);
        if (!nearest || d < nearest.d) nearest = { x: q.x, z: q.z, d };
        const [fx, fz] = directionOf(her.heading);
        const astern = (q.x - her.x) * fx + (q.z - her.z) * fz < 0;
        if ((astern && d >= SQUALL.astern) || d >= SQUALL.lost || her.dark(q.x, q.z) <= 0) {
          // It ends; one time in two it leaves a spar where it passed nearest her (on water).
          if (nearest && rand(seed, 'squall', n, 'spar') < SQUALL.spar && water(nearest.x, nearest.z)) bag.spar = { x: Math.floor(nearest.x) + 0.5, z: Math.floor(nearest.z) + 0.5 };
          now = null;
          return false;
        }
        return true;
      },
      cut() {
        now = null;
      },
      effect(her): Partial<MetEffect> {
        if (!now) return {};
        const k = depth(her.x, her.z);
        const under = Math.hypot(her.x - now.x, her.z - now.z) < R;
        const len = Math.hypot(now.vx, now.vz) || 1;
        // (Gusts: between 40% and all of it, rising and falling over a few seconds.)
        const gust = 0.7 + 0.3 * Math.sin(t * 1.3 + n);
        const off = Math.hypot(her.x - her.home.x, her.z - her.home.z), near = 1 / 3 + (2 / 3) * Math.min(1, Math.max(0, (off - SQUALL.gentle) / (SQUALL.all - SQUALL.gentle)));
        const set = her.kind === 'dinghy' ? 0 : SQUALL.set * k * gust * near * (ridesRough(her.kind) ? 0.6 : 1);
        return { patches: squallPatches(now.x, now.z), set: { x: (now.vx / len) * set, z: (now.vz / len) * set }, sight: under ? SQUALL.sight : null };
      },
      always(_dt, her) {
        const sp = bag.spar;
        if (!sp || !her.helm || Math.hypot(her.x - sp.x, her.z - sp.z) > SQUALL.reach) return;
        bag.spar = null;
        bag.spars++;
        ctx.addBlocks(SQUALL.blocks, null, 'salvage');
      },
    });

    return {
      api: {
        get now() {
          return now;
        },
        get spar() {
          return bag.spar;
        },
        get spars() {
          return bag.spars;
        },
        depth,
      },
    };
  },
});
