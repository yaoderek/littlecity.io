// "The town asks" (design 6.3, 6.4): one small card, the size of the welcome card, opened by a tap on the
// people count or on a request's resident. At the top the next rank's needs, ticked as they are met, with
// pictures of what its gift ship brings; under them the open requests in words with their rewards. A done
// request is taken from here too. Owner: Interface.

import type { EarnerKind, EmpireStage, OpenRequest, Rank, Reward, StockId } from '@/empire/api';
import type { RankNeed } from '@/empire/rank';
import { RANKS } from '@/empire/tuning';
import { ENTRIES, guideScenario, type GuideEntry } from '@/guide/entries';
import { buildScenario } from '@/scenario';
import { currentLang, t } from '@/i18n';
import { el, iconButton } from '../dom';
import { icon } from '../icons';
import { coins, COIN, stockIcon, stockName } from './counts';
import { needWords, rankName } from './ranks';
import './empire.css';

const entryName = (id: string): string => {
  const e = ENTRIES.find((x) => x.id === id);
  return e ? t(e.name) : id;
};

/** The almanac building a rank's need is, when it is one (its how-to line is shown under the need). */
const NEED_ENTRY: Partial<Record<string, string>> = {
  chapel: 'chapel',
  shop: 'shop',
  'wheat-field': 'wheat-field',
  inn: 'inn',
  quay: 'quay',
  'town-hall': 'town-hall',
  'keep-or-temple': 'keep',
  'market-cross': 'market-cross',
};

/**
 * Lines that name the pieces as Empire's tray does, where the almanac's own would mislead: a wheat field is
 * Garden by a Mill, and Empire's tray has a Pitch beside the Garden that a player asked for "a field" took.
 */
const empireHow = (): Partial<Record<string, string>> => ({
  'wheat-field': t('Lay four or more Garden squares in one patch, within two squares of a Mill.'),
});

/** The almanac's own line on how to get a building (already in every language), or null. */
export function howOf(entryId: string | null): string | null {
  const e = entryId ? ENTRIES.find((x) => x.id === entryId) : undefined;
  if (!e) return null;
  const own = empireHow()[e.id];
  if (own) return own;
  // Two House blocks put side by side stay two houses (each its own colour): a recipe with a house longer than
  // one block says how to grow one (Derek, 2026-12-09: teach it, do not change the rule).
  // Chinese and Japanese run one sentence into the next without a space.
  const gap = currentLang() === 'zh' || currentLang() === 'ja' ? '' : ' ';
  return longHouse(e) ? `${t(e.how)}${gap}${wallLine()}` : t(e.how);
}

/** "Click (or tap) a house's wall to make it bigger", for the device. */
function wallLine(): string {
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return touch ? t("Tap a house's wall to make it bigger") : t("Click a house's wall to make it bigger");
}

const longHouses = new Map<string, boolean>();
/** Whether an almanac entry's recipe has a house of more than one block side by side (worked out once). */
function longHouse(e: GuideEntry): boolean {
  let out = longHouses.get(e.id);
  if (out === undefined) {
    out = false;
    const w = buildScenario(guideScenario(e)).world;
    for (const [cell, b] of w.blocks) {
      if (b.kind !== 'house') continue;
      if ([cell + 1, cell + 64].some((n) => w.blocks.get(n)?.kind === 'house')) out = true;
    }
    longHouses.set(e.id, out);
  }
  return out;
}

/** An earner in a few words. */
export function earnerName(kind: EarnerKind): string {
  const names: Record<EarnerKind, string> = {
    stall: t('A market stall'),
    shop: t('A shop'),
    inn: t('An inn'),
    windmill: t('A windmill'),
    'wheat-field': t('A wheat field'),
    pier: t("A fisher's pier"),
    orchard: t('An orchard'),
    smithy: t('A smithy'),
    watermill: t('A watermill'),
    barn: t('A barn'),
    greenhouse: t('A greenhouse'),
    bandstand: t('A bandstand'),
    theatre: t('A theatre'),
    quay: t('A quay'),
    port: t('A container port'),
    shipyard: t('A shipyard'),
    chest: t('A harbour chest'),
  };
  return names[kind];
}

/** What a request asks, in words. */
export function requestWords(r: OpenRequest): string {
  const w = r.want;
  switch (w.type) {
    case 'lesson':
      return {
        homes: t('Homes for three families'),
        stall: t('Set the market stall beside a path'),
        purse: t("Collect the stall's first purse"),
        buy: t('Buy ten Blocks'),
        pier: t('Make the pier one dock longer, then tap the hand over its fisher'),
      }[w.id];
    case 'build':
      return t('Build this: {name}', { name: entryName(w.entry) });
    case 'job': {
      const left = Math.max(0, w.count - w.done);
      if (w.job === 'fishing') return t({ one: 'Land {n} more fish', other: 'Land {n} more fish' }, { n: left });
      if (w.job === 'harvest') return t({ one: 'Mow {n} more square of wheat', other: 'Mow {n} more squares of wheat' }, { n: left });
      if (w.job === 'cannon') return t({ one: 'Hit a longship {n} more time', other: 'Hit a longship {n} more times' }, { n: left });
      return t('Take the helm of your ship');
    }
    case 'collect':
      return t('Collect {coins} coins from this: {earner}', { coins: coins(Math.max(0, w.coins - w.done)), earner: earnerName(w.from) });
  }
}

