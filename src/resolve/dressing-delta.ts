// (Platform 14c) What a dressing changed from the one handed on before it, when all it did was add districts'
// dressings and let others go (./districts.ts, a big map dressed by distance). A view showing `from` adds and
// takes away only these, not the whole world's dressing again. Kept apart so the view reads it without the
// resolver.

import type { DressingPlan } from './plan';

export interface DressingDelta {
  /** The dressing this one follows. */
  from: DressingPlan;
  /** Districts' dressings it adds, each whole as the district dressed it. */
  added: readonly DressingPlan[];
  /** Districts' dressings of `from` it lets go. */
  dropped: readonly DressingPlan[];
}

const deltas = new WeakMap<DressingPlan, DressingDelta>();
export const dressingDelta = (d: DressingPlan): DressingDelta | undefined => deltas.get(d);
export const setDressingDelta = (d: DressingPlan, delta: DressingDelta): void => void deltas.set(d, delta);
