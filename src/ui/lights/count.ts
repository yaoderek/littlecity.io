// The count at the top right, where Free build's population number is (design 13): gold with its rate beside
// it, people, the happiness face and its number. Nothing else. Owner: Interface.
//
//   ● 1,240 +3.2/s   👥 23   ☺ 62          the gold opens the gold card; people and the face, The town asks
//   Away 6 hours: 412 gold came in          (a passing line under it)
//
// In chapter 1 there is nothing yet to count: the card holds one line instead, the chapter's goal, and a tap
// on it opens The town asks. From chapter 2 the goal line peeks out under the count for a few seconds when
// the goal moves on (`peek`), and never stays. Its words are never stale (./words.ts goalWords). Gold ticks
// up softly as it arrives (about half a second, however much).

import { t } from '@/i18n';
import { el } from '../dom';
import type { Idea } from '@/empire/lights-api';
import type { Empire } from './api';
import { faceOf, goalWords, goldText, HAPPY_NUMBER_FROM, rateText } from './words';
import './lights.css';

/** A coin, drawn in ink like the tray's icons. */
export const COIN = `<svg class="lc-coin" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.6" fill="#f2c14e" stroke="currentColor" stroke-width="1.8"/><path d="M9.2 9.6c0-1.3 1.2-2 2.8-2s2.8.7 2.8 1.9M14.8 14.4c0 1.3-1.2 2-2.8 2s-2.8-.7-2.8-1.9M12 6v12" fill="none" stroke="#9a6a12" stroke-width="1.4" stroke-linecap="round"/></svg>`;

const PEOPLE =
  `<svg class="lc-stat-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ` +
  `stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">` +
  '<circle cx="17" cy="16" r="6"/><path d="M6 40c0-9 5-14 11-14s11 5 11 14"/>' +
  '<circle cx="34" cy="19" r="5"/><path d="M30 28c6-2 12 2 12 12"/></g></svg>';

/** The happiness face in ink: its mouth turns with the number. */
function face(kind: 'glad' | 'plain' | 'sad'): string {
  const mouth = kind === 'glad' ? 'M16 28c3 4 13 4 16 0' : kind === 'plain' ? 'M17 30h14' : 'M16 32c3-4 13-4 16 0';
  return (
    `<svg class="lc-stat-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ` +
    `stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">` +
    `<circle cx="24" cy="24" r="15" fill="${kind === 'glad' ? '#f6dd8c' : kind === 'plain' ? '#f1e6c6' : '#d9d3c4'}"/>` +
    `<circle cx="18.5" cy="20" r="1.6" fill="currentColor"/><circle cx="29.5" cy="20" r="1.6" fill="currentColor"/>` +
    `<path d="${mouth}"/></g></svg>`
  );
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
  /** The goal line peeks out under the count for `ms` (from chapter 2; in chapter 1 it is always there). */
  peek(ms: number): void;
  /** On the flat map: the goal line and the passing line are put away (the count itself stays). */
  mapped(on: boolean): void;
  /** One passing line under the count; `stay`: until the next line or `line(null)`. */
  line(text: string | null, stay?: boolean): void;
  /** What is on it (tests, the console). */
  debug(): { gold: string; rate: string; people: string; happy: string; goal: string | null };
}

