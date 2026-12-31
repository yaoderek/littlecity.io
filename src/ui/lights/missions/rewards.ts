// What each mission pays (Home 42; the order: "No mission without a reward shown"). One place: every number is read from the
// rules that pay it (src/empire/lights/sea/pay.ts, the buildings' own rates), never written here. A row that has none is no
// mission and is not listed. Owner: Home.

import { GREAT as GREAT_WORKS, REACH_PAYS } from '@/empire/lights/home/tuning';
import { AREA, at as ofStage, PAY, stageWith, towerPay, waterAt, type Stage } from '@/empire/lights/sea/pay';
import { contentOf } from '@/empire/lights/shared/content';
import greyNavy from '@/life/lights/fighting/foes/grey-navy/grey-navy.rules';
import squadrons from '@/life/lights/fighting/foes/squadrons/squadrons.rules';
import angler from '@/life/lights/fighting/angler/angler.rules';
import sirens from '@/life/lights/sea/sirens/sirens.rules';
import harpooners from '@/life/lights/fighting/harpooners/harpooners.rules';
import townAttack from '@/life/lights/fighting/town-attack/town-attack.rules';
import towers from '@/life/lights/fighting/towers/towers.rules';
import { rewardOf } from '@/life/lights/fighting/wonder-task/wonder-task.show';
import wreckage from '@/life/lights/fighting/wreckage/wreckage.rules';
import type { Reward } from '@/life/lights/frame/mission-card';
import { paint } from '@/life/lights/frame/places';
import areas from '@/life/lights/sea/areas/areas.rules';
import hunts from '@/life/lights/sea/hunts/hunts.rules';
import jobs from '@/life/lights/sea/jobs/jobs.rules';
import shopLines from '@/life/lights/sea/shop/shop.lines';
import treasure from '@/life/lights/sea/treasure/treasure.rules';
import { GREAT } from '@/life/lights/sea/treasure/maps';
import { ownPicture, planPicture } from '@/life/lights/towns/stall/art';
import mood from '@/life/lights/towns/mood/mood.rules';
import deeds from '@/life/lights/towns/ports/deeds.rules';
import stallLines from '@/life/lights/towns/stall/stall.lines';
import stallRules, { type Good } from '@/life/lights/towns/stall/stall.rules';
import { icon } from '../../icons';
import type { ShipKind } from '@/empire/lights-api';
import { towerSite } from '@/world/big/towers';
import type { Empire } from '../api';
import { gearIcon } from '../gear-icons';
import { LIGHT_ID } from '../guide/next-light';
import { NEXT_ID, type OpenStop } from '../guide/todo';
import { shipName } from '../shipyard';
import { kindName } from '../words';
import { pairsFor, traderFor } from '../works/routes-tab';
import lines from './missions.lines';

type Key = Parameters<typeof lines.line>[0];
const item = (picture: string, key: Key): Reward[] => [{ item: picture, name: lines.line(key) }];
const each = (p: { readonly pieces: number; readonly gold: number }): number => p.pieces * p.gold;
/** A ship of hers, as she looks. */
export const shipPicture = (kind: string): string => `<img src="${import.meta.env.BASE_URL}ships/${kind}.webp" alt="" width="96" height="96" decoding="async" draggable="false">`;

/** What her town would earn more a second, with one more town or lighthouse reached. */
function reachGain(e: Empire): number {
  const lit = e.lighthouses().filter((l) => l.state === 'lit').length, towns = e.towns().filter((t) => t.joined).length;
  return (e.rate * REACH_PAYS.each) / (1 + REACH_PAYS.each * (lit + towns));
}

/** The story's own missions. */
const STORY: Readonly<Record<string, (e: Empire) => readonly Reward[]>> = {
  roof: () => item(paint('people'), 'missions.get-people'),
  'house-2': () => item(paint('people'), 'missions.get-people'),
  claim: () => item(icon('house'), 'missions.get-land'),
  stall: (e) => [{ rate: e.paysNext('stall').gold }],
  grow: (e) => [{ rate: e.paysNext('orchard').gold }],
  mend: () => item(paint('ship'), 'missions.get-boat'),
  'set-sail': () => [{ surprise: true }],
  'bring-home': () => [{ surprise: true }],
  'sail-out': () => [{ surprise: true }],
  dock: () => item(paint('port'), 'missions.get-pier'),
  yard: () => item(paint('ship'), 'missions.get-yard'),
  ship: () => [{ item: shipPicture('cog'), name: shipName('cog') }],
  helm: () => [{ surprise: true }],
};

