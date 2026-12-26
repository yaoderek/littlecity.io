// Trade routes on the ship's card (Home 18, part 2): its Trade tab, ../dock.ts. Owner: Home.
//
//   on now     each route: her ship, its two harbours, what it pays a second; her escort (let go, or one sent with her);
//              "Call her home". Robbed: said, and what it would pay struck through.
//   to choose  every other pair of harbours, the best paid first: one press sends the ship the card is on (or the first
//              free ship that trades).
//   one click  (Home 38) on her Ship tab and in the fleet: "Send her trading", on the best paid of them.
//
// Every number and every rule is the realm's (src/empire/lights/home/realm.ts).

import { HOME, settlementName } from '@/empire/lights/home/realm';
import { ROUTE_RAID } from '@/empire/lights/home/tuning';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { t } from '@/i18n';
import { el } from '../../dom';
import type { Empire } from '../api';
import { COIN } from '../count';
import lines from './route.lines';

const BOTH_WAYS = '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M4 1 1 4h14M12 11l3-3H1"/></svg>';

/** A harbour's name: her own landing, a settlement of hers, a town. */
export function harbourName(e: Pick<Empire, 'realm'>, towns: readonly { id: string; name: string }[], id: string): string {
  if (id === HOME) return lines.line('route.home');
  return towns.find((x) => x.id === id)?.name ?? settlementName(e.realm.settlements(), id);
}
/** Gold a second, as the count says it. */
export const paysText = (n: number): string => `+${n.toFixed(n < 1 ? 2 : 1).replace(/0$/, '').replace(/\.$/, '')}/s`;

/** Whether this ship may be put on a route from her card at all. */
export const trades = (kind: string): boolean => (SHIPS as Record<string, { trades?: boolean }>)[kind]?.trades === true;

export interface RoutesFrom {
  empire: Empire;
  towns: readonly { id: string; name: string }[];
  /** The ship the card is on, or null. */
  on: number | null;
  name(ship: number): string;
  picture(kind: string): string;
  /** Something was set: the tab is written again. */
  changed(): void;
  track(event: string, props: Record<string, string | number>): void;
}

const pairOf = (o: RoutesFrom, a: string, b: string): HTMLElement =>
  el('span', { class: 'lc-route-pair' }, [el('span', { text: harbourName(o.empire, o.towns, a) }), el('span', { html: BOTH_WAYS, attrs: { style: 'display:inline-flex' } }), el('span', { text: harbourName(o.empire, o.towns, b) })]);
const paysEl = (n: number, none = false): HTMLElement => el('span', { class: `lc-route-pays${none ? ' lc-route-none' : ''}`, html: `${COIN}<span>${paysText(n)}</span>` });

/** The ship a route picked now would send: the card's own if she is free, else the first free one that trades. */
export function traderFor(e: Pick<Empire, 'ships'>, on: number | null): { id: number; kind: string } | null {
  const free = e.ships().filter((s) => s.state === 'idle' && trades(s.kind));
  return free.find((s) => s.id === on) ?? free[0] ?? null;
}

/** Pairs of harbours a ship may be sent between now, the best paid first. */
export const pairsFor = (e: Pick<Empire, 'realm'>, ship: number): { from: string; to: string; pays: number }[] => e.realm.ways(ship);

/** (Home 38) One click: she trades between the two harbours that pay her best. Null: she is on a route, or there is nowhere to go. */
export function sendButton(o: RoutesFrom, ship: number, short = false): HTMLElement | null {
  const best = pairsFor(o.empire, ship)[0], kind = o.empire.ships().find((s) => s.id === ship)?.kind;
  if (!best || !kind) return null;
  const b = el('button', { class: `lc-text-btn${short ? '' : ' lc-primary'} lc-route-one`, attrs: { type: 'button', 'data-act': 'send-trading' } }, [el('span', { text: lines.line(short ? 'route.tab' : 'route.trade') }), paysEl(best.pays)]);
  b.addEventListener('click', () => {
    if (o.empire.realm.send(ship, best.from, best.to)) o.track('empire_ship_sent', { kind, pays: best.pays, one: 1 });
    o.changed();
  });
  return b;
}

/** What the tab says now, in one line: written again only when it changes. */
export function routesKey(e: Empire, on: number | null): string {
  return `r|${on}|${JSON.stringify(e.realm.routes().map((r) => [r.ship, r.from, r.to, r.pays, r.escort, r.robbed > 0]))}|${e.ships().map((s) => `${s.id}${s.state}`).join()}|${e.realm.harbours().map((h) => `${h.id}:${h.routes}/${h.most}`).join()}`;
}

