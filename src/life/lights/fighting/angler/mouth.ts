// (Fighting 50) The Angler's mouth, open and drinking the sea: where it is, for what floats and goes off (her mines: ../../sea/shop/belt).
import type { Ctx } from '@/empire/lights/shared/context';

export interface Mouth {
  /** The mouth among the foes: what goes off in it is dealt to this one. */
  foe: string;
  x: number;
  z: number;
  /** Within this of its middle a thing is swallowed. */
  r: number;
  /** It draws from so far off (columns), at so many a second. */
  reach: number;
  pull: number;
}
const open = new WeakMap<Ctx, Mouth>();
export const openMouth = (ctx: Ctx, m: Mouth | null): void => void (m ? open.set(ctx, m) : open.delete(ctx));
export const mouthOf = (ctx: Ctx): Mouth | null => open.get(ctx) ?? null;
