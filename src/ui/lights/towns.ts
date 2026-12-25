// Chapter 4's survivor towns as the interface shows them (CONTRACTS Stage 3; design 10). Owner: Interface.
//
//   the trader's card   a tap on the bubble over her boat (the Towns owner's, `openTrader`): whose trader
//                       she is (the town's name and banner), her two deals as two rows (a picture, a line,
//                       one button). No timer: she casts off when her time is up and the card goes with
//                       her (Derek, 2026-12-09). Closing it leaves her bubble. (Neighbours 04) It stands at
//                       the side of the screen away from her, still, and closes when a deal is picked: the
//                       crates carried in the world say the rest.
//   a town's card       a tap on a met town (in the world, or on the map): its name and banner, its stance in
//                       a word and its standing as five pips, what it makes and wants (two small pictures),
//                       when its trader next comes, and "Sail there" (the gift is gone: Neighbours 02).
//   smoke               an unmet town's smoke on the map opens nothing: one line, "Smoke. Someone lives there."
//
// One card at a time, the welcome card's size and type, beside what it is about. Nothing here decides
// anything: standing and deals are the rules'; the crates carried and her boat are the Towns owner's.
//
//   ┌──────────────────────────┐
//   │ ▶ Thornwick's trader   ✕ │
//   │ [▦] 27 gold a block      │
//   │     [Buy 15 blocks: 400…]│
//   │ [🐟] Catch it yourself    │
//   │     [Sell a load of fish…│
//   └──────────────────────────┘

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import { cardBandIn } from './bounds';
import { sizeOf } from '@/life/lights/boxes';
import type { Deal, Empire, Town, TownState } from './api';
import { bannerPicture, goodPicture } from './goods';
import works from './works/blockworks.lines';
import { dealButton, dealLine, goldText, goodName, pipsOf, stanceWord, traderWhen } from './words';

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
  /** Where the player's boat lies (columns), or null; and whether the player is at her helm. */
  boat?(): { x: number; z: number } | null;
  atHelm?(): boolean;
}

/** In the town, a tap this near a met town's middle (columns) opens its card. */
const TAP_COLUMNS = 10;

/** At the helm, her deals are done only with the boat this near her (columns): alongside, as a trader is met. */
export const ALONGSIDE = 12;

/** (Neighbours 04) Her card's margin from the screen's edge (px). */
const EDGE = 16;

/**
 * (Neighbours 04) Where her card stands: at the side of the screen away from her (her mast's screen x when it opened),
 * in the middle of the band between the top cards and the tray, never over her or her pier; it does not follow her.
 * Null on a screen too narrow for a card beside the view (a phone): the small cards' place under the count.
 */
export function traderCardAt(herX: number, W: number, w: number, h: number, ceiling: number, floor: number): { left: number; top: number } | null {
  if (W < w * 2 + EDGE * 4) return null;
  const left = herX < W / 2 ? W - w - EDGE : EDGE;
  const top = Math.max(ceiling, Math.min(floor - h, (ceiling + floor) / 2 - h / 2));
  return { left, top };
}

/**
 * (Neighbours 04) What her card does after a pick: a deal made closes it (the crates are carried in the world, the
 * count rises), with a line by the pointer for a load to catch; she gone closes it; a refusal keeps it open, shaking.
 */
export function afterDeal(r: ReturnType<Empire['deal']>, short = 0): { close: boolean; line: string | null } {
  if (r.ok) return { close: true, line: r.fish ? t('Fit a fishing net and sail through a shoal while she is here') : null };
  if (r.why === 'gone') return { close: true, line: null };
  // (Home 31: how much is short, so the line says what to do.)
  return { close: false, line: r.why === 'gold' ? [t('Not enough gold'), ...(short > 0 ? [works.line('blockworks.short-gold', { n: goldText(short) })] : [])].join(' · ') : null };
}