export function routeRows(o: RoutesFrom): HTMLElement[] {
  const e = o.empire, out: HTMLElement[] = [];
  const harbours = e.realm.harbours(), routes = e.realm.routes();
  const button = (text: string, act: string, go: () => void): HTMLElement => {
    const b = el('button', { class: 'lc-text-btn', text, attrs: { type: 'button', 'data-act': act } });
    b.addEventListener('click', () => {
      go();
      o.changed();
    });
    return b;
  };
  if (harbours.length < 2 && !routes.length) return [el('p', { class: 'lc-deal-line', attrs: { 'data-ui': 'no-harbour' }, text: lines.line('route.no-harbour') })];
  out.push(el('p', { class: 'lc-deal-line lc-dock-rule', text: lines.line('route.rule', { n: harbours[0]!.most }) }));
  // (The biggest guns first; never the ship the card is on, whom she may mean to send trading.)
  const guns = e.ships().filter((s) => s.state === 'idle' && SHIP_WAR.guns[s.kind] > 0).sort((a, b) => Number(trades(a.kind)) - Number(trades(b.kind)) || SHIP_WAR.guns[b.kind] - SHIP_WAR.guns[a.kind]);
  for (const r of [...routes].sort((a, b) => Number(b.ship === o.on) - Number(a.ship === o.on))) {
    const s = e.ships().find((x) => x.id === r.ship)!;
    const rows: HTMLElement[] = [
      el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-deal-pic', html: o.picture(s.kind) }), el('span', { class: 'lc-ship-name', text: o.name(r.ship) }), paysEl(r.pays, r.robbed > 0)]),
      el('p', { class: 'lc-deal-line' }, [pairOf(o, r.from, r.to)]),
    ];
    if (r.robbed > 0) rows.push(el('p', { class: 'lc-deal-line lc-route-robbed', attrs: { 'data-ui': 'robbed' }, text: lines.line('route.robbed') }));
    if (r.escort !== null) rows.push(el('p', { class: 'lc-deal-line lc-route-guard', attrs: { 'data-ui': 'escorted' }, text: lines.line('route.escorted', { name: o.name(r.escort) }) }));
    const acts: HTMLElement[] = [];
    if (r.escort !== null) acts.push(button(lines.line('route.release', { name: o.name(r.escort) }), 'release', () => void e.realm.escort(r.ship, null)));
    else if (SHIP_WAR.guns[s.kind] < ROUTE_RAID.armed)
      for (const g of guns.slice(0, 2))
        acts.push(button(lines.line('route.escort', { name: o.name(g.id) }), 'escort', () => {
          if (e.realm.escort(r.ship, g.id)) o.track('empire_route_escort', { kind: g.kind });
        }));
    acts.push(button(t('Call her home'), 'recall', () => {
      if (e.recall(r.ship)) o.track('empire_ship_recalled', { kind: s.kind });
    }));
    rows.push(el('div', { class: 'lc-find-acts' }, acts));
    out.push(el('div', { class: 'lc-deal lc-route-on', attrs: { 'data-route': String(r.ship) } }, [el('div', { class: 'lc-deal-words' }, rows)]));
  }
  const ship = traderFor(e, o.on);
  if (!ship) {
    out.push(el('p', { class: 'lc-deal-line lc-dock-rule', attrs: { 'data-ui': 'no-trader' }, text: lines.line('route.no-ship') }));
    return out;
  }
  const pairs = pairsFor(e, ship.id);
  const list = el('div', { class: 'lc-route-list' }, [el('p', { class: 'lc-ship-row', text: pairs.length ? lines.line('route.send', { name: o.name(ship.id) }) : lines.line('route.full') })]);
  // (The best paid few: a world of harbours is a long list.)
  for (const p of pairs.slice(0, 8)) {
    const b = el('button', { class: 'lc-text-btn lc-route-go', attrs: { type: 'button', 'data-act': `send-${p.from}-${p.to}` } }, [pairOf(o, p.from, p.to), paysEl(p.pays)]);
    b.addEventListener('click', () => {
      if (e.realm.send(ship.id, p.from, p.to)) o.track('empire_ship_sent', { kind: ship.kind, pays: p.pays });
      o.changed();
    });
    list.append(b);
  }
  out.push(list);
  return out;
}

/**
 * The Ship tab's rows for a ship that trades: on a route, where and what it pays, and "Call her home"; free, one click that sends
 * her on the best, and the way to the others; nowhere to go, why.
 */
export function routeRow(o: RoutesFrom, ship: number, open: () => void): HTMLElement {
  const r = o.empire.realm.routes().find((x) => x.ship === ship);
  const to = (words: HTMLElement[]): HTMLElement => {
    const b = el('button', { class: 'lc-text-btn lc-route-go', attrs: { type: 'button', 'data-act': 'to-trade' } }, words);
    b.addEventListener('click', open);
    return b;
  };
  if (r) {
    const home = el('button', { class: 'lc-text-btn', text: t('Call her home'), attrs: { type: 'button', 'data-act': 'recall' } });
    home.addEventListener('click', () => {
      const kind = o.empire.ships().find((s) => s.id === ship)?.kind ?? '';
      if (o.empire.recall(ship)) o.track('empire_ship_recalled', { kind });
      o.changed();
    });
    return el('div', { class: 'lc-route-list' }, [to([pairOf(o, r.from, r.to), paysEl(r.pays, r.robbed > 0)]), el('div', { class: 'lc-find-acts' }, [home])]);
  }
  const send = sendButton(o, ship);
  if (!send) return el('div', { class: 'lc-route-list' }, [el('p', { class: 'lc-deal-line', attrs: { 'data-ui': 'no-route' }, text: lines.line(o.empire.realm.harbours().length < 2 ? 'route.no-harbour' : 'route.full') })]);
  return el('div', { class: 'lc-route-list' }, [send, to([el('span', { text: lines.line('route.choose') })])]);
}
