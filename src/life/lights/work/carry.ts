// Every working link carried, visibly (Stage 4, "Sacks at the door"), the pure part. Owner: Work.
//
// The rules measure each chain's link (`links()`): its steps, whether it goes by handcart (`cart`: path or
// plaza all the way, three loads a trip), and the loads a minute made and carried. The town shows it:
//
//   a carrier   one per working link (`carried` > 0), the link's own good in her arms (a sack of grain, a
//               flour sack, a tray of loaves, a basket of apples, the fish on a string, a fleece, herbs,
//               honey), out of the source's door to the next building's, set down, and back; she sets off
//               again when the next load is due (every 60 ÷ `carried` seconds; a cart's three loads every
//               180 ÷ `carried`), at once if the round trip took longer
//   a handcart  on a cart link she pushes a handcart with three loads; idle, it stands by the source's door
//   a stack     `Producer.waiting` loads (0–6) at a source's door (its own good) or a seller's counter (what
//               reaches it), grown and taken one load at a time
//
// Caps: carriers 16 (8 on a phone, 4 at the rough levels), the links nearest the middle of the view first,
// none farther than WAKE columns from it (the crowd's own way of choosing who walks about, src/life/focus.ts).

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { ChainLink, Producer } from '@/empire/lights-api';
import type { Load } from '../../people/errand';

/** What each good is carried as (and stacked as, waiting). */
export const LOAD_OF: Record<ChainLink['good'], Load> = {
  grain: 'sack',
  flour: 'sack',
  loaves: 'tray',
  apples: 'apples',
  fish: 'fishes',
  wool: 'washing',
  herbs: 'basket',
  honey: 'jug',
  ship: 'crate',
};
/** What each good lies as, stacked by a door or on a counter (things that stack: sacks, crates, baskets). */
export const STACK_OF: Record<ChainLink['good'], Load> = {
  grain: 'sack',
  flour: 'sack',
  loaves: 'crate',
  apples: 'basket',
  fish: 'crate',
  wool: 'sack',
  herbs: 'basket',
  honey: 'crate',
  ship: 'crate',
};

/** Columns from the middle of the view past which no carrier walks (the town there sleeps). */
export const WAKE = 48;
/** A handcart's loads a trip (the rules'). */
export const CART_LOADS = 3;
/** Seconds a carrier stands at the far door setting her load down. */
export const SET_DOWN = 0.8;

/** Seconds between two departures on a link: one load (three by cart) each time, at the rules' `carried`. Infinity: none. */
export function departEvery(l: Pick<ChainLink, 'carried' | 'cart'>): number {
  const c = l.carried ?? 0;
  if (!(c > 0)) return Infinity;
  return (60 * (l.cart ? CART_LOADS : 1)) / c;
}

/** The load a carrier has in her arms going out on a link, and coming back. */
export function loadOut(l: Pick<ChainLink, 'good' | 'cart'>): Load {
  return l.cart ? 'cart-3' : LOAD_OF[l.good];
}
export function loadBack(l: Pick<ChainLink, 'cart'>): Load | null {
  return l.cart ? 'cart' : null;
}

/** A link's key (one carrier each). */
export const linkKey = (l: Pick<ChainLink, 'from' | 'to' | 'good'>): string => `${l.from}>${l.to}:${l.good}`;

/** The links that get a carrier: carried at all, awake (within WAKE of the focus), nearest the focus first, at most `cap`. */
export function carriedLinks(links: readonly ChainLink[], focus: { x: number; z: number } | null, cap: number): ChainLink[] {
  const mid = (l: ChainLink): number => (focus ? Math.hypot((keyX(l.fromAt) + keyX(l.toAt)) / 2 - focus.x, (keyZ(l.fromAt) + keyZ(l.toAt)) / 2 - focus.z) : 0);
  return links
    .filter((l) => (l.carried ?? 0) > 0 && l.good !== 'ship' && l.fromAt !== l.toAt)
    .map((l) => [mid(l), l] as const)
    .filter(([d]) => d <= WAKE)
    .sort((a, b) => a[0] - b[0] || (linkKey(a[1]) < linkKey(b[1]) ? -1 : 1))
    .slice(0, Math.max(0, cap))
    .map(([, l]) => l);
}

/** What lies waiting at a producer, and as what: a source's own good at its door, else what reaches a seller. */
export function stackOf(p: Producer, links: readonly ChainLink[]): { n: number; load: Load } | null {
  const n = Math.max(0, Math.min(6, Math.round(p.waiting ?? 0)));
  if (n === 0) return null;
  const out = links.find((l) => l.from === p.key);
  const into = links.find((l) => l.to === p.key);
  const good = (out ?? into)?.good;
  return { n, load: good ? STACK_OF[good] : 'crate' };
}

/** A stack shown changes one load at a time: the next count shown, `step` seconds after the last change. */
export function stackStep(shown: number, want: number): number {
  return shown < want ? shown + 1 : shown > want ? shown - 1 : shown;
}

/** Is a cell within WAKE of the focus (no focus: everywhere is awake)? */
export function awake(c: CellKey, focus: { x: number; z: number } | null): boolean {
  return !focus || Math.hypot(keyX(c) - focus.x, keyZ(c) - focus.z) <= WAKE;
}
