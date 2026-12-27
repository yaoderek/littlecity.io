// The tray in Empire (design 7.1, 13): one Blocks count, shown once at the tray's start; ground and greenery
// free; the tabs Blocks, Buildings, Nature and Tools (Home 20); the special pieces of this chapter in Buildings,
// in the order they arrive, each with its price in gold under its picture where the name would be (in ink,
// or dimmed with the price in the refusal colour when it cannot be bought; art-1 fix 8); the Mischief drawer
// gone. Tapping the Blocks count opens a small tag to buy more with gold. Owner: Interface.
//
// (Home 06a) Each thing comes with its idea. Before the town has gold the first Stall's price is in Blocks
// (the stack and a number) and no piece that costs gold is on the bar. The Blocks count grows its price (the
// coin and what one Block costs, under the number where its name was) once gold is on the bar and she has
// enough for one: from then a tap opens the tag. The pieces that cost gold come once she has bought a Block.
//
//   ┌──────────────┐
//   │ Blocks       │
//   │ Buy 1    ●10 │     the tag, over the count
//   │ Buy 10  ●105 │
//   └╲╱────────────┘
//   ┌──────┬──────────────────────────────────────┬────────┐
//   │  8   ┊ Auto House Tower … ┊ [stall] [mill]  ┊ Colour │
//   │Blocks┊                    ┊  ●40     ●120   ┊        │
//
// Nothing here decides anything: counts, prices and buying are the Empire's.

import shortLines from './short.lines';
import { t } from '@/i18n';
import { el } from '../dom';
import { DRAWER_IDS, drawerItems, EMPIRE_SPECIALS, isWorkItem, trayItem, WORK_IDS, type DrawerId, type ItemId } from '../pieces';
import type { TrayOptions } from '../tray';
import type { Empire, Power, SpecialPiece } from './api';
import { blockIcon } from './block-icon';
import { COIN, goldHere } from './count';
import { DOCK_GOLD } from '@/empire/lights/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import goldBlock from '@/life/lights/home/gold-block/gold-block.rules';
import blockKinds, { type BlockKinds } from '@/life/lights/home/block-kinds/block-kinds.rules';
import toolLines from '@/life/lights/fighting/tools/tools.lines';
import { goldText, onTray, POWER_OF_TOOL, SPECIAL, TOOLS_FROM } from './words';
import './lights.css';

export interface LightsTray extends TrayOptions {
  /** The Blocks count (at the tray card's start, in its own side like the Colour button's) and its tag. */
  readonly count: HTMLElement;
  readonly side: HTMLElement;
  readonly tag: HTMLElement;
  /** Counts and prices again. */
  paint(): void;
  /** The Blocks count shakes (an edit refused for want of blocks). */
  shake(): void;
  /** The Blocks count bumps (blocks arrived). */
  bump(): void;
  /** A special piece's price shakes (not enough gold for it). */
  shakePrice(piece: SpecialPiece | 'dock' | null): void;
  openTag(): void;
  close(): boolean;
  readonly isOpen: boolean;
  /** Puts the count and the tag on the tray. */
  attach(trayEl: HTMLElement): void;
  /** The most buttons any drawer shows now (the tray is as wide as its fullest drawer). */
  slots(): number;
  /** (Home 20) What the Buildings drawer holds now. */
  buildings(): readonly ItemId[];
  /** True once after the chapter's specials changed (the caller draws the tray again). */
  specialsChanged(): boolean;
  /** What is on it (tests, the console). */
  debug(): { blocks: string; prices: Record<string, string>; tag: boolean };
}


/** (Slice 04c) The block kinds' rules (none in a fake's empire: every kind shows, as before). */
const kindsOf = (e: Empire): BlockKinds | null => {
  try {
    return contentOf(e, blockKinds);
  } catch {
    return null;
  }
};
const kindShown = (e: Empire, id: ItemId): boolean => kindsOf(e)?.shows(id) ?? true;
/** The dev site's gold block (src/life/lights/home/gold-block): on its bar and a local build's until it has paid, never on the live site's. */
const DEV_SITE = import.meta.env.DEV || import.meta.env.BASE_URL === '/littlecity-dev/';
export const goldBlockLeft = (e: Empire): boolean => {
  try {
    return DEV_SITE && contentOf(e, goldBlock)?.used === false;
  } catch {
    return false;
  }
};
const kindsNow = (e: Empire): readonly string[] => kindsOf(e)?.kinds() ?? [];