/** At the helm, whether the boat is too far from her to trade (null where either is not known: no rule). */
export function tooFarToTrade(atHelm: boolean, boat: { x: number; z: number } | null, her: { x: number; z: number } | null): boolean {
  return atHelm && !!boat && !!her && Math.hypot(boat.x - her.x, boat.z - her.z) > ALONGSIDE;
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
  /**
   * A mark on the map was tapped (src/ui/nav.ts `MAP_MARK_EVENT`; the view draws them, src/render/mapmarks.ts):
   * `town:<id>` opens a met town's card, `smoke:<id>` says its line by the mark. True if it was a town's.
   */
  markTapped(id: string): boolean;
  /** A tap in the town that landed at (x, z) columns: a met town there opens its card. */
  tapAt(x: number, z: number): boolean;
  close(): boolean;
  /** Once a frame. */
  frame(map: boolean): void;
  debug(): { open: string | null; deals: string[] };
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

  // (Kept on screen at the helm: her card and a town's open there too.)
  const root = el('div', { class: 'lc-survivors', attrs: { 'data-ui': 'towns-ui', 'data-ui-keep': '' } });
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
  /** The view is the map (the card keeps clear of the town's name beside its mark). */
  let onMap = false;
  /** (Neighbours 04) Her mast's screen x when her card opened: the card keeps to the other side. */
  let herX: number | null = null;
  /** Hand-caught loads agreed with this call of hers (by deal index): waiting for the player's catch. */
  let fishing = new Set<number>();
  let fishingCall = '';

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
    else if (waiting) words.append(el('p', { class: 'lc-deal-done', attrs: { 'data-ui': 'deal-waiting' }, text: t('Fit a fishing net and sail through a shoal while she is here') }));
    else {
      const far = farNow();
      const b = el('button', { class: 'lc-text-btn lc-deal-btn', text: dealButton(d), attrs: { type: 'button', 'data-ui': `deal-${i}`, ...((d.kind === 'sell-blocks' && o.empire().gold < d.price) || far ? { 'aria-disabled': 'true' } : {}) } });
      b.addEventListener('click', (ev) => doDeal(i, b, ev));
      words.append(b);
    }
    return el('div', { class: `lc-deal${d.done ? ' lc-deal-is-done' : ''}`, attrs: { 'data-deal': String(i) } }, [words]);
  };
  /** At the helm with the boat away from her: her deals wait until she is alongside. */
  const farNow = (): boolean => tooFarToTrade(o.source.atHelm?.() ?? false, o.source.boat?.() ?? null, o.source.traderTop?.() ?? null);
  const doDeal = (i: number, b: HTMLElement, ev: MouseEvent): void => {
    const here = o.empire().traderHere();
    if (!here) return void api.close();
    if (farNow()) {
      shake(b);
      return o.say(t('Sail alongside her to trade'), ev.clientX, ev.clientY);
    }
    const r = o.source.deal ? o.source.deal(i) : o.empire().deal(here.town, i);
    if (r.ok) {
      if (r.fish) fishing.add(i);
      o.track?.('empire_traded', { deal: here.deals[i]?.kind ?? '', fish: r.fish ? 1 : 0 });
    }
    const d = here.deals[i];
    const next = afterDeal(r, d?.kind === 'sell-blocks' ? Math.ceil(d.price - o.empire().gold) : 0);
    if (next.line) o.say(next.line, ev.clientX, ev.clientY);
    if (next.close) return void api.close();
    shake(b);
    if (!r.ok && r.why === 'gold') o.short?.();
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
    const k = `t|${ck}|${here.deals.map((d) => d.done).join(',')}|${[...fishing].join(',')}|${here.deals.map((d) => d.kind === 'sell-blocks' && e.gold >= d.price).join(',')}|${farNow()}`;
    if (k === key) return;
    key = k;
    card.dataset.town = here.town;
    title.replaceChildren(el('span', { class: 'lc-town-flag', html: bannerPicture(o.source.colour(here.town), s?.stance ?? 'neutral') }), el('span', { text: t("{town}'s trader", { town: town?.name ?? '' }) }));
    body.replaceChildren(...here.deals.map((d, i) => traderRow(d, i)), ...(farNow() ? [el('p', { class: 'lc-find-hint', attrs: { 'data-ui': 'trader-far' }, text: t('Sail alongside her to trade') })] : []));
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
    const k = `w|${id}|${s.stance}|${pipsOf(s.standing)}|${when}`;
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
      // (Platform 31) Asked every frame: the page written only when it changes (toggle with a side writes nothing then).
      card.classList.toggle('lc-trade-card-beside', false);
      if (card.style.transform) card.style.transform = '';
      return;
    }
    card.classList.toggle('lc-trade-card-beside', true);
    const [x, y] = o.worldToScreen([at.x, at.y, at.z]);
    if (open === 'trader') {
      // (Neighbours 04) At the side away from her, still: her side of the screen is taken once, when it opens.
      herX ??= x;
      const { ceiling, floor } = cardBandIn(root);
      const W = sizeOf(root).w || window.innerWidth, stands = sizeOf(card, () => open && place());
      const at = traderCardAt(herX, W, stands.w || 264, stands.h || 160, ceiling, floor);
      if (!at) {
        card.classList.remove('lc-trade-card-beside');
        card.style.transform = '';
        return;
      }
      card.style.transform = `translate(${at.left.toFixed(0)}px, ${at.top.toFixed(0)}px)`;
      return;
    }
    // Clear of what it is about: the town's own light.
    const town = townOf(open!);
    // (On the map the town's name is written to the right of its mark: clear of that too.)
    const off = town ? Math.max(onMap ? 96 : 28, onScreen(town.x, town.z, 12).r + 8) : 56;
    const W = sizeOf(root).w || window.innerWidth, stands = sizeOf(card, () => open && place());
    const w = stands.w || 264, h = stands.h || 160;
    // Beside it on the right, or on its left when the right has no room.
    // Never over the tray, and at the helm clear of the Leave button and the hint line (./bounds.ts).
    const { ceiling, floor } = cardBandIn(root);
    let left: number, top: number;
    if (x + off + w <= W - 10 || x - off - w >= 10) {
      left = x + off + w <= W - 10 ? x + off : x - off - w;
      top = Math.min(Math.max(ceiling, y - h / 2), floor - h);
    } else {
      // No room on either side (a phone): under it, or over it when there is no room under.
      left = Math.min(Math.max(10, x - w / 2), W - w - 10);
      top = y + off + h <= floor ? y + off : Math.max(ceiling, y - off - h);
    }
    card.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };

  const show = (what: string): void => {
    open = what;
    herX = null;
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
    markTapped(mark) {
      const [kind, id] = mark.split(':') as [string, string | undefined];
      const town = id ? townOf(id) : undefined;
      if (!town || (kind !== 'town' && kind !== 'smoke')) return false;
      if (kind === 'town') return api.openTown(town.id);
      const p = onScreen(town.x, town.z, 0);
      o.say(t('Smoke. Someone lives there.'), p.sx, p.sy - 24);
      return true;
    },
    tapAt(x, z) {
      const id = metTownNear(o.source.list, o.empire().towns(), x, z);
      return id !== null && api.openTown(id);
    },
    close() {
      if (!open) return false;
      open = null;
      card.hidden = true;
      return true;
    },
    frame(map) {
      onMap = map;
      if (!open) return;
      if (open === 'trader') {
        const here = o.empire().traderHere();
        if (!here) return void api.close();
        fillTrader();
      } else fillTown(open);
      if (open) place();
    },
    debug() {
      return {
        open,
        deals: open === 'trader' ? [...card.querySelectorAll('.lc-deal')].map((d) => d.textContent ?? '') : [],
      };
    },
    dispose() {
      root.remove();
    },
  };
  return api;
}
