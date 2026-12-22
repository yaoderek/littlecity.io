// The kraken as the one health bar has it (Fighting 24, ../bar): one bar in segments, an arm each and its head last. Pure.
//
// They drain in order whichever arm she shoots: the first arm she hits takes the first segment, the next one she hits
// the second (an arm not yet hit is whole, so which segment waits for it is never seen). A severed arm's breaks off. Its
// arms all gone, the bar fills again, once, for its head: full is what its head had left then.

import type { BarFoe } from '../bar/bar';
import type { KrakenNow } from './kraken.rules';

export interface KrakenBar {
  /** The kraken it is of (its count). */
  n: number;
  /** Its arms (their `i`) in the order she first hit them. */
  order: number[];
  /** What its head had left as its last arm went, or null: arms still stand. */
  head: number | null;
  /** When it went (seconds of the fight): its segment is seen to break before the bar fills again. */
  at: number;
}

export const krakenBar = (): KrakenBar => ({ n: 0, order: [], head: null, at: 0 });

/** Seconds its empty bar stands once it is driven off. */
const LAST = 1.1;
/** Seconds the last arm's segment has to break off before the bar fills again for the head. */
export const BREAK = 0.8;

export function barOfKraken(st: KrakenBar, k: Readonly<KrakenNow> | null, name: string, headName: string, act: BarFoe['act'] = null): BarFoe | null {
  if (!k || k.ending === 'fled' || (k.ending === 'won' && k.t - k.endAt > LAST)) return null;
  if (st.n !== k.n) [st.n, st.order, st.head, st.at] = [k.n, [], null, 0];
  const gone = (a: KrakenNow['arms'][number]): boolean => a.taken >= k.armOf;
  for (const a of k.arms) if (a.taken > 0 && !st.order.includes(a.i)) st.order.push(a.i);
  const left = Math.max(0, k.head.of - k.head.taken);
  if (st.head === null && k.arms.every(gone)) [st.head, st.at] = [Math.max(1, left), k.t];
  const at = (i: number): number => (st.order.includes(i) ? st.order.indexOf(i) : 100 + i);
  const arms = [...k.arms].sort((a, b) => at(a.i) - at(b.i));
  return {
    id: 'kraken',
    prefix: `kraken-${k.n}-`,
    name,
    x: k.head.x,
    z: k.head.z,
    parts: [
      ...arms.map((a) => ({ id: `arm-${a.i}`, left: Math.max(0, k.armOf - a.taken), of: k.armOf, gone: gone(a) })),
      { id: 'head', left, of: k.head.of, gone: false },
    ],
    last: st.head === null || k.t - st.at < BREAK ? null : { name: headName, left, of: st.head },
    act,
  };
}