/** What a trader has that is sold nowhere else (their own things, a building's plans), as one word; null: anything else. */
export const rareOf = (g: Good): string | null => (g.kind === 'own' || g.kind === 'plan' ? `${g.kind}-${g.id}` : null);
function traderHas(e: Empire, id: string): Reward[] {
  const [port, what] = id.slice('trader:'.length).split('|'), g = contentOf(e, stallRules)?.goods(port!).find((q) => rareOf(q) === what);
  if (g?.kind === 'own') return [{ item: ownPicture(g.id), name: stallLines.line(`stall.${g.id}`) }];
  return g?.kind === 'plan' ? [{ item: planPicture(g.id), name: stallLines.line('stall.plan', { name: kindName(g.id) }) }] : [];
}

/** (Home 44) Areas she has not found, in water her ships are made for: the least any of them pays. None: nowhere new to go. */
function exploring(e: Empire, far: (at: { x: number; z: number }) => number): Reward[] {
  const a = contentOf(e, areas), most = reachOf(e);
  const pays = !a?.map || !a.homeOpen ? [] : a.map.list.flatMap((q, i) => (a.has(i) || waterAt(far(q)) > most ? [] : [ofStage(AREA, waterAt(far(q)))]));
  return pays.length ? [{ gold: Math.min(...pays) }] : [];
}
const huntPays = (e: Empire, id: string): Reward[] => contentOf(e, hunts)?.on.filter((h) => id === `hunt-${h.k}-${h.n}`).map((h) => ({ gold: h.gold })) ?? [];

