// Chains (design 7.2): goods carried from one producer to the next, and what each link is worth by the
// walk between the two buildings. Owner: Rules. Pure.
//
// The links, each from a source to the nearest takers by walking (a source feeds its three nearest; a
// taker keeps the nearest source of each good):
//
//   grain   wheat field → windmill          flour   windmill → bakery
//   loaves  bakery → stall, inn, shop       fish    fisher's pier → stall, inn
//   apples  orchard → shop, inn, stall      wool    paddock → shop, inn  (a bakery is a shop too)
//   herbs   herb garden → shop, inn, stall  honey   hives → shop, inn, stall
//   ship    quay, port → shop, inn, stall
//
// LAYOUT COUNTS (Stage 4, carrying): a link's share is the loads carried over the loads made (CARRY in
// tuning.ts): full to 12 steps on foot, 0.6 at 24, 0.38 at 40; a walk paved all the way goes by handcart, full
// to about 45; a seller sells a load every 30 s and what else arrives waits (the empire applies that). A walk is counted in
// steps from any place a person stands at one building (outside a door; else beside it) to any at the other.

import { above, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import type { NavGraph } from '@/resolve/plan';
import type { ChainLink, ProducerKind } from '../../lights-api';
import type { Found } from './gold';
import { CARRY, GOOD_VALUE, LINK_TAKERS } from '../tuning';

export type Good = ChainLink['good'];

/** What each source makes and who takes it. */
export const MAKES: Partial<Record<ProducerKind, { good: Good; to: readonly ProducerKind[] }>> = {
  'wheat-field': { good: 'grain', to: ['windmill'] },
  windmill: { good: 'flour', to: ['bakery'] },
  bakery: { good: 'loaves', to: ['stall', 'inn', 'shop'] },
  pier: { good: 'fish', to: ['stall', 'inn'] },
  orchard: { good: 'apples', to: ['shop', 'bakery', 'inn', 'stall'] },
  paddock: { good: 'wool', to: ['shop', 'bakery', 'inn'] },
  'herb-garden': { good: 'herbs', to: ['shop', 'bakery', 'inn', 'stall'] },
  hives: { good: 'honey', to: ['shop', 'bakery', 'inn', 'stall'] },
  quay: { good: 'ship', to: ['shop', 'bakery', 'inn', 'stall'] },
  port: { good: 'ship', to: ['shop', 'bakery', 'inn', 'stall'] },
};
/** The good a made good is made from (loaves need flour to reach the bakery). */
export const MADE_FROM: Partial<Record<Good, Good>> = { loaves: 'flour' };

export interface Link {
  /** Producer keys. */
  from: string;
  to: string;
  good: Good;
  /** Steps walked between the two (CARRY.reach or more is never a link). */
  steps: number;
  /** Loads carried over loads made, at most 1 (before the seller's own limit). */
  share: number;
  /** The walk is path or plaza all the way: carried by handcart. */
  cart: boolean;
  /** Loads a minute made, and carried. */
  made: number;
  carried: number;
}

/** Loads a minute a source makes. */
export const MADE = 60 / CARRY.loadEvery;
/** Loads a minute one carrier takes over a walk of `steps` (three times as many by handcart). */
export function carriedOver(steps: number, cart = false): number {
  const trip = (2 * steps) / CARRY.speed + CARRY.turn;
  return (60 / trip) * (cart ? CARRY.cartLoads : 1);
}
/** How much of what is made a walk of `steps` carries (at most all of it). */
export function shareOf(steps: number, cart = false): number {
  return Math.min(1, carriedOver(steps, cart) / MADE);
}

/** The walking-graph nodes a person stands on to reach a producer: outside its doors, else beside it. */
export function placesOf(p: Pick<Found, 'structure' | 'cells'>, nav: NavGraph): number[] {
  const out = new Set<number>();
  if (p.structure !== null) for (const i of nav.doorsOf.get(p.structure) ?? []) if (nav.doors[i]!.node >= 0) out.add(nav.doors[i]!.node);
  if (out.size > 0) return [...out];
  const near = (c: CellKey) => {
    const n = nav.nodeAt.get(c);
    if (n !== undefined) out.add(n);
  };
  for (const c of p.cells) {
    const up = above(c);
    for (const k of [c, up]) {
      if (k === NO_CELL) continue;
      near(k);
      for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
        const n = neighbor(k, d);
        if (n !== NO_CELL) near(n);
      }
    }
  }
  return [...out];
}

/** Scratch for the bounded walks, kept between calls (sized to the largest graph seen). */
let seenAt = new Int32Array(0);
let depth = new Int32Array(0);
let queue = new Int32Array(0);
let pavedTo = new Uint8Array(0);
let stamp = 0;

/** No producer takes from this node (one shared list: the walks visit thousands of nodes a look). */
const NO_TAKERS: readonly Found[] = [];

