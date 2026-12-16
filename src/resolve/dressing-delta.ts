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

// (Platform 21) `from` is held weakly. Held as it was, every dressing kept the one before it alive, and that one the one
// before it: the whole history of the world's joined dressings (each with its joined walking graph, the biggest thing in
// the page's heap once the land grew) stayed in memory for as long as she played. A view that still shows `from` holds
// it, so the check it makes (`delta.from === shown`) is the same; a `from` nobody shows any more is no use to anyone.
interface Kept {
  from: WeakRef<DressingPlan>;
  added: readonly DressingPlan[];
  dropped: readonly DressingPlan[];
}
const deltas = new WeakMap<DressingPlan, Kept>();
/** What `d` changed from the dressing before it, while that one is still alive somewhere (a view showing it). */
export const dressingDelta = (d: DressingPlan): DressingDelta | undefined => {
  const k = deltas.get(d);
  const from = k?.from.deref();
  return k && from ? { from, added: k.added, dropped: k.dropped } : undefined;
};
export const setDressingDelta = (d: DressingPlan, delta: DressingDelta): void =>
  void deltas.set(d, { from: new WeakRef(delta.from), added: delta.added, dropped: delta.dropped });
