// Trade routes on a ship's card and in the fleet (../dock.ts). Owner: Home.
//
//   free       one plain button: "Send her trading" and what it earns a minute, on the best paid route there is (Home 38)
//   on a route its two harbours, what it pays a minute, "Call her home"
//
// (Home 45) The Trade tab, with its list of every route, and its escorts are gone.
//
// Every number and every rule is the realm's (src/empire/lights/home/realm.ts).

import { inDryDock } from '@/empire/lights/sea/boats';
import { FAR, HOME, portOf, settlementName } from '@/empire/lights/home/realm';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { t } from '@/i18n';
import { el } from '../../dom';
import type { ShipKind } from '@/empire/lights-api';
import type { Empire } from '../api';
import { COIN } from '../count';
import { rateText } from '../words';
import lines from './route.lines';

const BOTH_WAYS = '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M4 1 1 4h14M12 11l3-3H1"/></svg>';

/** A harbour's name: her own landing, a settlement of hers, a town. */
function harbourName(e: Pick<Empire, 'realm'>, towns: readonly { id: string; name: string }[], id: string): string {
  if (id === HOME) return lines.line('route.home');
  // (Home 46) A container ship's two ends.
  if (portOf(id) !== null) return t('Container port');
  if (id === FAR) return lines.line('route.far');
  return towns.find((x) => x.id === id)?.name ?? settlementName(e.realm.settlements(), id);
}
/** Whether this ship may be put on a route from her card at all. */
export const trades = (kind: string): boolean => (SHIPS as Record<string, { trades?: boolean }>)[kind]?.trades === true;

export interface RoutesFrom {
  empire: Empire;
  towns: readonly { id: string; name: string }[];
  /** Something was set: the card is written again. */
  changed(): void;
  track(event: string, props: Record<string, string | number>): void;
}

const pairOf = (o: RoutesFrom, a: string, b: string): HTMLElement =>
  el('span', { class: 'lc-route-pair' }, [el('span', { text: harbourName(o.empire, o.towns, a) }), el('span', { html: BOTH_WAYS, attrs: { style: 'display:inline-flex' } }), el('span', { text: harbourName(o.empire, o.towns, b) })]);
const paysEl = (n: number): HTMLElement => el('span', { class: 'lc-route-pays', html: `${COIN}<span>${rateText(n)}</span>` });

/** The first free ship of hers that trades between harbours (a container ship goes to her port by herself). */
export const traderFor = (e: Pick<Empire, 'ships'>): { id: number; kind: string } | null => e.ships().find((s) => s.state === 'idle' && trades(s.kind) && !inDryDock(s.kind as ShipKind)) ?? null;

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

/** "Call her home", from her route. */
export function recallButton(o: RoutesFrom, ship: number): HTMLElement {
  const b = el('button', { class: 'lc-text-btn', text: t('Call her home'), attrs: { type: 'button', 'data-act': 'recall' } });
  b.addEventListener('click', () => {
    const kind = o.empire.ships().find((s) => s.id === ship)?.kind ?? '';
    if (o.empire.recall(ship)) o.track('empire_ship_recalled', { kind });
    o.changed();
  });
  return b;
}

/**
 * The Ship tab's rows for a ship that trades: on a route, where and what it pays, and "Call her home"; free, one click that sends
 * her on the best; nowhere to go, why.
 */
export function routeRow(o: RoutesFrom, ship: number): HTMLElement {
  const r = o.empire.realm.routes().find((x) => x.ship === ship);
  if (r) return el('div', { class: 'lc-route-list' }, [el('p', { class: 'lc-route-now' }, [pairOf(o, r.from, r.to), paysEl(r.pays)]), el('div', { class: 'lc-find-acts' }, [recallButton(o, ship)])]);
  const send = sendButton(o, ship), kind = o.empire.ships().find((x) => x.id === ship)?.kind;
  return el('div', { class: 'lc-route-list' }, [send ?? el('p', { class: 'lc-deal-line', attrs: { 'data-ui': 'no-route' }, text: lines.line(kind && inDryDock(kind) ? 'route.needs-port' : o.empire.realm.harbours().length < 2 ? 'route.no-harbour' : 'route.full') })]);
}
