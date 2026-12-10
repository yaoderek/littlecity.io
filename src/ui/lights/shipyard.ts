// The shipyard's menu and a ship's card (design 12; CONTRACTS Stage 4). Owner: Ships.
//
//   the shipyard's card   a tap on a shipyard: what its slip can build, a row each: a small drawn picture of the
//                         ship, one line of what she is for, her price and minutes, one button. A ship too big for
//                         the slip is greyed with why ("Needs a slip of 8"). Short of gold: the price shakes.
//                         While one is on the slip the card shows her and a thin bar (eased, never a number).
//   a ship's card         a tap on a ship of the player's lying idle: a cog or a galleon offers "Trade with <town>"
//                         for each friendly town without a route; on her route, whom she trades with and "Call her
//                         home"; a skiff, "Take the helm".
//
// One card at a time, the trader's card's manner and sizes (src/ui/lights/towns.ts), beside what it is about.
// Nothing here decides anything: prices, slips and routes are the rules'; the yard and the ships are drawn by the
// town (src/life/lights/ships).
//
//   ┌──────────────────────────┐
//   │ Shipyard               ✕ │
//   │ [⛵] Skiff  150 gold·2 min│
//   │      Scouts near home    │
//   │      [Build]             │
//   │ [⛵] Cog    600 gold·4 min│
//   │ …                        │
//   └──────────────────────────┘

import type { Vec3 } from '@/core/mat4';
import { SHIPS } from '@/empire/lights/tuning';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import { cardBandIn } from './bounds';
import type { Empire, Ship, ShipKind, TownState, Yard } from './api';
import './shipyard.css';

/** What the shell hands the shipyard's card (src/app/main.ts, from src/life/lights/ships/start.ts). */
export interface ShipyardSource {
  /** Over the yard's slip (the card stands beside it), or null. */
  yardTop(key: string): { x: number; y: number; z: number } | null;
  /** A ship's masthead where she is drawn, or null. */
  shipTop(id: number): { x: number; y: number; z: number } | null;
  /** How many cells long the yard's slip is as it is drawn, or null (the rules' `slip` then). */
  slip?(key: string): number | null;
  /** The world's survivor towns (their names). */
  towns: readonly { id: string; name: string }[];
  /** Take a skiff's helm. Absent: her card does not offer it. */
  helm?(id: number): boolean;
}

export interface ShipyardUi {
  readonly el: HTMLElement;
  /** What is open: `yard:<key>`, `ship:<id>`, or null. */
  readonly open: string | null;
  openYard(key: string): boolean;
  openShip(id: number): boolean;
  close(): boolean;
  /** Once a frame (`map`: the view is the map: the card closes). */
  frame(map: boolean): void;
  debug(): { open: string | null; rows: string[] };
  dispose(): void;
}

const INK = 'stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
const HULL = '#a9784a';
const CLOTH = '#efe7d6';

/** A small drawn picture of each ship, 32 × 24: her hull on a line of water, her masts and sails. */
const ART: Record<ShipKind, string> = {
  skiff:
    `<path d="M3 21c4 1.2 22 1.2 26 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M8 16h16l-2.5 4h-11z" fill="${HULL}" ${INK}/><path d="M16 16V5" fill="none" ${INK}/>` +
    `<path d="M16.6 6c3 2 4.5 5 4.5 8.5h-4.5z" fill="${CLOTH}" ${INK}/>`,
  cog:
    `<path d="M2 21.5c5 1.2 23 1.2 28 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M5 14h22l-3 6.5H8z" fill="${HULL}" ${INK}/><path d="M5 14v-2.5h4V14M23 14v-2h4v2" fill="${HULL}" ${INK}/>` +
    `<path d="M16 14V2.5" fill="none" ${INK}/><path d="M10.5 4h11c.6 3 .6 5.5 0 8h-11c-.6-2.5-.6-5 0-8z" fill="${CLOTH}" ${INK}/>`,
  galleon:
    `<path d="M1 21.5c6 1.3 24 1.3 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M3 14h26l-3.5 6.5h-19z" fill="${HULL}" ${INK}/><path d="M22 14v-3h6.5l-1 3" fill="${HULL}" ${INK}/>` +
    `<path d="M9 14V5M16 14V2M22.5 11V5" fill="none" ${INK}/>` +
    `<path d="M6 6h6c.4 2 .4 4 0 6H6c-.4-2-.4-4 0-6zM12.5 3.5h7c.4 2.3.4 4.6 0 7h-7c-.4-2.4-.4-4.7 0-7zM20 6h5c.3 1.7.3 3.3 0 4.5h-5c-.3-1.2-.3-2.8 0-4.5z" fill="${CLOTH}" ${INK}/>`,
};

