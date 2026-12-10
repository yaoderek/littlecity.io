// Chapter 4's survivor towns as the interface shows them (CONTRACTS Stage 3; design 10). Owner: Interface.
//
//   the trader's card   a tap on the bubble over her boat (the Towns owner's, `openTrader`): whose trader
//                       she is (the town's name and banner), her two deals as two rows (a picture, a line,
//                       one button; a deal done shows as done), and how long she stays as a small mark
//                       draining away. Closing it leaves her bubble.
//   a town's card       a tap on a met town (in the world, or on the map): its name and banner, its stance in
//                       a word and its standing as five pips, what it makes and wants (two small pictures),
//                       when its trader next comes, "Give 50 gold" and "Sail there".
//   smoke               an unmet town's smoke on the map opens nothing: one line, "Smoke. Someone lives there."
//
// One card at a time, the welcome card's size and type, beside what it is about. Nothing here decides
// anything: standing, deals and gifts are the rules'; the crates carried and her boat are the Towns owner's.
//
//   ┌──────────────────────────┐
//   │ ▶ Thornwick's trader   ✕ │
//   │ [▦] 27 gold a block      │
//   │     [Buy 15 blocks: 400…]│
//   │ [🐟] Catch it yourself    │
//   │     [Sell a load of fish…│
//   │ ▔▔▔▔▔▔▔▔▔░░░░░░          │   how long she stays, draining
//   └──────────────────────────┘

import type { Vec3 } from '@/core/mat4';
import { TRADE } from '@/empire/lights/tuning';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import type { Deal, Empire, Town, TownState } from './api';
import { bannerPicture, goodPicture } from './goods';
import { dealButton, dealLine, goodName, pipsOf, stanceWord, traderWhen } from './words';

/** What the shell hands the interface of the survivor towns (src/app/main.ts, from the Towns owner's). */
export interface TownsSource {
  /** The world plan's towns (`WorldPlan.towns`). */
  readonly list: readonly Town[];
  /** A town's own colour (at its banner's hoist). */
  colour(id: string): string;
  /** Does deal `index` of the trader here and plays it (crates, blocks carried). Absent: the rules' `deal`. */
  deal?(index: number): ReturnType<Empire['deal']>;
  /** The unmet towns' smoke on the map (chapter 4 begun). Absent: every unmet town smokes from chapter 4. */
  smoke?(): readonly { x: number; z: number }[];
  /** Take the helm and sail toward a town (the Voyage owner's). Absent: the card does not offer it. */
  sail?(town: Town): void;
  /** The top of her mast where she lies (her card stands beside it), or null. */
  traderTop?(): { x: number; y: number; z: number } | null;
}

/** The gift a town's card gives. */
export const GIFT = 50;
/** On the map, a tap this near a town's middle (px) is on it, or its own light's edge if that is further. */
const TAP_PX = 30;
/** In the town, a tap this near a met town's middle (columns) opens its card. */
const TAP_COLUMNS = 10;

/**
 * What a tap on the flat map at canvas pixels (x, y) is on: a met town (within TAP_PX of its middle, or inside
 * its own light as drawn), else an unmet town's smoke (within TAP_PX), else nothing. `project` gives a column's
 * place on the canvas and how many pixels `columns` columns are there.
 */
export function chartPick(
  o: {
    list: readonly Town[];
    states: readonly TownState[];
    smoke: readonly { x: number; z: number }[];
    project(x: number, z: number, columns: number): { sx: number; sy: number; r: number };
  },
  x: number,
  y: number,
): { town: string } | { smoke: true } | null {
  let best: { id: string; d: number } | null = null;
  for (const town of o.list) {
    if (!o.states.find((s) => s.id === town.id)?.met) continue;
    const p = o.project(town.x, town.z, 12);
    const d = Math.hypot(p.sx - x, p.sy - y);
    if (d <= Math.max(TAP_PX, p.r) && (!best || d < best.d)) best = { id: town.id, d };
  }
  if (best) return { town: best.id };
  for (const s of o.smoke) {
    const p = o.project(s.x, s.z, 0);
    if (Math.hypot(p.sx - x, p.sy - y) <= TAP_PX) return { smoke: true };
  }
  return null;
}

/** The met town whose middle is within TAP_COLUMNS of a tap in the world at (x, z), or null. */
export function metTownNear(list: readonly Town[], states: readonly TownState[], x: number, z: number): string | null {
  let best: { id: string; d: number } | null = null;
  for (const town of list) {
    if (!states.find((s) => s.id === town.id)?.met) continue;
    const d = Math.hypot(town.x - x, town.z - z);
    if (d <= TAP_COLUMNS && (!best || d < best.d)) best = { id: town.id, d };
  }
  return best?.id ?? null;
}

