// Her fleet's fight while she is not at a helm (Fighting 32; Derek, 2026-12-25: "the fight should continue regardless"):
//
//   out of the view   the raid's red round marker at the screen's edge (./raid-mark.ts), its arrow toward the fight, her
//                     ships' hulls under it; a click takes the view there. On the map it stands on the fight, a click the same.
//                     (Home 41) Its words with it, "The Gull is in a fight": a bare arrow said nothing, and the ship was gone in seconds
//   in the view       over the ship that leads: "Take the helm", her hulls under it; a click takes her helm
//
// The view never goes by itself. Owner: Fighting.

import { el } from '../dom';
import { edgeAt } from './phone/away';
import { clearOf, type Rect } from './raid-mark';
import './raid-mark.css';
import './fight-mark.css';

const ARROW = '<svg viewBox="-12 -12 24 24" aria-hidden="true" focusable="false"><path d="M -8 -8 L 11 0 L -8 8 L -4 0 Z"/></svg>';
const HALF = 22;
/** Pixels its hulls take under the marker, and the marker over the ship it stands on. */
const PIPS = 14, OVER = 34;
const CARDS_EVERY = 12;
const LOW = 1 / 3;

export interface FightMarkShip {
  key: string;
  share: number;
  sunk: boolean;
}

export interface FightMark {
  readonly el: HTMLElement;
  /** Once a frame. `at`: the leading ship on the screen, `top` her mastheads (null: no such fight); `map`: the view is the map; `words`: what it says out of the view. */
  frame(at: { x: number; y: number; top: number } | null, ships: readonly FightMarkShip[], w: number, h: number, map: boolean, words?: string): void;
}

export function createFightMark(o: { there: string; helm: string; go(): void; take(): void; cards(): Rect[]; said(): boolean }): FightMark {
  const round = el('button', { class: 'lc-raid-mark', html: ARROW, attrs: { type: 'button', 'data-ui': 'fight-mark-there', 'aria-label': o.there }, on: { click: () => o.go() } });
  const helm = el('button', { class: 'lc-fight-mark-helm', text: o.helm, attrs: { type: 'button', 'data-ui': 'fight-mark-helm', hidden: '' }, on: { click: () => o.take() } });
  const row = el('div', { class: 'lc-fight-mark-pips' });
  const box = el('div', { class: 'lc-fight-mark', attrs: { 'data-ui': 'fight-mark', 'data-ui-keep': '', hidden: '' } });
  const say = el('div', { class: 'lc-fight-mark-say' });
  box.append(round, helm, row, say);
  // (A press on it is never a click on the town.)
  for (const b of [round, helm]) b.addEventListener('pointerdown', (e) => e.stopPropagation());
  const pic = round.firstElementChild as SVGElement;
  let cards: Rect[] = [], look = 0, sig = '', wide = 0, said = false;
  const pips = (ships: readonly FightMarkShip[]): void => {
    const s = ships.map((q) => `${q.key}:${q.share.toFixed(2)}:${q.sunk ? 1 : 0}`).join('|');
    if (s === sig) return;
    sig = s;
    while (row.children.length > ships.length) row.lastElementChild!.remove();
    ships.forEach((q, i) => {
      let p = row.children[i] as HTMLElement | undefined;
      if (!p) {
        p = el('div', { class: 'lc-fight-mark-pip' });
        p.append(document.createElement('i'));
        row.append(p);
      }
      p.classList.toggle('lc-sunk', q.sunk);
      p.classList.toggle('lc-low', !q.sunk && q.share <= LOW);
      (p.firstElementChild as HTMLElement).style.transform = `scaleX(${(q.sunk ? 0 : q.share).toFixed(3)})`;
    });
  };
  return {
    el: box,
    frame(at, ships, w, h, map, words = '') {
      if (!at) {
        box.hidden = true;
        return void (look = 0);
      }
      pips(ships);
      const m = 24;
      const off = !(at.x >= m && at.x <= w - m && at.y >= m && at.y <= h - m);
      const near = !off && !map;
      if (round.hidden !== near) round.hidden = near;
      if (look-- <= 0) {
        look = CARDS_EVERY;
        cards = o.cards();
        said = o.said();
      }
      // (Look 09: the guide's hand may say the same words over the same ship: once is enough, and her hulls would hang in the air alone.)
      if (box.hidden !== (near && said)) box.hidden = near && said;
      if (box.hidden) return;
      if (helm.hidden === near) helm.hidden = !near;
      // (On its ship it lies under the cards, ./finds.css; at the edge it keeps off them by itself.)
      if (box.classList.contains('lc-fight-mark-here') === off) box.classList.toggle('lc-fight-mark-here', !off);
      const e = off ? edgeAt(at.x, at.y, w, h, { left: 40, right: 40, top: 34, bottom: 34 + PIPS }) : { x: at.x, y: Math.max(120, Math.min(at.top, at.y) - OVER), turn: 90 };
      const p = off ? clearOf(e, w, h, cards) : e;
      box.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y - (near ? 14 : HALF))}px)`;
      if (say.hidden !== near) say.hidden = near;
      if (near) return;
      pic.style.rotate = `${Math.round(e.turn)}deg`;
      if (say.textContent !== words) {
        say.textContent = words;
        wide = say.offsetWidth;
      }
      // (Above it low on the screen, under it high up; all of it on the screen.)
      const half = wide / 2 + 8, up = p.y > h / 2;
      say.style.transform = `translate(${Math.round(Math.max(half, Math.min(w - half, p.x)) - p.x - wide / 2)}px, ${up ? -34 : HALF * 2 + PIPS + 8}px)`;
    },
  };
}