/** Every link of a town (whether or not its ends are staffed). `nav` null: no links (no dressing yet). */
export function findLinks(found: readonly Found[], nav: NavGraph | null): Link[] {
  if (!nav || nav.nodes.length === 0) return [];
  const n = nav.nodes.length;
  if (seenAt.length < n) {
    seenAt = new Int32Array(n);
    depth = new Int32Array(n);
    queue = new Int32Array(n);
    pavedTo = new Uint8Array(n);
    stamp = 0;
  }
  const paved = (node: number) => {
    const sf = nav.nodes[node]!.surface;
    return sf === 'path' || sf === 'plaza';
  };
  const places = new Map<string, number[]>();
  const placesFor = (p: Found) => {
    let v = places.get(p.key);
    if (!v) places.set(p.key, (v = placesOf(p, nav)));
    return v;
  };
  // Takers by kind, and which node is a taker's place.
  const takersAt = new Map<number, Found[]>();
  for (const p of found) {
    for (const node of placesFor(p)) {
      let list = takersAt.get(node);
      if (!list) takersAt.set(node, (list = []));
      list.push(p);
    }
  }
  const best = new Map<string, Link>(); // `${to}|${good}` → the nearest source's link
  for (const src of found) {
    const makes = MAKES[src.kind];
    if (!makes) continue;
    const starts = placesFor(src);
    if (starts.length === 0) continue;
    // A walk out from the source, at most CARRY.reach − 1 steps, nearest first; whether the way found is paved all along.
    stamp++;
    let head = 0;
    let tail = 0;
    for (const s of [...starts].sort((a, b) => (paved(b) ? 1 : 0) - (paved(a) ? 1 : 0))) {
      if (seenAt[s] === stamp) continue;
      seenAt[s] = stamp;
      depth[s] = 0;
      pavedTo[s] = paved(s) ? 1 : 0;
      queue[tail++] = s;
    }
    const reached = new Map<string, { p: Found; steps: number; cart: boolean }>();
    while (head < tail) {
      const node = queue[head++]!;
      const d = depth[node]!;
      for (const t of takersAt.get(node) ?? NO_TAKERS) {
        if (t.key === src.key || !makes.to.includes(t.kind) || reached.has(t.key)) continue;
        reached.set(t.key, { p: t, steps: d, cart: pavedTo[node] === 1 });
      }
      if (d + 1 >= CARRY.reach) continue;
      for (let i = nav.linkStart[node]!; i < nav.linkStart[node + 1]!; i++) {
        const l = nav.links[nav.linkOf[i]!]!;
        const o = l.a === node ? l.b : l.a;
        if (seenAt[o] === stamp) {
          // Another shortest way in: paved if any of them is.
          if (depth[o] === d + 1 && pavedTo[node] === 1 && paved(o)) pavedTo[o] = 1;
          continue;
        }
        seenAt[o] = stamp;
        depth[o] = d + 1;
        pavedTo[o] = pavedTo[node] === 1 && paved(o) ? 1 : 0;
        queue[tail++] = o;
      }
    }
    // A second walk on paths and plazas only: a handcart's way, if there is one, may be a little longer.
    const byCart = new Map<string, number>();
    stamp++;
    head = 0;
    tail = 0;
    for (const s0 of starts) {
      if (!paved(s0) || seenAt[s0] === stamp) continue;
      seenAt[s0] = stamp;
      depth[s0] = 0;
      queue[tail++] = s0;
    }
    while (head < tail) {
      const node = queue[head++]!;
      const d = depth[node]!;
      for (const t of takersAt.get(node) ?? NO_TAKERS) if (reached.has(t.key) && !byCart.has(t.key)) byCart.set(t.key, d);
      if (d + 1 >= CARRY.reach) continue;
      for (let i = nav.linkStart[node]!; i < nav.linkStart[node + 1]!; i++) {
        const l = nav.links[nav.linkOf[i]!]!;
        const o = l.a === node ? l.b : l.a;
        if (seenAt[o] === stamp || !paved(o)) continue;
        seenAt[o] = stamp;
        depth[o] = d + 1;
        queue[tail++] = o;
      }
    }
    for (const r of reached.values()) {
      const c = byCart.get(r.p.key);
      if (c !== undefined && !r.cart && shareOf(c, true) >= shareOf(r.steps)) {
        r.steps = c;
        r.cart = true;
      }
    }
    // The nearest takers (insertion order is nearest first).
    let fed = 0;
    for (const { p, steps, cart } of reached.values()) {
      if (fed >= LINK_TAKERS) break;
      fed++;
      const k = `${p.key}|${makes.good}`;
      const was = best.get(k);
      if (!was || steps < was.steps || (steps === was.steps && src.key < was.from)) best.set(k, { from: src.key, to: p.key, good: makes.good, steps, cart, share: shareOf(steps, cart), made: MADE, carried: Math.min(MADE, carriedOver(steps, cart)) });
    }
  }
  return [...best.values()].sort((a, b) => (a.to < b.to ? -1 : a.to > b.to ? 1 : a.good < b.good ? -1 : a.good > b.good ? 1 : 0));
}

/** The worth of a good arriving (design 7.2: grain 1, flour 1.5, loaves at a stall 4, …), in chain units. */
export const valueOf = (g: Good): number => GOOD_VALUE[g];
