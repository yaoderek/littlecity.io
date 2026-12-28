// The Sirens (Sea 55). Pure. Owner: Sea.
//
// Where they are: one ring of rocks (./place.ts) in open water, far from home, chosen once for each empire from SPOTS: the first of
// them no column of which she has seen. So a save of any age gets them only in water she has not explored, and no land is changed.
// None left unseen: they have no place on the map (`at` null).
//
// Its bag (`state.content.sirens`): `spot`, the place's id, once chosen: saved, never moved.

import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { ROOM } from './place';

/** Where they may lie, the one wanted most first: open water ROOM about, clear of every place, light, wonder and whirlpool (the test). Ids are saved: add at the end, never change one. */
export const SPOTS: readonly { id: string; x: number; z: number }[] = [
  { id: 'south', x: 440, z: 616 },
  { id: 'north-east', x: 560, z: 244 },
  { id: 'east', x: 692, z: 400 },
  { id: 'west', x: 244, z: 728 },
  { id: 'far-east', x: 796, z: 360 },
  { id: 'far-south', x: 412, z: 808 },
  { id: 'low-south', x: 576, z: 776 },
  { id: 'far-west', x: 100, z: 756 },
  { id: 'corner', x: 944, z: 220 },
];

export interface Sirens {
  /** The middle of their rocks (columns); null: not chosen yet, or no unseen water was left for them. */
  readonly at: Readonly<{ x: number; z: number }> | null;
}

/** Has she seen nothing of the water about (x, z)? */
export function unseenRound(seen: (x: number, z: number) => boolean, x: number, z: number, r: number = ROOM): boolean {
  for (let dz = -r; dz <= r; dz += 2) for (let dx = -r; dx <= r; dx += 2) if (dx * dx + dz * dz <= r * r && seen(x + dx, z + dz)) return false;
  return true;
}

const places = new WeakMap<Ctx, () => Sirens['at']>();
/** (For other rules) The middle of the Sirens' rocks in this empire, or null: they have no place. Whatever else lies in wait keeps well clear of it. */
export const sirensAt = (ctx: Ctx): Sirens['at'] => places.get(ctx)?.() ?? null;

export default defineRules<{ spot: string | null }, Sirens>({
  name: 'sirens',
  read(saved) {
    const spot = saved && typeof saved === 'object' ? (saved as { spot?: unknown }).spot : null;
    return { spot: typeof spot === 'string' && SPOTS.some((s) => s.id === spot) ? spot : null };
  },
  install({ ctx, bag }) {
    let looked = -1;
    const at = (): Sirens['at'] => SPOTS.find((s) => s.id === bag.spot) ?? null;
    places.set(ctx, at);
    return {
      tick() {
        const mask = ctx.lastMask;
        // (Only the whole chart has these waters; what she has seen is gone through again only when it has changed and none was free.)
        if (bag.spot || !mask || mask.size < 1024 || mask.version === looked) return false;
        looked = mask.version;
        const free = SPOTS.find((s) => unseenRound((x, z) => mask.seen(x, z), s.x, s.z));
        if (!free) return false;
        bag.spot = free.id;
        return true;
      },
      api: {
        get at() {
          return at();
        },
      },
    };
  },
});