export interface TownsUi {
  readonly el: HTMLElement;
  /** What is open: 'trader', a town's id, or null. */
  readonly open: string | null;
  /** The bubble over her was tapped (the Towns owner's `openTrader`). False: she is not here. */
  openTrader(): boolean;
  /** Opens a met town's card. False: no such town, or not met. */
  openTown(id: string): boolean;
  /** A tap on the flat map at canvas pixels: a met town opens its card; an unmet town's smoke says its line. */
  chartTap(x: number, y: number): boolean;
  /** A tap in the town that landed at (x, z) columns: a met town there opens its card. */
  tapAt(x: number, z: number): boolean;
  close(): boolean;
  /** Once a frame. */
  frame(map: boolean): void;
  debug(): { open: string | null; deals: string[]; stay: number | null };
  dispose(): void;
}

export function createTownsUi(o: {
  empire: () => Empire;
  source: TownsSource;
  worldToScreen(p: Vec3): readonly [number, number];
  /** A short line by the pointer (the interface's). */
  say(line: string, x: number, y: number): void;
  /** Not enough gold: the count shakes. */
  short?(): void;
  /** Something was done (analytics). */
  track?(event: string, props: Record<string, string | number>): void;
}): TownsUi {
  const townOf = (id: string): Town | undefined => o.source.list.find((x) => x.id === id);
  const stateOf = (id: string): TownState | undefined => o.empire().towns().find((s) => s.id === id);

  const root = el('div', { class: 'lc-survivors', attrs: { 'data-ui': 'towns-ui' } });
  const title = el('strong', { class: 'lc-town-title' });
  const body = el('div', { class: 'lc-lights-card-body' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card', attrs: { 'data-ui': 'town-card', role: 'dialog', hidden: '' } }, [
    title,
    body,
    iconButton('close', t('Close'), { class: 'lc-welcome-close', on: { click: () => api.close() } }),
  ]);
  root.append(card);

  let open: string | null = null;
  let key = '';
  /** Hand-caught loads agreed with this call of hers (by deal index): waiting for the player's catch. */
  let fishing = new Set<number>();
  let fishingCall = '';
  /** The draining mark while her card is open. */
  let stay: HTMLElement | null = null;
  let stayShown = -1;

  const shake = (b: HTMLElement): void => {
    b.classList.remove('lc-shake');
    void b.offsetWidth;
    b.classList.add('lc-shake');
  };

  // ── the trader's card ────────────────────────────────────────────────
  const callKey = (town: string, deals: readonly Deal[]): string => `${town}|${deals.map((d) => d.kind + (d.kind === 'sell-blocks' ? d.blocks : d.good)).join(',')}`;
  const traderRow = (d: Deal, i: number): HTMLElement => {
    const pic = el('span', { class: 'lc-deal-pic', html: goodPicture(d.kind === 'sell-blocks' ? 'blocks' : d.good) });
    // Its picture and line on one row, its button (or what became of it) the card's width under them.
    const words = el('div', { class: 'lc-deal-words' }, [el('p', { class: 'lc-deal-head' }, [pic, el('span', { class: 'lc-deal-line', text: dealLine(d) })])]);
    const waiting = fishing.has(i) && !d.done;
    if (d.done) words.append(el('p', { class: 'lc-deal-done', attrs: { 'data-ui': 'deal-done' }, text: d.kind === 'sell-blocks' ? t('Bought') : t('Sold') }));
    else if (waiting) words.append(el('p', { class: 'lc-deal-done', attrs: { 'data-ui': 'deal-waiting' }, text: t('Go fishing while she is here: the catch is hers') }));
    else {
      const b = el('button', { class: 'lc-text-btn lc-deal-btn', text: dealButton(d), attrs: { type: 'button', 'data-ui': `deal-${i}`, ...(d.kind === 'sell-blocks' && o.empire().gold < d.price ? { 'aria-disabled': 'true' } : {}) } });
      b.addEventListener('click', (ev) => doDeal(i, b, ev));
      words.append(b);
    }
    return el('div', { class: `lc-deal${d.done ? ' lc-deal-is-done' : ''}`, attrs: { 'data-deal': String(i) } }, [words]);
  };
  const doDeal = (i: number, b: HTMLElement, ev: MouseEvent): void => {
    const here = o.empire().traderHere();
    if (!here) return void api.close();
    const r = o.source.deal ? o.source.deal(i) : o.empire().deal(here.town, i);
    if (r.ok) {
      if (r.fish) fishing.add(i);
      o.track?.('empire_traded', { deal: here.deals[i]?.kind ?? '', fish: r.fish ? 1 : 0 });
      key = '';
      return fillTrader();
    }
    if (r.why === 'gone') return void api.close();
    shake(b);
    if (r.why === 'gold') {
      o.short?.();
      o.say(t('Not enough gold'), ev.clientX, ev.clientY);
    } else if (r.why === 'nothing') o.say(t('Nobody works there now to send the load'), ev.clientX, ev.clientY);
    key = '';
    fillTrader();
  };
  const fillTrader = (): void => {
    const e = o.empire();
    const here = e.traderHere();
    if (!here) return void api.close();
    const ck = callKey(here.town, here.deals);
    if (ck !== fishingCall) {
      fishingCall = ck;
      fishing = new Set();
    }
    const town = townOf(here.town);
    const s = stateOf(here.town);
    const k = `t|${ck}|${here.deals.map((d) => d.done).join(',')}|${[...fishing].join(',')}|${here.deals.map((d) => d.kind === 'sell-blocks' && e.gold >= d.price).join(',')}`;
    if (k === key) return;
    key = k;
    card.dataset.town = here.town;
    title.replaceChildren(el('span', { class: 'lc-town-flag', html: bannerPicture(o.source.colour(here.town), s?.stance ?? 'neutral') }), el('span', { text: t("{town}'s trader", { town: town?.name ?? '' }) }));
    stay = el('span', { class: 'lc-trader-stay', attrs: { 'data-ui': 'trader-stay', role: 'presentation' } }, [el('i')]);
    stayShown = -1;
    body.replaceChildren(...here.deals.map((d, i) => traderRow(d, i)), el('div', { class: 'lc-trader-leaves' }, [stay]));
    drain(here.leaves);
  };
  /** How long she stays: the mark's width, eased between whole steps (never a ticking number). */
  const drain = (leaves: number): void => {
    if (!stay) return;
    const share = Math.max(0, Math.min(1, leaves / TRADE.waits));
    const step = Math.round(share * 200);
    if (step === stayShown) return;
    stayShown = step;
    (stay.firstChild as HTMLElement).style.width = `${(share * 100).toFixed(1)}%`;
  };

  // ── a town's card ────────────────────────────────────────────────────
  const fillTown = (id: string): void => {
    const e = o.empire();
    const town = townOf(id);
    const s = stateOf(id);
    if (!town || !s) return void api.close();
    const here = e.traderHere();
    const atShore = here?.town === id;
    const when = traderWhen(s.visitDue === null ? null : Math.ceil(s.visitDue / 30) * 30, atShore);
    const k = `w|${id}|${s.stance}|${pipsOf(s.standing)}|${when}|${e.gold >= GIFT}`;
    if (k === key) return;
    key = k;
    card.dataset.town = id;
    title.replaceChildren(el('span', { class: 'lc-town-flag', html: bannerPicture(o.source.colour(id), s.stance) }), el('span', { text: town.name }));
    const pips = el('span', { class: 'lc-town-pips', attrs: { 'data-ui': 'town-pips', 'aria-label': t('Standing: {n} of 5', { n: pipsOf(s.standing) }) } });
    for (let i = 0; i < 5; i++) pips.append(el('i', { class: i < pipsOf(s.standing) ? 'lc-pip-on' : '' }));
    const stance = el('p', { class: 'lc-town-stance' }, [el('span', { attrs: { 'data-ui': 'town-stance', 'data-stance': s.stance }, text: stanceWord(s.stance) }), pips]);
    const trade = el('p', { class: 'lc-town-goods' }, [
      el('span', { class: 'lc-town-good', attrs: { title: goodName(town.makes) } }, [el('span', { text: t('Makes') }), el('span', { class: 'lc-deal-pic', html: goodPicture(town.makes) })]),
      el('span', { class: 'lc-town-good', attrs: { title: goodName(town.wants) } }, [el('span', { text: t('Wants') }), el('span', { class: 'lc-deal-pic', html: goodPicture(town.wants) })]),
    ]);
    const rows: HTMLElement[] = [el('div', {}, [stance, trade])];
    if (when) rows.push(el('p', { class: 'lc-town-when', attrs: { 'data-ui': 'town-when' }, text: when }));
    const acts = el('div', { class: 'lc-find-acts' });
    const gift = el('button', { class: 'lc-text-btn lc-primary', text: t('Give {gold} gold', { gold: GIFT }), attrs: { type: 'button', 'data-act': 'gift', ...(e.gold < GIFT ? { 'aria-disabled': 'true' } : {}) } });
    gift.addEventListener('click', (ev) => {
      if (o.empire().gold < GIFT) {
        shake(gift);
        o.short?.();
        return o.say(t('Not enough gold'), ev.clientX, ev.clientY);
      }
      const n = o.empire().gift(id, GIFT);
      if (n <= 0) {
        shake(gift);
        return o.say(t('They will take no more gifts today'), ev.clientX, ev.clientY);
      }
      o.track?.('empire_gift', { town: id, standing: n });
      key = '';
      fillTown(id);
    });
    acts.append(gift);
    if (o.source.sail) {
      const sail = el('button', { class: 'lc-text-btn', text: t('Sail there'), attrs: { type: 'button', 'data-act': 'sail' } });
      sail.addEventListener('click', () => {
        o.source.sail!(town);
        api.close();
      });
      acts.append(sail);
    }
    rows.push(acts);
    body.replaceChildren(...rows);
  };

  // ── where the card stands ────────────────────────────────────────────
  const anchor = (): { x: number; y: number; z: number } | null => {
    if (open === 'trader') return o.source.traderTop?.() ?? null;
    const town = open ? townOf(open) : undefined;
    return town ? { x: town.x + 0.5, y: 2, z: town.z + 0.5 } : null;
  };
  const place = (): void => {
    const at = anchor();
    if (!at) {
      // Nowhere to stand beside: where the other small cards are, under the count.
      card.classList.remove('lc-trade-card-beside');
      card.style.transform = '';
      return;
    }
    card.classList.add('lc-trade-card-beside');
    const [x, y] = o.worldToScreen([at.x, at.y, at.z]);
    // Clear of what it is about: her bubble (about 40 px either side of her mast), or the town's own light.
    const town = open === 'trader' ? undefined : townOf(open!);
    const off = town ? Math.max(28, onScreen(town.x, town.z, 12).r + 8) : 56;
    const W = root.clientWidth || window.innerWidth, H = root.clientHeight || window.innerHeight;
    const w = card.offsetWidth || 264, h = card.offsetHeight || 160;
    // Beside it on the right, or on its left when the right has no room.
    // Never over the tray (or where it would be): kept 10 px above its top.
    const tray = root.parentElement?.querySelector('.lc-tray')?.getBoundingClientRect();
    const base = root.getBoundingClientRect();
    const floor = tray && tray.height > 0 ? Math.min(H - 110, tray.top - base.top - 10) : H - 110;
    let left: number, top: number;
    if (x + off + w <= W - 10 || x - off - w >= 10) {
      left = x + off + w <= W - 10 ? x + off : x - off - w;
      top = Math.min(Math.max(98, y - h / 2), floor - h);
    } else {
      // No room on either side (a phone): under it, or over it when there is no room under.
      left = Math.min(Math.max(10, x - w / 2), W - w - 10);
      top = y + off + h <= floor ? y + off : Math.max(98, y - off - h);
    }
    card.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };

  const show = (what: string): void => {
    open = what;
    key = '';
    card.hidden = false;
    card.dataset.kind = what === 'trader' ? 'trader' : 'town';
    if (what === 'trader') fillTrader();
    else fillTown(what);
    if (open) place();
  };

  /** Where a world point is on the canvas, and how far a few columns are there (px). */
  const onScreen = (x: number, z: number, columns: number): { sx: number; sy: number; r: number } => {
    const [sx, sy] = o.worldToScreen([x + 0.5, 0, z + 0.5]);
    const [ex, ey] = o.worldToScreen([x + 0.5 + columns, 0, z + 0.5]);
    return { sx, sy, r: Math.hypot(ex - sx, ey - sy) };
  };

  const api: TownsUi = {
    el: root,
    get open() {
      return open;
    },
    openTrader() {
      if (!o.empire().traderHere()) return false;
      show('trader');
      return true;
    },
    openTown(id) {
      if (!townOf(id) || !stateOf(id)?.met) return false;
      show(id);
      return true;
    },
    chartTap(x, y) {
      const states = o.empire().towns();
      const smoke = o.source.smoke?.() ?? (o.empire().chapter >= 4 ? o.source.list.filter((tw) => !states.find((s) => s.id === tw.id)?.met) : []);
      const hit = chartPick({ list: o.source.list, states, smoke, project: onScreen }, x, y);
      if (!hit) return false;
      if ('town' in hit) return api.openTown(hit.town);
      o.say(t('Smoke. Someone lives there.'), x, y);
      return true;
    },
    tapAt(x, z) {
      const id = metTownNear(o.source.list, o.empire().towns(), x, z);
      return id !== null && api.openTown(id);
    },
    close() {
      if (!open) return false;
      open = null;
      stay = null;
      card.hidden = true;
      return true;
    },
    frame() {
      if (!open) return;
      if (open === 'trader') {
        const here = o.empire().traderHere();
        if (!here) return void api.close();
        fillTrader();
        drain(here.leaves);
      } else fillTown(open);
      if (open) place();
    },
    debug() {
      const here = o.empire().traderHere();
      return {
        open,
        deals: open === 'trader' ? [...card.querySelectorAll('.lc-deal')].map((d) => d.textContent ?? '') : [],
        stay: here ? Math.round((here.leaves / TRADE.waits) * 100) / 100 : null,
      };
    },
    dispose() {
      root.remove();
    },
  };
  return api;
}
