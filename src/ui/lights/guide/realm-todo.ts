// The Missions' line for what an island empire opens up (Home 18): her first trade route, her first building on
// her harbour's water, in that order, one at a time. Owner: Home.
//
//   earner   (Home 38) one of the five that earn is on the build bar, none of it stands, and she has its price; the first of them
//            first; done once it stands
//   route    a ship that trades lies free and two harbours have a route to give her; done once one ship has traded
//   great    one is on the build bar and she has its price; done once one stands. Once shown it stays while she spends her
//            gold on something else: it never comes and goes with the count.
//
// A tap on the line does it: the view goes there and its card opens, or the piece is in her hand (../index.ts `realmGo`).

import type { Empire } from '../api';
import { EARNER_KINDS, GREAT_KINDS, isEarner, type EarnerKind, type GreatKind } from '@/core/whole';
import lines from '../works/realm.lines';
import routeLines from '../works/route.lines';
import { pairsFor, traderFor } from '../works/routes-tab';

export const REALM_ID = 'realm-';
export type RealmAct = 'route' | 'great';
export interface RealmStep {
  /** `realm-<act>`; an earner's `realm-earner-<kind>`. */
  id: string;
  act: RealmAct | 'earner';
  /** (route) The ship that would sail. */
  ship?: number;
  /** (great, earner) Which, and its price. */
  work?: GreatKind | EarnerKind;
  gold?: number;
}

type Reads = Pick<Empire, 'realm' | 'ships' | 'gold' | 'blocks' | 'snapshot' | 'specials' | 'worksOffered' | 'producers'>;
export const realmText = (act: RealmAct): string => (act === 'route' ? routeLines.line('route.trade') : lines.line('realm.great-begin'));

/** Which are done, by id. */
export function realmDone(e: Pick<Empire, 'realm' | 'producers'>): ReadonlySet<string> {
  const out = new Set<string>();
  if (!e.realm) return out;
  if (e.realm.traded) out.add(`${REALM_ID}route`);
  if (GREAT_KINDS.some((k) => e.realm.count(k) > 0)) out.add(`${REALM_ID}great`);
  for (const p of e.producers()) if (isEarner(p.kind)) out.add(`${REALM_ID}earner-${p.kind}`);
  return out;
}

/** The empires the great work has been shown to (it stays, then, short of gold too). */
const shown = new WeakSet<object>();
/** And the earners, by empire. */
const told = new WeakMap<object, Set<EarnerKind>>();

/** The one that can be done now; null: none. */
export function realmStep(e: Reads): RealmStep | null {
  if (!e.realm) return null;
  const done = realmDone(e);
  const offered = e.worksOffered(), earner = EARNER_KINDS.find((k) => offered.includes(k) && !done.has(`${REALM_ID}earner-${k}`));
  if (earner) {
    const price = e.specials().find((s) => s.piece === earner)?.price ?? Infinity, was = told.get(e) ?? new Set();
    if (e.gold >= price || was.has(earner)) {
      told.set(e, was.add(earner));
      return { id: `${REALM_ID}earner-${earner}`, act: 'earner', work: earner, gold: price };
    }
  }
  if (!done.has(`${REALM_ID}route`)) {
    const ship = traderFor(e);
    if (ship && pairsFor(e, ship.id).length) return { id: `${REALM_ID}route`, act: 'route', ship: ship.id };
  }
  if (!done.has(`${REALM_ID}great`)) {
    const offers = e.specials(), open = offered.filter((k): k is GreatKind => (GREAT_KINDS as readonly string[]).includes(k)).map((kind) => ({ kind, price: offers.find((s) => s.piece === kind)?.price ?? Infinity })).sort((a, b) => a.price - b.price);
    const g = open[0] && (e.gold >= open[0].price || shown.has(e)) ? open[0] : undefined;
    if (g) {
      shown.add(e);
      return { id: `${REALM_ID}great`, act: 'great', work: g.kind, gold: g.price };
    }
  }
  return null;
}