export function createCount(empire: () => Empire, opts: { openGold(): void; openAsks(): void; playable?(chapter: number): boolean; aboard?(): number }): Count {
  const goldN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'gold' } });
  const rate = el('span', { class: 'lc-rate', attrs: { 'data-ui': 'rate' } });
  const peopleN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'people' } });
  const happyN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'happiness' } });
  const happyGlyph = el('span', { class: 'lc-stat-glyph' });
  const happy = el('span', { class: 'lc-stat lc-happy' }, [happyGlyph, el('span', { class: 'lc-stat-sr', text: `${t('Happiness')} ` }), happyN]);
  const gold = el(
    'button',
    { class: 'lc-stat lc-gold', attrs: { type: 'button', 'data-ui': 'gold-open', 'aria-label': t('Where the gold comes from') }, on: { click: () => opts.openGold() } },
    [el('span', { class: 'lc-stat-glyph', html: COIN }), goldN, rate],
  );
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
    [
      el('span', { class: 'lc-stat lc-people' }, [el('span', { class: 'lc-stat-glyph', html: PEOPLE }), el('span', { class: 'lc-stat-sr', text: `${t('Residents')} ` }), peopleN]),
      happy,
    ],
  );
  const numbers = el('div', { class: 'lc-card lc-lights-count', attrs: { 'data-ui': 'count' } }, [gold, town]);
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
  let faceWas = '';
  let peekUntil = 0;
  let peeking = false;
  let onMap = false;
  const set = (node: HTMLElement, text: string): void => {
    if (node.textContent !== text) node.textContent = text;
  };

  const api: Count = {
    el: root,
    coinTarget() {
      // (Gold not shown yet: the coins fly to the count itself.)
      const r = gold.hidden ? numbers.getBoundingClientRect() : (gold.querySelector('.lc-coin')?.getBoundingClientRect() ?? gold.getBoundingClientRect());
      return [r.left + r.width / 2, r.top + r.height / 2];
    },
    show() {
      const e = empire();
      // Chapter 1: the goal in one line, in the count's place.
      const now = performance.now();
      const opening = e.chapter <= 1;
      numbers.hidden = opening;
      // (Mend 13: a chapter that cannot be played yet in this build has no goal to show.)
      // (Guide, marked: the goal line is always there, in every chapter: it is the way to "what now?". When
      // the goal moves on it comes in afresh, as it used to peek.)
      // (Home 04: before the first roof is up nothing is on the screen but the note, the bar and the Blocks.)
      const showGoal = !onMap && (opts.playable?.(e.chapter) ?? true) && !(opening && e.homes === 0);
      goal.hidden = !showGoal;
      const fresh = !opening && now < peekUntil;
      if (fresh !== peeking) {
        peeking = fresh;
        goal.classList.toggle('lc-lights-peek', fresh);
      }
      if (showGoal) set(goal, goalWords(e));
      // A gain ticks up softly; a spend shows at once.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (e.gold <= shown) shown = e.gold;
      else shown = Math.min(e.gold, shown + Math.max(1, (e.gold - shown) * Math.min(1, dt * 8)));
      set(goldN, goldText(shown));
      // (Home 02, seen: the gold only once the town knows gold, its rate only while there is one, and the
      // face only once a wish has been answered. A fake without `knows` shows them all, as before.)
      const knows = (idea: Idea): boolean => (e as Partial<Pick<Empire, 'knows'>>).knows?.(idea) ?? true;
      const goldOn = knows('gold');
      if (gold.hidden === goldOn) gold.hidden = !goldOn;
      const r = rateText(e.rate);
      const still = e.rate < 0.05;
      if (rate.hidden !== still) rate.hidden = still;
      set(rate, still ? '' : r);
      // (Round A, the boats seen: those still aboard a skiff come in to the count as each steps onto the sand.)
      set(peopleN, goldText(Math.max(0, e.people - (opts.aboard?.() ?? 0))));
      // (Mend 6: below twenty people the happiness is only its face.)
      const number = e.people >= HAPPY_NUMBER_FROM;
      happyN.hidden = !number;
      set(happyN, number ? String(Math.round(e.happiness)) : '');
      // The face once a wish has been answered, or from chapter 5, whose goal asks for a happy town.
      const faceOn = knows('wish') || e.chapter >= 5;
      if (happy.hidden === faceOn) happy.hidden = !faceOn;
      const f = faceOf(e.happiness);
      if (f !== faceWas) {
        faceWas = f;
        happyGlyph.innerHTML = face(f);
      }
    },
    peek(ms) {
      peekUntil = performance.now() + ms;
    },
    mapped(on) {
      onMap = on;
      root.classList.toggle('lc-lights-mapped', on);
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
      rate: rate.textContent ?? '',
      people: peopleN.textContent ?? '',
      happy: happyN.textContent ?? '',
      goal: goal.hidden ? null : (goal.textContent ?? ''),
    }),
  };
  return api;
}