export function createLightsTray(
  empire: () => Empire,
  opts: {
    bought?(n: number, gold: number): void;
    opened?(): void;
    /** Stage 3: a power was bought from the tray (a tap on it with none held). */
    boughtPower?(power: Power, gold: number): void;
    /** Stage 3: a power could not be bought: not enough gold (at the pointer). */
    short?(x: number, y: number, price?: number): void;
    /** Blocks asked for that she has not the gold for. */
    shortBlocks?(x: number, y: number, price: number): void;
    /** The number the Blocks tile shows (it rises as the cards land: ./blocks-shown.ts); default the rules' count. */
    shownBlocks?(): number;
  } = {},
): LightsTray {
  let trayEl: HTMLElement | null = null;
  const countN = el('span', { class: 'lc-blocks-n', attrs: { 'data-ui': 'blocks' } });
  /** (Home 06a) The count's price tag is on it: it stays once it has come (an old save with gold has it at once). */
  const TAGGED = new WeakSet<object>();
  const tagHere = (): boolean => {
    const e = empire();
    const knows = (e as Partial<Empire>).knows;
    if (!knows || TAGGED.has(e)) return true;
    if (!goldHere(e) || !(e.knows('buying') || e.chapter >= 3 || e.gold >= e.blockPrice(1))) return false;
    TAGGED.add(e);
    return true;
  };
  const count = el(
    'button',
    {
      class: 'lc-btn lc-blocks',
      attrs: { type: 'button', 'data-ui': 'blocks-open', 'aria-label': t('Blocks: buy more') },
      on: {
        pointerdown: (e) => e.stopPropagation(),
        click: (e) => {
          e.stopPropagation();
          if (api.isOpen) api.close();
          else if (tagHere()) api.openTag();
          // A click or tap leaves no focus ring on it (the keyboard's still does).
          if (e.detail > 0) count.blur();
        },
      },
    },
    [countN, el('span', { class: 'lc-btn-label', text: t('Blocks') })],
  );
  const side = el('div', { class: 'lc-tray-side lc-blocks-side' }, [count]);
  const tag = el('div', { class: 'lc-pop lc-blocks-tag', attrs: { 'data-ui': 'blocks-tag', role: 'group', hidden: '' } });
  const outside = (e: Event): void => {
    const target = e.target instanceof Element ? e.target : null;
    if (target && (tag.contains(target) || count.contains(target))) return;
    api.close();
  };

  const fillTag = (): void => {
    const e = empire();
    const row = (n: number): HTMLElement => {
      const cost = e.blockPrice(n);
      return el('button', {
        class: 'lc-text-btn lc-buy',
        attrs: { type: 'button', 'data-ui': `buy-blocks-${n}`, 'aria-disabled': String(e.gold < cost) },
        on: {
          click: (ev) => {
            ev.stopPropagation();
            if (!empire().buyBlocks(n)) {
              const me = ev.currentTarget as HTMLElement;
              me.classList.remove('lc-shake');
              void me.offsetWidth;
              me.classList.add('lc-shake');
              // (Over the card, so the prices stay in sight.)
              const r = tag.getBoundingClientRect();
              opts.shortBlocks?.(r.left + r.width / 2, r.top, cost);
              return;
            }
            opts.bought?.(n, cost);
            api.paint();
            api.bump();
          },
        },
        html: `<span>${t('Buy {n}', { n })}</span><span class="lc-buy-cost">${COIN}${goldText(cost)}</span>`,
      });
    };
    tag.replaceChildren(el('div', { class: 'lc-tag-name', text: t('Blocks') }), row(1), row(10), el('div', { class: 'lc-buy-dearer', text: shortLines.line('short.dearer') }));
  };

  const BLOCK = blockIcon('lc-price-block');
  /** The count has been painted once (what comes after that comes in while she watches). */
  let painted = false;
  const powerOf = (id: ItemId): Power | null => POWER_OF_TOOL[id] ?? null;
  const offerOf = (id: ItemId): { price: number; held: number } | null => {
    if (SPECIAL.has(id)) return empire().specials().find((s) => s.piece === id) ?? null;
    const power = powerOf(id);
    return power ? (empire().powers().find((p) => p.power === power) ?? null) : null;
  };
  /**
   * A special piece's button: its price in gold, or (one bought and not yet placed) how many are held. A
   * power's (Stage 3): its price in the same place while none is held; held, its name again and the count as
   * a small badge on its corner.
   */
  const paintButton = (button: HTMLElement, id: ItemId): void => {
    const offer = offerOf(id);
    let pill = button.querySelector<HTMLElement>(':scope > .lc-price');
    let badge = button.querySelector<HTMLElement>(':scope > .lc-held');
    // (Fighting 37) None left: the button's own words say where more come from.
    if (powerOf(id) && offer) {
      const tip = offer.held > 0 ? trayItem(id, true).hint : toolLines.line('raid-tools.none', { gold: goldText(offer.price) });
      if (button.dataset.tip !== tip) [button.dataset.tip, button.title] = [tip, tip];
    }
    if (powerOf(id) && offer && offer.held > 0) {
      button.classList.remove('lc-priced', 'lc-price-short');
      pill?.remove();
      if (!badge) button.append((badge = el('span', { class: 'lc-held', attrs: { 'data-ui': 'held' } })));
      const n = String(offer.held);
      if (badge.textContent !== n) badge.textContent = n;
      return;
    }
    badge?.remove();
    // (Slice 04b, Derek: "if docks cost gold, just have a gold cost like the rest") The Dock's gold, as a special's
    // price is shown: the coin and the number under its picture, in the refusal colour when she has not got it.
    // (Slice 04d) Her first two Docks are free: no price under it till the next one costs gold.
    const dockGold = id === 'dock' ? (empire().dockPrice?.() ?? DOCK_GOLD) : 0;
    if (offer === null && id === 'dock' && dockGold > 0) {
      if (!pill) button.append((pill = el('span', { class: 'lc-price', attrs: { 'data-ui': 'price' } })));
      const html = `${COIN}<span>${goldText(dockGold)}</span>`;
      if (pill.innerHTML !== html) pill.innerHTML = html;
      pill.dataset.in = 'gold';
      button.classList.add('lc-priced');
      button.classList.toggle('lc-price-short', empire().gold < dockGold);
      return;
    }
    if (offer === null) {
      button.classList.toggle('lc-priced', false);
      // (Fighting 03b) Mend is greyed while raiders are here, as a tool she cannot afford is.
      button.classList.toggle('lc-price-short', id === 'mend' && empire().raiding !== null);
      return void pill?.remove();
    }
    if (!pill) button.append((pill = el('span', { class: 'lc-price', attrs: { 'data-ui': 'price' } })));
    // (Home 06a) Before gold the first Stall is paid for in Blocks: its price is the stack and that number.
    const inBlocks = SPECIAL.has(id) ? (empire().priceInBlocks?.(id as SpecialPiece) ?? null) : null;
    const html = offer.held > 0 ? `<span>×${offer.held}</span>` : inBlocks !== null ? `${BLOCK}<span>${goldText(inBlocks)}</span>` : `${COIN}<span>${goldText(offer.price)}</span>`;
    if (pill.innerHTML !== html) pill.innerHTML = html;
    pill.dataset.in = inBlocks !== null && offer.held === 0 ? 'blocks' : 'gold';
    const short = offer.held === 0 && (inBlocks !== null ? empire().blocks < inBlocks : empire().gold < offer.price);
    button.classList.toggle('lc-priced', true);
    button.classList.toggle('lc-price-short', short);
  };
  /**
   * (Home 04.) On the tray now: before gold is known (the rules' idea), no piece that costs gold is there
   * (the first Stall, which costs Blocks then, is).
   */
  const listed = (id: ItemId): boolean => {
    const e = empire();
    if (id === 'goldblock') return goldBlockLeft(e);
    if (id === 'boatyard') return e.specials().some((s) => s.piece === id && s.held > 0); // (Home 37) one she has in hand, never sold
    if (isWorkItem(id)) return e.worksOffered?.().includes(id) ?? false;
    // (Fighting 37) A power she holds is on it, whatever the chapter.
    if (powerOf(id) && (offerOf(id)?.held ?? 0) > 0) return true;
    if (!onTray(id, e.specials(), e.chapter)) return false;
    // (Slice 04c) A block kind waits for the Almanac (block-kinds.rules.ts): House and Dock from the start.
    if (!kindShown(e, id)) return false;
    if (!SPECIAL.has(id) || !(e as Partial<Empire>).knows || e.priceInBlocks(id as SpecialPiece) !== null) return true;
    // (Home 06a) A piece that costs gold: not before the gold count is on the bar, and then with the idea of
    // buying (a Block bought), or once it is held or she has its price (an old save's pieces stay).
    if (!goldHere(e)) return false;
    const offer = e.specials().find((s) => s.piece === id);
    return e.knows('buying') || e.chapter >= 3 || (!!offer && (offer.held > 0 || e.gold >= offer.price));
  };
  const buildings = (): ItemId[] => [...WORK_IDS, ...EMPIRE_SPECIALS].filter((id) => listed(id));
  /** What the specials were when the tray was last drawn: a new chapter's pieces redraw it. */
  let specialsKey = '', askedAt = -Infinity;
  /** The specials, and whether the Tools drawer holds the powers yet (chapter 4). */
  const keyNow = (): string => `${JSON.stringify(empire().specials().map((s) => s.piece))}|${empire().chapter >= TOOLS_FROM ? 'all' : empire().powers().filter((p) => p.held > 0).map((p) => p.power).join()}|${buildings().join(',')}|${kindsNow(empire()).join(',')}|${goldBlockLeft(empire())}`;

  const restart = (node: Element | null | undefined, cls: string): void => {
    if (!node) return;
    node.classList.remove('lc-bump', 'lc-shake');
    void (node as HTMLElement).offsetWidth;
    node.classList.add(cls);
  };

  const api: LightsTray = {
    count,
    side,
    tag,
    empirePieces: true,
    shows: (id) => listed(id),
    decorate(button, id) {
      paintButton(button, id);
      // Stage 3: a power with none held is bought by the tap that picks it up (then it is in hand); short of
      // gold, its price shakes and nothing is picked up.
      const power = powerOf(id);
      if (power)
        button.addEventListener(
          'click',
          (ev) => {
            const offer = offerOf(id);
            if (!offer || offer.held > 0) return;
            const held = button.getAttribute('aria-pressed') === 'true';
            if (!empire().buyPower(power)) {
              ev.stopImmediatePropagation();
              restart(button.querySelector(':scope > .lc-price'), 'lc-shake');
              opts.short?.(ev.clientX, ev.clientY, offer.price);
              return;
            }
            opts.boughtPower?.(power, offer.price);
            paintButton(button, id);
            // Already in hand: it stays there (the tray's own click would put it down).
            if (held) ev.stopImmediatePropagation();
          },
          { capture: true },
        );
    },
    drawerLabel: (id: DrawerId) => (id === 'build' ? t('Blocks') : null),
    attach(t0) {
      trayEl = t0;
      t0.querySelector('.lc-tray-card')?.prepend(side);
      t0.append(tag);
      specialsKey = keyNow();
      api.paint();
    },
    paint() {
      const e = empire();
      const has = opts.shownBlocks?.() ?? e.blocks;
      const n = goldText(has);
      if (countN.textContent !== n) countN.textContent = n;
      count.classList.toggle('lc-blocks-empty', has <= 0);
      // (Home 06a) The price tag: the coin and what one Block costs, where the name was.
      const tagged = tagHere();
      let pill = count.querySelector<HTMLElement>(':scope > .lc-price');
      if (!tagged) pill?.remove();
      else {
        if (!pill) {
          count.append((pill = el('span', { class: 'lc-price', attrs: { 'data-ui': 'blocks-price' } })));
          // It comes in once, while she watches (not on a save opened with it).
          if (painted) pill.classList.add('lc-price-came');
        }
        const html = `${COIN}<span>${goldText(e.blockPrice(1))}</span>`;
        if (pill.innerHTML !== html) pill.innerHTML = html;
      }
      painted = true;
      if (count.classList.contains('lc-priced') !== tagged) {
        count.classList.toggle('lc-priced', tagged);
        count.setAttribute('aria-label', tagged ? t('Blocks: buy more') : t('Blocks'));
      }
      for (const b of trayEl?.querySelectorAll<HTMLElement>('.lc-item[data-item]') ?? []) paintButton(b, b.dataset.item as ItemId);
      if (!tag.hidden) fillTag();
    },
    shake: () => restart(count, 'lc-shake'),
    bump: () => restart(count, 'lc-bump'),
    shakePrice(piece) {
      if (piece) restart(trayEl?.querySelector(`.lc-item[data-item="${piece}"] > .lc-price`), 'lc-shake');
    },
    openTag() {
      opts.opened?.();
      fillTag();
      tag.hidden = false;
      window.addEventListener('pointerdown', outside, true);
    },
    close() {
      if (tag.hidden) return false;
      tag.hidden = true;
      window.removeEventListener('pointerdown', outside, true);
      return true;
    },
    get isOpen() {
      return !tag.hidden;
    },
    slots() {
      const shows = (id: ItemId): boolean => listed(id);
      return Math.max(1, ...DRAWER_IDS.map((d) => drawerItems(d, true).filter((i) => shows(i.id)).length));
    },
    buildings,
    specialsChanged() {
      // (Platform 35: seven times a second. Asked in every frame it was a tenth of all the page made and threw away.)
      const t = performance.now();
      if (t - askedAt < 140) return false;
      askedAt = t;
      const k = keyNow();
      if (k === specialsKey) return false;
      specialsKey = k;
      return true;
    },
    debug() {
      const prices: Record<string, string> = {};
      for (const b of trayEl?.querySelectorAll<HTMLElement>('.lc-item[data-item]') ?? []) {
        const p = b.querySelector('.lc-price');
        if (p) prices[b.dataset.item!] = p.textContent ?? '';
      }
      return { blocks: countN.textContent ?? '', prices, tag: !tag.hidden };
    },
  };
  return api;
}