/** `far`: columns from her landing's fire, for what pays by its water. */
export function rewardsOf(e: Empire, s: OpenStop, far: (at: { x: number; z: number }) => number): readonly Reward[] {
  const id = s.id.replace(/^show-/, '').replace(/^(jobs-cargo|towers):.*/, '$1'), line = s.line, water = (): Stage => (s.at ? waterAt(far(s.at)) : 1);
  if (line?.gives) return [{ item: line.gives.svg, name: line.gives.text }];
  const own = STORY[id];
  if (own) return own(e);
  if (id.startsWith(LIGHT_ID)) {
    const n = Number(id.slice(LIGHT_ID.length)), light = e.lighthouses().find((l) => l.n === n), gives = light && rewardOf(light.id);
    return gives ? [{ item: gives.svg, name: gives.text }] : [{ rate: reachGain(e) }];
  }
  if (id.startsWith(NEXT_ID)) return [{ item: shipPicture(id.slice(NEXT_ID.length)), name: shipName(id.slice(NEXT_ID.length) as ShipKind) }];
  if (/^town-.*:sorry$/.test(id)) return item(icon('heart'), 'missions.get-peace');
  if (/^town-.*:join$/.test(id)) return [{ rate: reachGain(e) }];
  if (id.startsWith('hunt-')) return huntPays(e, id);
  if (id.startsWith('explore:')) return exploring(e, far);
  if (id.startsWith('wreck-chart-')) return [{ gold: ofStage(AREA, water()) }];
  if (id.startsWith('trader:')) return traderHas(e, id);
  if (id.startsWith('take-')) {
    const gold = contentOf(e, mood)?.pays(id.slice('take-'.length)) ?? 0;
    return [...(gold ? [{ gold }] : []), { rate: reachGain(e) }];
  }
  if (id.startsWith('deed-')) return [{ gold: contentOf(e, deeds)?.pays(id.slice('deed-'.length)) ?? 0 }];
  switch (id) {
    // (Home 46) A ship, and what she earns.
    case 'realm-drydock':
    case 'realm-greatmarket':
      return [{ item: shipPicture('freighter'), name: shipName('freighter') }, { rate: GREAT_WORKS.greatmarket.pays / GREAT_WORKS.greatmarket.trip }];
    case 'realm-great':
      return [{ surprise: true }];
    case 'realm-route': {
      const ship = traderFor(e), best = ship && pairsFor(e, ship.id)[0];
      return best ? [{ rate: best.pays }] : [];
    }
    case 'guard-harbour':
      return item(icon('cannon'), 'missions.get-safe');
    case 'fleet-lesson':
      return item(paint('ship'), 'missions.get-fleet');
    case 'mending':
      return item(icon('mend'), 'missions.get-open');
    case 'race-dock':
      return [{ gold: PAY.races.stacks.prize }];
    case 'jobs-cargo': {
      const c = contentOf(e, jobs)?.cargo;
      return !c ? [] : [{ gold: c.gold }, ...(c.item ? [{ item: gearIcon(c.item), name: shopLines.line(`shop.${c.item}` as Parameters<typeof shopLines.line>[0]) }] : [])];
    }
    case 'jobs-bounty': {
      const b = contentOf(e, jobs)?.bounty;
      return b ? [{ gold: b.gold }] : [];
    }
    case 'treasure': {
      const t = contentOf(e, treasure);
      return !t?.up ? [] : t.up === GREAT ? [{ surprise: true }] : [{ gold: t.holds }, { surprise: true }];
    }
    case 'towers': {
      const t = contentOf(e, towers), place = s.at && t?.all().find((p) => p.x === s.at!.x && p.z === s.at!.z);
      if (!t || !place) return [];
      const pay = towerPay(towerSite(place.id));
      return [{ gold: pay.gold * (t.count().toChest === 1 ? 1 + PAY.towerChest.times : 1) }, { blocks: pay.blocks }];
    }
    case 'red-pair':
      return [{ gold: PAY.pairChest.gold + 2 * each(PAY.foes.brig) }];
    case 'grey-navy': {
      const m = contentOf(e, greyNavy)?.mission();
      return m ? [{ gold: m.frigates > 0 ? m.frigates * each(PAY.foes.frigate) : each(PAY.foes.line) }] : [];
    }
    case 'warships': {
      const q = contentOf(e, squadrons)?.now;
      return q ? [{ gold: q.ships.reduce((n, p) => n + (p.phase === 'sunk' ? 0 : each(PAY.warships[p.kind])), 0) }] : [];
    }
    case 'harpooners': {
      const h = contentOf(e, harpooners)?.hunt;
      return h ? [{ gold: Math.round(h.pirates.reduce((n, p) => n + (p.phase === 'sunk' ? 0 : p.worth * PAY.harpooner), 0)) }] : [];
    }
    case 'harpooners-captive':
      return item(paint('ship'), 'missions.get-back');
    case 'angler':
    case 'angler-bait':
      return [{ gold: contentOf(e, angler)?.pays ?? 0 }];
    case 'sirens': {
      const m = PAY.monsters[contentOf(e, sirens)?.won ? 'sirens' : 'sirensFirst'], at = contentOf(e, sirens)?.at ?? s.at;
      return at ? [{ gold: m.pieces * ofStage(m.gold, water()) }, { surprise: true }] : [];
    }
    case 'kraken':
    case 'serpent': {
      const m = PAY.monsters[id];
      return [{ gold: m.pieces * ofStage(m.gold, water()) }];
    }
    case 'town-attack': {
      const a = contentOf(e, townAttack)?.now;
      if (!a) return [];
      return [{ gold: a.loot ? a.loot.gold : a.ships.reduce((n, p) => n + (p.mode === 'sunk' ? 0 : PAY.attackers[p.kind].gold), 0) }];
    }
    case 'iron-city':
      return [{ gold: each(PAY.wonders.ironStores) + each(PAY.wonders.ironTreasury) }];
    case 'wonder-gold': {
      const at = s.at, w = at && contentOf(e, wreckage)?.afloat.find((p) => p.x === at.x && p.z === at.z);
      return w ? [{ gold: w.gold }] : [];
    }
    default:
      // (What pays by the minute: a shop, a field, one of the five that earn.)
      if (id.startsWith('realm-earner-')) return [{ rate: e.paysNext(id.slice('realm-earner-'.length) as Parameters<Empire['paysNext']>[0]).gold }];
      if (id.startsWith('wonder-task-')) return [{ surprise: true }];
      if (s.pays?.rate) return [{ rate: s.pays.rate }];
      if (s.pays?.makes) return [{ makes: s.pays.makes }];
      return s.pays?.blocks ? [{ blocks: s.pays.blocks }] : [];
  }
}

/** The best ship she sails with, and so the furthest water a mission may send her to. */
export const reachOf = (e: Empire): Stage => stageWith(e.ships());
