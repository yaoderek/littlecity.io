// The Missions' line for what an island empire opens up (Home 18): her first charter, her first trade route, her first
// great work, in that order, one at a time. Owner: Home.
//
//   charter  a settlement stands with its standard up and none chosen yet; done once any settlement has one
//   route    a cog or a galleon lies free and two harbours have a route to give her; done once one ship has traded
//   great    a great work is offered, its place is on the water, and she can pay its first stage; done once one is begun.
//            Once shown it stays while she spends her gold on something else: it never comes and goes with the count.
//
// A tap on the line does it: the view goes there and its card opens (../index.ts `realmGo`).

import type { Empire } from '../api';
import { contentOf } from '@/empire/lights/shared/content';
import type { GreatKind } from '@/empire/lights/home/realm';
import type { LifeStage } from '@/life/api';
import { standardAt } from '@/life/lights/home/charter/charter.show';
import { greatAt } from '@/life/lights/home/great/great.show';
import routeRaid from '@/life/lights/home/routes/route-raid.rules';
import charterLines from '../works/charter.lines';
import lines from '../works/realm.lines';
import routeLines from '../works/route.lines';
import { pairsFor, traderFor } from '../works/routes-tab';

export const REALM_ID = 'realm-';
export type RealmAct = 'charter' | 'route' | 'great';
export interface RealmStep {
  /** `realm-<act>`. */
  id: string;
  act: RealmAct;
  /** (charter) The settlement. */
  town?: string;
  /** (route) The ship that would sail. */
  ship?: number;
  /** (great) Which, and what its first stage costs. */
  work?: GreatKind;
  gold?: number;
}

type Reads = Pick<Empire, 'realm' | 'ships' | 'gold' | 'blocks' | 'snapshot'>;
/** Where each thing is drawn: null, it is not to be had now. */
export interface RealmPlaces {
  standard(town: string): boolean;
  site(kind: GreatKind): boolean;
}
export const placesOf = (stage: LifeStage): RealmPlaces => ({ standard: (id) => standardAt(stage, id) !== null, site: (k) => greatAt(stage, k) !== null });

export const realmText = (act: RealmAct): string => (act === 'charter' ? charterLines.line('charter.tag') : act === 'route' ? routeLines.line('route.choose') : lines.line('realm.great-begin'));

/** Which of the three are done, by id. */
export function realmDone(e: Pick<Empire, 'realm'>): ReadonlySet<string> {
  const out = new Set<string>();
  if (!e.realm) return out;
  if (e.realm.settlements().some((s) => s.charter !== null)) out.add(`${REALM_ID}charter`);
  // (Called home again it stays done: the raiders' rules remember that she has traded.)
  if (e.realm.routes().length > 0 || contentOf(e as Empire, routeRaid)?.traded) out.add(`${REALM_ID}route`);
  if (e.realm.greats().some((g) => g.stage > 0)) out.add(`${REALM_ID}great`);
  return out;
}

/** The empires the great work has been shown to (it stays, then, short of gold too). */
const shown = new WeakSet<object>();

/** The one that can be done now; null: none. */
export function realmStep(e: Reads, at: LifeStage | RealmPlaces): RealmStep | null {
  if (!e.realm) return null;
  const place = 'site' in at ? at : placesOf(at), done = realmDone(e);
  if (!done.has(`${REALM_ID}charter`)) {
    const town = e.realm.settlements().find((s) => s.charter === null && place.standard(s.id));
    if (town) return { id: `${REALM_ID}charter`, act: 'charter', town: town.id };
  }
  if (!done.has(`${REALM_ID}route`)) {
    const ship = traderFor(e, null);
    if (ship && pairsFor(e, ship.id).length) return { id: `${REALM_ID}route`, act: 'route', ship: ship.id };
  }
  if (!done.has(`${REALM_ID}great`)) {
    const open = e.realm.greats().filter((g) => g.offered && !g.waits && place.site(g.kind)).sort((a, b) => a.price.gold - b.price.gold);
    const g = open.find((x) => e.gold >= x.price.gold && e.blocks >= x.price.blocks) ?? (shown.has(e) ? open[0] : undefined);
    if (g) {
      shown.add(e);
      return { id: `${REALM_ID}great`, act: 'great', work: g.kind, gold: g.price.gold };
    }
  }
  return null;
}
