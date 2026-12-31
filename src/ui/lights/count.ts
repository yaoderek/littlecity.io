// The count at the top right, where Free build's population number is (design 13): gold with what the town
// earns a minute beside it, and people. Nothing else: no happiness face and no happiness number (Derek,
// 2026-11-30: population only; Platform 08 took them out). The rate is back (Home 10; Derek, 2026-12-13: "It's
// also nice to see the coins per second. I don't know why you removed that": Home 06a had taken it out): small,
// in the count's own ink, there from the moment the gold is (a town earning nothing reads "+0/min"), written
// only when the rate changes, never moving by itself. Where the gold comes from is still the gold card's.
// Free build's own strip is src/ui/stats and is not this file. Owner: Interface.
//
//   ● 1,240 +78/min   👥 23                  the gold opens the gold card; people, The town asks
//   (Home 42: ▣ 43 between them, the Blocks she has, and what her works make a minute beside it once any does: Derek, 2026-12-30)
//   Away 6 hours: 412 gold came in          (a passing line under it)
//
// In chapter 1 there is nothing yet to count: the card holds one line instead, the chapter's goal, and a tap
// on it opens The town asks. From chapter 2 the goal line peeks out under the count for a few seconds when
// the goal moves on (`peek`), and never stays. Its words are never stale (./words.ts goalWords). Gold ticks
// up softly as it arrives (about half a second, however much); what pours in as coins comes on as they land (Home 40).

import { t } from '@/i18n';
import { el } from '../dom';
import type { Empire } from './api';
import { paint } from '@/life/lights/frame/places';
import { stillBox } from '@/life/lights/boxes';
import { helmTarget, tellShown } from '@/life/lights/frame/helm-column';
import { blocksRateText, goalWords, goldText, rateFine, rateText } from './words';
import rest from './rest.lines';
import './lights.css';