/** A ship's picture for a card's row. */
export function shipPicture(kind: ShipKind): string {
  return `<svg class="lc-ship-pic" viewBox="0 0 32 24" aria-hidden="true" focusable="false">${ART[kind]}</svg>`;
}

/** A ship's name as the cards write it. */
export function shipName(kind: ShipKind): string {
  return kind === 'skiff' ? t('Skiff') : kind === 'cog' ? t('Cog') : t('Galleon');
}

/** What each ship is for, in one line. */
export function shipFor(kind: ShipKind): string {
  return kind === 'skiff' ? t('Scouts near home') : kind === 'cog' ? t('Trades with a friendly town') : t('Long trade and war');
}

/** The slipways a ship needs (the rules' tuning). */
export function slipFor(kind: ShipKind): number {
  return SHIPS[kind].slip;
}

/** What a yard's card lists: each offer, whether the slip takes her (else how many slipways she needs), and whether the gold is short. */
export function offersOf(y: Pick<Yard, 'slip' | 'offers'>, gold: number): { kind: ShipKind; price: number; minutes: number; fits: boolean; need: number; short: boolean }[] {
  return y.offers.map((x) => ({ kind: x.kind, price: x.price, minutes: x.minutes, fits: y.slip >= slipFor(x.kind), need: slipFor(x.kind), short: gold < x.price }));
}

/** What a ship's card offers: the helm (a skiff), her route and "Call her home", or the friendly towns she may trade with. */
export type ShipOffer = { kind: 'helm' } | { kind: 'trading'; town: string } | { kind: 'towns'; towns: string[] } | { kind: 'none' };
export function shipOffer(s: Pick<Ship, 'kind' | 'state' | 'route'>, towns: readonly Pick<TownState, 'id' | 'met' | 'stance'>[], ships: readonly Pick<Ship, 'state' | 'route'>[]): ShipOffer {
  if (s.kind === 'skiff') return { kind: 'helm' };
  if (s.state === 'route' && s.route) return { kind: 'trading', town: s.route };
  const taken = new Set(ships.filter((x) => x.state === 'route' && x.route).map((x) => x.route!));
  const free = towns.filter((x) => x.stance === 'friendly' && x.met && !taken.has(x.id)).map((x) => x.id);
  return free.length ? { kind: 'towns', towns: free } : { kind: 'none' };
}