/** A reward as small pictures and numbers: coins first, then pieces. */
function rewardRow(reward: Reward | { stock: Partial<Record<StockId, number>> }): HTMLElement {
  const row = el('span', { class: 'lc-reward' });
  if ('coins' in reward && reward.coins) row.append(el('span', { class: 'lc-reward-item', html: `${COIN}<b>${coins(reward.coins)}</b>`, attrs: { title: t('Coins') } }));
  for (const [stock, n] of Object.entries(reward.stock ?? {}) as [StockId, number][]) {
    if (!n) continue;
    row.append(el('span', { class: 'lc-reward-item', html: `${stockIcon(stock)}<b>${coins(n)}</b>`, attrs: { title: stockName(stock) } }));
  }
  return row;
}

export interface Asks {
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  close(): boolean;
  /** Draws it again if it is open (the requests, the people or the earners changed). */
  refresh(): void;
}

export function createAsks(stage: EmpireStage, opts: { taken?(r: OpenRequest): void } = {}): Asks {
  const body = el('div', { class: 'lc-asks-body' });
  const card = el('div', { class: 'lc-card lc-welcome lc-asks', attrs: { 'data-ui': 'asks', role: 'dialog', 'aria-label': t('The town asks'), hidden: '' } }, [
    iconButton('close', t('Close'), { class: 'lc-welcome-close', attrs: { 'data-ui': 'asks-close' }, on: { click: () => api.close() } }),
    el('strong', { text: t('The town asks') }),
    body,
  ]);

  const need = (done: boolean, text: string, how: string | null): HTMLElement =>
    el('li', { class: `lc-need${done ? ' lc-need-done' : ''}`, attrs: { 'data-done': String(done) } }, [
      el('span', { class: 'lc-need-tick', html: done ? icon('tick') : '' }),
      el('span', {}, [text, ...(how && !done ? [el('small', { class: 'lc-how', text: how })] : [])]),
    ]);

  const draw = (): void => {
    const rank = stage.state.rank;
    const next = rank < 5 ? ((rank + 1) as Rank) : null;
    const parts: HTMLElement[] = [];
    // What the next rank needs is the ledger's (its `needs()`, on the Empire it makes); the words are ours.
    const needs = (stage as EmpireStage & { needs?(): readonly RankNeed[] }).needs?.() ?? [];
    if (next !== null && needs.length > 0) {
      parts.push(
        el('div', { class: 'lc-asks-rank', attrs: { 'data-ui': 'asks-rank' } }, [
          el('p', { text: t('To become a {rank}:', { rank: rankName(next) }) }),
          el('ul', { class: 'lc-needs' }, needs.map((n) => need(n.have >= n.want, needWords(n), howOf(NEED_ENTRY[n.id] ?? null)))),
          el('p', { class: 'lc-gift-line', text: t('Its gift ship brings:') }),
          rewardRow({ stock: RANKS[next]!.gift }),
        ]),
      );
    }
    const open = stage.requests().filter((r) => r.region === stage.state.at);
    const list = el('ul', { class: 'lc-requests', attrs: { 'data-ui': 'asks-requests' } });
    for (const r of open) {
      const take = r.done
        ? el('button', {
            class: 'lc-text-btn lc-primary',
            text: t('Take it'),
            attrs: { type: 'button', 'data-ui': 'request-take', 'data-n': String(r.n) },
            on: {
              click: () => {
                opts.taken?.(r);
                stage.requestSeen(r.n);
                draw();
              },
            },
          })
        : null;
      const how = !r.done && r.want.type === 'build' ? howOf(r.want.entry) : null;
      list.append(
        el('li', { class: `lc-request${r.done ? ' lc-request-done' : ''}`, attrs: { 'data-n': String(r.n) } }, [
          el('span', { class: 'lc-request-words' }, [requestWords(r), ...(how ? [el('small', { class: 'lc-how', text: how })] : [])]),
          rewardRow(r.reward),
          take,
        ]),
      );
    }
    if (open.length > 0) parts.push(list);
    else parts.push(el('p', { class: 'lc-asks-none', text: t('Nothing just now. Keep building!') }));
    body.replaceChildren(...parts);
  };

  const api: Asks = {
    el: card,
    get isOpen() {
      return !card.hasAttribute('hidden');
    },
    open() {
      draw();
      card.removeAttribute('hidden');
    },
    close() {
      if (card.hasAttribute('hidden')) return false;
      card.setAttribute('hidden', '');
      return true;
    },
    refresh() {
      if (api.isOpen) draw();
    },
  };
  return api;
}