/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function setHidden(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

/** A coin, drawn in ink like the tray's icons. */
export const COIN = `<svg class="lc-coin" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.6" fill="#f2c14e" stroke="currentColor" stroke-width="1.8"/><path d="M9.2 9.6c0-1.3 1.2-2 2.8-2s2.8.7 2.8 1.9M14.8 14.4c0 1.3-1.2 2-2.8 2s-2.8-.7-2.8-1.9M12 6v12" fill="none" stroke="#9a6a12" stroke-width="1.4" stroke-linecap="round"/></svg>`;

/** The Empires whose gold has been seen in this sitting: once the count has come it stays. */
const ARRIVED = new WeakSet<object>();

/**
 * The gold count has arrived (Home 06a): the town knows gold (the rules' idea: a seller stands) and has had
 * some: the first load sold, or anything else that paid in gold; a town that has bought Blocks, built up its
 * fire or passed the stall's chapter has had it. Until then nothing on the screen is priced in gold. A fake
 * without `knows` has always had it.
 */
export function goldHere(e: Pick<Empire, 'gold' | 'chapter'> & Partial<Pick<Empire, 'knows' | 'fire'>>): boolean {
  if (!e.knows || ARRIVED.has(e)) return true;
  if (!e.knows('gold')) return false;
  if (!(e.gold > 0 || e.chapter >= 3 || e.knows('buying') || (e.fire?.level ?? 0) > 0)) return false;
  ARRIVED.add(e);
  return true;
}

/** How long a passing line stays, ms (lights.css fades it over the same time). */
const LINE_MS = 6000;

export interface Count {
  readonly el: HTMLElement;
  /** The middle of the coin on the page, CSS pixels: where gathered coins fly to. */
  coinTarget(): [x: number, y: number];
  /** Writes what changed (cheap; once a frame). */
  show(): void;
  /** The gold bumps (gold arrived) or shakes (not enough). */
  bump(gain: boolean): void;
  /** (Home 39) A house joined her roads: the gold a minute glows as it counts up; her `first`, longer. */
  grew(first: boolean): void;
  /** The goal line peeks out under the count for `ms` (from chapter 2; in chapter 1 it is always there). */
  peek(ms: number): void;
  /** On the flat map: the goal line and the passing line are put away (the count itself stays). */
  mapped(on: boolean): void;
  /** One passing line under the count; `stay`: until the next line or `line(null)`. */
  line(text: string | null, stay?: boolean): void;
  /** What is on it (tests, the console). */
  debug(): { gold: string; rate: string; people: string; goal: string | null };
}

export function createCount(empire: () => Empire, opts: { openGold(): void; openAsks(): void; playable?(chapter: number): boolean; aboard?(): number; /** Blocks as the bar shows them. */ blocks?(): number; /** Gold whose coins have not landed yet (Home 40): the number waits for them. */ coming?(): number }): Count {
  const goldN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'gold' } });
  const peopleN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'people' } });
  const rate = el('span', { class: 'lc-rate', attrs: { 'data-ui': 'rate' } });
  // (Home 33) The town at rest: the word by its rate, till the next touch.
  const resting = el('span', { class: 'lc-rate lc-resting', attrs: { 'data-ui': 'resting', hidden: '' }, text: rest.line('rest.resting') });
  const gold = el(
    'button',
    { class: 'lc-stat lc-gold', attrs: { type: 'button', 'data-ui': 'gold-open', 'aria-label': t('Where the gold comes from') }, on: { click: () => opts.openGold() } },
    [el('span', { class: 'lc-stat-glyph', html: paint('coin') }), goldN, rate, resting],
  );
  // (Home 42) Beside it, her Blocks, and what her works make a minute.
  const blocksN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'blocks-have' } });
  const blocksRate = el('span', { class: 'lc-rate', attrs: { 'data-ui': 'blocks-rate', hidden: '' } });
  const blocks = el('span', { class: 'lc-stat', attrs: { title: t('Blocks') } }, [el('span', { class: 'lc-stat-glyph', html: paint('blocks') }), el('span', { class: 'lc-stat-sr', text: `${t('Blocks')} ` }), blocksN, blocksRate]);
  const town = el(
    'button',
    {
      class: 'lc-stat lc-town',
      attrs: { type: 'button', 'data-ui': 'asks-open', 'aria-label': t('The town asks') },
      on: {
        click: (e) => {
          opts.openAsks();
          if ((e as MouseEvent).detail > 0) (e.currentTarget as HTMLElement).blur();
        },
      },
    },
    [el('span', { class: 'lc-stat lc-people' }, [el('span', { class: 'lc-stat-glyph', html: paint('people') }), el('span', { class: 'lc-stat-sr', text: `${t('Residents')} ` }), peopleN])],
  );
  const numbers = el('div', { class: 'lc-card lc-lights-count', attrs: { 'data-ui': 'count' } }, [gold, blocks, town]);
  const goal = el('button', {
    class: 'lc-card lc-lights-goal',
    attrs: { type: 'button', 'data-ui': 'goal-line', title: t('The town asks') },
    on: {
      click: (e) => {
        opts.openAsks();
        // (A click or tap leaves no focus ring on it; the keyboard's still does.)
        if ((e as MouseEvent).detail > 0) goal.blur();
      },
    },
  });
  const passing = el('div', { class: 'lc-lights-line', attrs: { 'data-ui': 'count-line', role: 'status', hidden: '' } });
  const root = el('div', { class: 'lc-lights-hud', attrs: { 'data-ui': 'lights-hud' } }, [numbers, goal, passing]);

  let shown = empire().gold;
  let last = performance.now();
  let lineTimer = 0;
  let peekUntil = 0;
  let peeking = false;
  let onMap = false;
  /** The rate as last written (what its words round to): the words are made again only when it changes. */
  let rateWas = NaN;
  /** (Home 39) The rate as shown: a rise counts up over a moment (never moving but for a change). */
  let rateAt = NaN;
  /** Till when it is said to a tenth: a house's few hundredths are seen to count, then it is whole again. */
  let fineTill = 0;
  let blocksWas = NaN;
  const set = (node: HTMLElement, text: string): void => {
    if (node.textContent !== text) node.textContent = text;
  };

  const api: Count = {
    el: root,
    coinTarget() {
      // (At the helm the town's count is put away: they fly to the one there.)
      const helm = helmTarget('gold');
      if (helm) return helm;
      // (Gold not shown yet: the coins fly to the count itself.)
      const r = stillBox(gold.hidden ? numbers : (gold.firstElementChild ?? gold));
      return [r.left + r.width / 2, r.top + r.height / 2];
    },
    show() {
      const e = empire();
      // Chapter 1: the goal in one line, in the count's place.
      const now = performance.now();
      const opening = e.chapter <= 1;
      setHidden(numbers, opening);
      // (Mend 13: a chapter that cannot be played yet in this build has no goal to show.)
      // (Guide, marked: the goal line is always there, in every chapter: it is the way to "what now?". When
      // the goal moves on it comes in afresh, as it used to peek.)
      // (Home 04: before the first roof is up nothing is on the screen but the note, the bar and the Blocks.)
      const showGoal = !onMap && (opts.playable?.(e.chapter) ?? true) && !(opening && e.homes === 0);
      setHidden(goal, !showGoal);
      const fresh = !opening && now < peekUntil;
      if (fresh !== peeking) {
        peeking = fresh;
        goal.classList.toggle('lc-lights-peek', fresh);
      }
      if (showGoal) set(goal, goalWords(e));
      // A gain ticks up softly; a spend shows at once.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // (Home 40: what is still on its way as coins comes on with each that lands.)
      const coming = opts.coming?.() ?? 0, have = Math.max(0, e.gold - coming);
      if (have <= shown) shown = have;
      else shown = Math.min(have, shown + Math.max(1, (have - shown) * Math.min(1, dt * (coming > 0 ? 24 : 8))));
      set(goldN, goldText(shown));
      // (Home 02, seen: the gold only once the town knows gold; Home 06a: and has had some, so the count comes
      // with the first load sold.) (Home 10: the rate beside it, inside the gold's own button: it comes and goes
      // with the gold, and is written only when its words change.) (Home 10c: the shown rate, which
      // counts what barns and taught gatherers bring in; everything else keeps the steady `rate`.)
      const r = e.shownRate;
      rateAt = rateAt < r && !gold.hidden ? Math.min(r, rateAt + Math.max((r - rateAt) * dt * 5, 0.4 * dt / 60 * 5)) : r;
      const fine = now < fineTill;
      const said = rateAt * 60 < 9.95 || fine ? Math.round(rateAt * 600) / 10 : Math.round(rateAt * 60);
      if (said !== rateWas) {
        rateWas = said;
        set(rate, fine ? rateFine(rateAt) : rateText(rateAt));
      }
      setHidden(resting, !e.resting);
      const made = e.blocksAMinute ?? 0;
      if (made !== blocksWas) {
        blocksWas = made;
        set(blocksRate, blocksRateText(made));
        blocksRate.title = t('Blocks a minute');
        setHidden(blocksRate, made <= 0);
      }
      const has = opts.blocks?.() ?? e.blocks;
      set(blocksN, goldText(has));
      tellShown(shown, has);
      const goldOn = goldHere(e);
      if (gold.hidden === goldOn) {
        setHidden(gold, !goldOn);
        // (It comes in with what is there: the first coin is not counted up from nothing behind a hidden count.)
        if (goldOn) gold.classList.add('lc-gold-came');
      }
      // (Round A, the boats seen: those still aboard a skiff come in to the count as each steps onto the sand.)
      set(peopleN, goldText(Math.max(0, e.people - (opts.aboard?.() ?? 0))));
    },
    peek(ms) {
      peekUntil = performance.now() + ms;
    },
    mapped(on) {
      onMap = on;
      root.classList.toggle('lc-lights-mapped', on);
    },
    grew(first) {
      fineTill = performance.now() + (first ? 2400 : 1500);
      for (const c of ['lc-rate-grew', 'lc-rate-first']) rate.classList.remove(c);
      void rate.offsetWidth;
      rate.classList.add(first ? 'lc-rate-first' : 'lc-rate-grew');
    },
    bump(gain) {
      gold.classList.remove('lc-bump', 'lc-shake');
      void gold.offsetWidth;
      gold.classList.add(gain ? 'lc-bump' : 'lc-shake');
    },
    line(text, stay = false) {
      window.clearTimeout(lineTimer);
      if (text === null) return void passing.setAttribute('hidden', '');
      passing.textContent = text;
      passing.setAttribute('hidden', '');
      void passing.offsetWidth;
      passing.removeAttribute('hidden');
      passing.classList.toggle('lc-line-stays', stay);
      if (!stay) lineTimer = window.setTimeout(() => passing.setAttribute('hidden', ''), LINE_MS);
    },
    debug: () => ({
      gold: goldN.textContent ?? '',
      rate: gold.hidden ? '' : (rate.textContent ?? ''),
      people: peopleN.textContent ?? '',
      goal: goal.hidden ? null : (goal.textContent ?? ''),
    }),
  };
  return api;
}