export function createShipyardUi(o: {
  empire: () => Empire;
  source: ShipyardSource;
  worldToScreen(p: Vec3): readonly [number, number];
  /** A short line by the pointer (the interface's). */
  say(line: string, x: number, y: number): void;
  /** Not enough gold: the count shakes. */
  short?(): void;
  /** Something was done (analytics). */
  track?(event: string, props: Record<string, string | number>): void;
}): ShipyardUi {
  // (Kept on screen at the helm: a ship's card opens there too.)
  const root = el('div', { class: 'lc-survivors lc-shipyard', attrs: { 'data-ui': 'shipyard-ui', 'data-ui-keep': '' } });
  const title = el('strong', { class: 'lc-town-title' });
  const body = el('div', { class: 'lc-lights-card-body' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-yard-card', attrs: { 'data-ui': 'yard-card', role: 'dialog', hidden: '' } }, [
    title,
    body,
    iconButton('close', t('Close'), { class: 'lc-welcome-close', on: { click: () => api.close() } }),
  ]);
  root.append(card);
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && api.close()) e.stopPropagation();
  };
  window.addEventListener('keydown', onKey);

  let open: string | null = null;
  let key = '';
  /** The bar of the ship on the slip while the card is open, and the share last shown. */
  let bar: HTMLElement | null = null;
  let barShown = -1;

  const shake = (b: HTMLElement): void => {
    b.classList.remove('lc-shake');
    void b.offsetWidth;
    b.classList.add('lc-shake');
  };
  const yardOf = (k: string): Yard | null => o.empire().yards().find((y) => y.key === k) ?? null;
  const shipOf = (id: number): Ship | null => o.empire().ships().find((s) => s.id === id) ?? null;
  /** The slip as the yard is drawn (its ways' cells), else the rules' count. */
  const slipOf = (y: Yard): number => o.source.slip?.(y.key) ?? y.slip;
  const townName = (id: string): string => o.source.towns.find((x) => x.id === id)?.name ?? id;

  // ── the shipyard's card ──────────────────────────────────────────────
  const offerRow = (y: Yard, offer: ReturnType<typeof offersOf>[number]): HTMLElement => {
    const { need, fits } = offer;
    const price = el('span', { class: 'lc-ship-price', attrs: { 'data-ui': `price-${offer.kind}` }, text: t('{gold} gold · {n} min', { gold: offer.price.toLocaleString(), n: offer.minutes }) });
    const head = el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-deal-pic', html: shipPicture(offer.kind) }), el('span', { class: 'lc-ship-name', text: shipName(offer.kind) }), price]);
    // What she is for, and her one button beside it (or why the slip cannot take her).
    const foot = el('p', { class: 'lc-ship-foot' }, [el('span', { class: 'lc-deal-line', text: shipFor(offer.kind) })]);
    if (!fits) foot.append(el('span', { class: 'lc-ship-why', attrs: { 'data-ui': `why-${offer.kind}` }, text: t('Needs a slip of {n}', { n: need }) }));
    else {
      const b = el('button', { class: 'lc-text-btn lc-ship-build', text: t('Build'), attrs: { type: 'button', 'data-ui': `build-${offer.kind}`, ...(offer.short ? { 'aria-disabled': 'true' } : {}) } });
      b.addEventListener('click', (ev) => build(y.key, offer.kind, offer.price, price, ev));
      foot.append(b);
    }
    const words = el('div', { class: 'lc-deal-words' }, [head, foot]);
    return el('div', { class: `lc-deal lc-ship-offer${fits ? '' : ' lc-ship-too-big'}`, attrs: { 'data-offer': offer.kind } }, [words]);
  };
  const build = (yardKey: string, kind: ShipKind, gold: number, price: HTMLElement, ev: MouseEvent): void => {
    const e = o.empire();
    if (e.gold < gold) {
      shake(price);
      o.short?.();
      return o.say(t('Not enough gold'), ev.clientX, ev.clientY);
    }
    if (!e.buildShip(yardKey, kind)) {
      shake(price);
      return;
    }
    o.track?.('empire_ship_ordered', { kind, gold });
    key = '';
    fillYard(yardKey);
  };
  const fillYard = (k: string): void => {
    const y = yardOf(k);
    if (!y) return void api.close();
    const e = o.empire();
    const on = y.building !== null ? shipOf(y.building) : null;
    const st = `y|${k}|${slipOf(y)}|${on ? `${on.id}:${on.kind}` : '-'}|${y.offers.map((x) => `${x.kind}${x.price}${e.gold >= x.price}`).join(',')}`;
    if (st === key) return;
    key = st;
    card.dataset.yard = k;
    title.replaceChildren(el('span', { text: t('Shipyard') }));
    if (on) {
      bar = el('span', { class: 'lc-trader-stay lc-ship-bar', attrs: { 'data-ui': 'slip-bar', role: 'presentation' } }, [el('i')]);
      barShown = -1;
      const head = el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-deal-pic', html: shipPicture(on.kind) }), el('span', { class: 'lc-ship-name', text: t('On the slip: {ship}', { ship: shipName(on.kind) }) })]);
      body.replaceChildren(el('div', { class: 'lc-deal lc-ship-building', attrs: { 'data-ui': 'on-slip' } }, [el('div', { class: 'lc-deal-words' }, [head, el('p', { class: 'lc-deal-line', text: shipFor(on.kind) }), bar])]));
      drain(on.progress);
      return;
    }
    bar = null;
    body.replaceChildren(...offersOf({ slip: slipOf(y), offers: y.offers }, e.gold).map((x) => offerRow(y, x)));
  };
  /** The ship on the slip: the bar's width, eased between whole steps. */
  const drain = (progress: number): void => {
    if (!bar) return;
    const step = Math.round(Math.max(0, Math.min(1, progress)) * 200);
    if (step === barShown) return;
    barShown = step;
    (bar.firstChild as HTMLElement).style.width = `${(step / 2).toFixed(1)}%`;
  };

  // ── a ship's card ────────────────────────────────────────────────────
  const fillShip = (id: number): void => {
    const e = o.empire();
    const s = shipOf(id);
    if (!s || s.state === 'building') return void api.close();
    const offer = shipOffer(s, e.towns(), e.ships());
    const st = `s|${id}|${s.state}|${JSON.stringify(offer)}`;
    if (st === key) return;
    key = st;
    card.dataset.ship = String(id);
    title.replaceChildren(el('span', { class: 'lc-deal-pic', html: shipPicture(s.kind) }), el('span', { text: shipName(s.kind) }));
    const rows: HTMLElement[] = [];
    if (offer.kind === 'helm') {
      rows.push(el('p', { class: 'lc-deal-line', text: shipFor('skiff') }));
      if (o.source.helm) {
        const b = el('button', { class: 'lc-text-btn lc-primary', text: t('Take the helm'), attrs: { type: 'button', 'data-act': 'helm' } });
        b.addEventListener('click', () => {
          if (o.source.helm!(id)) api.close();
        });
        rows.push(el('div', { class: 'lc-find-acts' }, [b]));
      }
    } else if (offer.kind === 'trading') {
      rows.push(el('p', { class: 'lc-ship-trading', attrs: { 'data-ui': 'trading' }, text: t('Trading with {town}', { town: townName(offer.town) }) }));
      const b = el('button', { class: 'lc-text-btn', text: t('Call her home'), attrs: { type: 'button', 'data-act': 'recall' } });
      b.addEventListener('click', () => {
        if (o.empire().recall(id)) o.track?.('empire_ship_recalled', { kind: s.kind });
        key = '';
        fillShip(id);
      });
      rows.push(el('div', { class: 'lc-find-acts' }, [b]));
    } else if (offer.kind === 'none') {
      rows.push(el('p', { class: 'lc-lights-none', attrs: { 'data-ui': 'no-town' }, text: t('No friendly town to trade with yet') }));
    } else {
      const acts = el('div', { class: 'lc-find-acts lc-ship-towns' });
      for (const town of offer.towns) {
        const b = el('button', { class: 'lc-text-btn lc-deal-btn', text: t('Trade with {town}', { town: townName(town) }), attrs: { type: 'button', 'data-act': `trade-${town}` } });
        b.addEventListener('click', (ev) => {
          if (o.empire().sendTrader(id, town)) {
            o.track?.('empire_ship_sent', { kind: s.kind, town });
            return void api.close();
          }
          shake(b);
          o.say(t('She cannot trade there now'), ev.clientX, ev.clientY);
        });
        acts.append(b);
      }
      rows.push(acts);
    }
    body.replaceChildren(...rows);
  };

  // ── where the card stands (the trader's card's placing) ──────────────
  const anchor = (): { x: number; y: number; z: number } | null => {
    if (!open) return null;
    const [kind, id] = [open.slice(0, open.indexOf(':')), open.slice(open.indexOf(':') + 1)];
    return kind === 'yard' ? o.source.yardTop(id) : o.source.shipTop(Number(id));
  };
  const place = (): void => {
    const at = anchor();
    if (!at) {
      card.classList.remove('lc-trade-card-beside');
      card.style.transform = '';
      return;
    }
    card.classList.add('lc-trade-card-beside');
    const [x, y] = o.worldToScreen([at.x, at.y, at.z]);
    const off = 48;
    const W = root.clientWidth || window.innerWidth;
    const w = card.offsetWidth || 264, h = card.offsetHeight || 160;
    // Never over the tray, and at the helm clear of the Leave button and the hint line (./bounds.ts).
    const { ceiling, floor } = cardBandIn(root);
    let left: number, top: number;
    if (x + off + w <= W - 10 || x - off - w >= 10) {
      left = x + off + w <= W - 10 ? x + off : x - off - w;
      top = Math.min(Math.max(ceiling, y - h / 2), floor - h);
    } else {
      left = Math.min(Math.max(10, x - w / 2), W - w - 10);
      top = y + off + h <= floor ? y + off : Math.max(ceiling, y - off - h);
    }
    card.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };

  const show = (what: string): void => {
    open = what;
    key = '';
    card.hidden = false;
    card.dataset.kind = what.startsWith('yard') ? 'yard' : 'ship';
    delete card.dataset.yard;
    delete card.dataset.ship;
    if (what.startsWith('yard:')) fillYard(what.slice(5));
    else fillShip(Number(what.slice(5)));
    if (open) place();
  };

  const api: ShipyardUi = {
    el: root,
    get open() {
      return open;
    },
    openYard(k) {
      if (!yardOf(k)) return false;
      show(`yard:${k}`);
      return true;
    },
    openShip(id) {
      const s = shipOf(id);
      if (!s || s.state === 'building') return false;
      show(`ship:${id}`);
      return true;
    },
    close() {
      if (!open) return false;
      open = null;
      bar = null;
      card.hidden = true;
      return true;
    },
    frame(map) {
      if (!open) return;
      // One card at a time: another of the interface's cards opened, or the map: this one closes.
      if (map || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-yard-card)')) return void api.close();
      if (open.startsWith('yard:')) {
        const k = open.slice(5);
        fillYard(k);
        const y = yardOf(k);
        const on = y?.building !== null && y?.building !== undefined ? shipOf(y.building) : null;
        if (on) drain(on.progress);
      } else fillShip(Number(open.slice(5)));
      if (open) place();
    },
    debug() {
      return { open, rows: [...card.querySelectorAll('.lc-deal, .lc-find-acts, p')].map((d) => d.textContent ?? '') };
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
      root.remove();
    },
  };
  return api;
}
