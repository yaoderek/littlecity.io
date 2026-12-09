// Coins, people and the rank's name (design 6.4, anti-goals: nothing else on screen), where Free build
// shows its population number: one small card at the top right. The coin count is where collected coins
// fly to; a tap on the people count opens "The town asks". Owner: Interface.
//
//   ● 412   👥 23   Hamlet
//   Away 6 hours: 412 coins waiting        (a few seconds, on coming back; no card)

import type { EmpireStage } from '@/empire/api';
import { t } from '@/i18n';
import { el } from '../dom';
import { COIN, coins } from './counts';
import { rankName } from './ranks';
import './empire.css';

const PEOPLE =
  `<svg class="lc-stat-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ` +
  `stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">` +
  '<circle cx="17" cy="16" r="6"/><path d="M6 40c0-9 5-14 11-14s11 5 11 14"/>' +
  '<circle cx="34" cy="19" r="5"/><path d="M30 28c6-2 12 2 12 12"/></g></svg>';

/** How long the away line stays, ms (empire.css fades it over the same time). */
const AWAY_MS = 6000;
/** Shorter than this away is not worth a line. */
const AWAY_LEAST_MS = 15 * 60_000;

/** "Away 6 hours: 412 coins waiting" (minutes under an hour). */
export function awayLine(ms: number, waiting: number): string {
  const hours = ms / 3_600_000;
  // Two days and more in days ("Away 960 hours" after forty days).
  const away =
    hours < 1
      ? t({ one: 'Away {n} minute', other: 'Away {n} minutes' }, { n: Math.max(1, Math.round(ms / 60_000)) })
      : hours < 48
        ? t({ one: 'Away {n} hour', other: 'Away {n} hours' }, { n: Math.round(hours) })
        : t({ one: 'Away {n} day', other: 'Away {n} days' }, { n: Math.round(hours / 24) });
  return waiting > 0 ? t({ one: '{away}: {n} coin waiting', other: '{away}: {n} coins waiting' }, { away, n: waiting }) : away;
}

export interface EmpireHud {
  readonly el: HTMLElement;
  /** The middle of the coin count on the page, CSS pixels: where collected coins fly to. */
  coinTarget(): [x: number, y: number];
  /** The coins, people and rank again (cheap: writes only what changed). */
  show(): void;
  /** The coin count bumps (coins arrived) or shakes (not enough). */
  bump(gain: boolean): void;
  /** Shows the away line under the coins, if the time away was long enough. True if shown. */
  away(ms: number, waiting: number): boolean;
  /** One passing line under the coins (a raid's end), as the away line shows; `stay`: until the next line or `line(null)`. */
  line(text: string | null, tone?: 'loss' | 'gain' | 'hint', stay?: boolean): void;
  /** A small tick at the coin count: coins taken in a sack (red, −40) or a sack recovered (gold, +40). */
  tick(delta: number): void;
}

export function createHud(stage: EmpireStage, opts: { openAsks(): void }): EmpireHud {
  const coinN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'coins' } });
  const peopleN = el('span', { class: 'lc-stat-n', attrs: { 'data-ui': 'people' } });
  const rank = el('span', { class: 'lc-rank', attrs: { 'data-ui': 'rank' } });
  const ticks = el('span', { class: 'lc-coin-ticks', attrs: { 'aria-hidden': 'true' } });
  const coinChip = el('span', { class: 'lc-stat lc-coins' }, [el('span', { class: 'lc-stat-glyph', html: COIN }), el('span', { class: 'lc-stat-sr', text: `${t('Coins')} ` }), coinN, ticks]);
  const people = el(
    'button',
    {
      class: 'lc-stat lc-people',
      attrs: { type: 'button', 'data-ui': 'asks-open', 'aria-label': t('The town asks') },
      on: { click: () => opts.openAsks() },
    },
    [el('span', { class: 'lc-stat-glyph', html: PEOPLE }), el('span', { class: 'lc-stat-sr', text: `${t('Residents')} ` }), peopleN],
  );
  const line = el('div', { class: 'lc-away', attrs: { 'data-ui': 'away', role: 'status', hidden: '' } });
  const root = el('div', { class: 'lc-empire-hud', attrs: { 'data-ui': 'empire-hud' } }, [el('div', { class: 'lc-card lc-empire-stats' }, [coinChip, people, rank]), line]);
  let awayTimer = 0;

  const set = (node: HTMLElement, text: string): void => {
    if (node.textContent !== text) node.textContent = text;
  };
  const restart = (node: HTMLElement, cls: string): void => {
    node.classList.remove('lc-bump', 'lc-shake');
    void node.offsetWidth;
    node.classList.add(cls);
  };

  const api: EmpireHud = {
    el: root,
    coinTarget() {
      const r = coinChip.getBoundingClientRect();
      return [r.left + 14, r.top + r.height / 2];
    },
    show() {
      set(coinN, coins(stage.state.coins));
      set(peopleN, coins(stage.people));
      set(rank, rankName(stage.state.rank));
    },
    bump(gain) {
      restart(coinChip, gain ? 'lc-bump' : 'lc-shake');
    },
    away(ms, waiting) {
      if (!(ms >= AWAY_LEAST_MS)) return false;
      api.line(awayLine(ms, waiting));
      return true;
    },
    line(text, tone, stay = false) {
      window.clearTimeout(awayTimer);
      if (text === null) return void line.setAttribute('hidden', '');
      line.textContent = text;
      line.dataset.tone = tone ?? '';
      // Again from the start, if one is still showing.
      line.setAttribute('hidden', '');
      void line.offsetWidth;
      line.removeAttribute('hidden');
      line.classList.toggle('lc-away-stays', stay);
      if (!stay) awayTimer = window.setTimeout(() => line.setAttribute('hidden', ''), AWAY_MS);
    },
    tick(delta) {
      if (delta === 0) return;
      const node = el('span', { class: `lc-coin-tick ${delta < 0 ? 'lc-tick-loss' : 'lc-tick-gain'}`, text: `${delta < 0 ? '−' : '+'}${coins(Math.abs(delta))}` });
      node.addEventListener('animationend', () => node.remove());
      window.setTimeout(() => node.remove(), 2000);
      ticks.append(node);
    },
  };
  return api;
}
