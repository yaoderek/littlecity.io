// The frame's column at the helm (Home 42): what she has, the places, the Missions, top right where they stand in town
// (src/ui/lights). It took the place of the small buttons beside the chart (Home 31, Sea 48) and of the rolled treasure
// map's own (Sea 42). Owner: Home.
//
//   ● 1,240 +78/min  ▣ 43 +6/min  👥 18
//   [Treasure N] [Fleet B] [Map M] [Home H]
//   Missions (src/ui/lights/missions)
//
// (Home 43) What is earned at sea flies to the count here (../gold.system.ts), and its number is the town's own
// (src/ui/lights/count.ts tells it, `tellShown`): one number, which waits for the coins wherever it is read. Where there is no
// count (a phone, a flight) it comes for those seconds, its gold and Blocks alone.
//
// On a phone the chart keeps its corner and opens the map; Fleet, Home and the treasure map stand under it as pictures, and the Missions are one line beside the way out.

import type { Empire } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import { stillBox } from '@/life/lights/boxes';
import { comingNow } from '@/life/lights/gold.system';
import chartLines from '@/life/lights/sea/chart/chart.lines';
import homeLines from '@/life/lights/fighting/fleet/homeward.lines';
import treasureLines from '@/life/lights/sea/treasure/treasure.lines';
import { blocksRateText, goldText, rateText } from './numbers';
import lines from './frame.lines';
import { createPlaces, paint, type PlaceId } from './places';

/** The count stays this long after the last coin where it only passes (ms). */
const STAYS = 1600;
/** Frames between looks at what she has. */
const LOOK_EVERY = 8;

export interface HelmColumn {
  readonly el: HTMLElement;
  /** Shown at the helm; `ships`: there is a fleet to open; `home`: she may be sent home, is on her way, or neither now. */
  /** `flies`: she is off the helm but in the picture (a plane, a missile): the count may come alone. */
  show(on: boolean, o: { ships: boolean; home: 'may' | 'going' | null; map: boolean; flies: boolean }): void;
  dispose(): void;
}

let up: HTMLElement | null = null;
/** The rolled treasure map: whether she has one, whether it is unrolled, and what a tap does (../sea/treasure/card.ts). */
let treasure: { has: boolean; open: boolean; act(): void } | null = null;

let shown: { gold: number; blocks: number } | null = null;
/** The gold and the Blocks as the count shows them now (null: there is no count). */
export const tellShown = (gold: number, blocks: number): void => {
  shown ??= { gold, blocks };
  [shown.gold, shown.blocks] = [gold, blocks];
};
const counts: Partial<Record<'gold' | 'blocks', HTMLElement>> = {};
/** The middle of the coin, or of the Blocks, in the helm's count (CSS pixels of the page); null: it is not there. */
export function helmTarget(what: 'gold' | 'blocks'): [number, number] | null {
  const n = counts[what];
  if (!up || up.hidden || !n?.isConnected || n.closest('[hidden]')) return null;
  const r = stillBox(n.firstElementChild!);
  return r.width > 0 ? [r.left + r.width / 2, r.top + r.height / 2] : null;
}
/** Some of it landed. */
export function bumpHelm(what: 'gold' | 'blocks'): void {
  const n = counts[what];
  if (!up || up.hidden || !n) return;
  n.classList.remove('lc-bump');
  void n.offsetWidth;
  n.classList.add('lc-bump');
}

/** The column on the page, for what stands in it. */
export const helmColumn = (): HTMLElement | null => (up?.isConnected ? up : null);
export const setTreasure = (t: typeof treasure): void => void (treasure = t);
/** Where the treasure map's picture stands, or null. */
export const treasureButton = (): HTMLElement | null => helmColumn()?.querySelector<HTMLElement>('[data-ui="treasure-tag"]') ?? null;

export function mountHelmColumn(parent: HTMLElement, o: { empire: Empire; stage: LifeStage; touch: boolean; map(): void; ship(): void; home(): void }): HelmColumn {
  const { touch } = o;
  const el = document.createElement('div');
  el.className = `lc-helm-column${touch ? ' lc-helm-column-touch' : ''}`;
  el.dataset.ui = 'helm-column';
  el.hidden = true;
  // Never a shot or a turn of the view: a press here stays here.
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'click', 'wheel'] as const) el.addEventListener(ev, (e) => e.stopPropagation());

  const has = document.createElement('div');
  has.className = 'lc-card lc-lights-count';
  has.dataset.ui = 'helm-count';
  const part = (picture: string): HTMLElement => {
    const s = document.createElement('span');
    s.className = 'lc-stat';
    s.innerHTML = `<span class="lc-stat-glyph">${paint(picture)}</span><span class="lc-stat-n"></span>`;
    has.append(s);
    return s.lastElementChild as HTMLElement;
  };
  const gold = part('coin');
  const rateBy = (n: HTMLElement): HTMLElement => {
    const s = document.createElement('span');
    s.className = 'lc-rate';
    n.after(s);
    return s;
  };
  const rate = rateBy(gold), blocks = part('blocks'), blocksRate = rateBy(blocks), people = part('people');
  [counts.gold, counts.blocks] = [gold.parentElement!, blocks.parentElement!];

  const places = createPlaces(
    [
      { id: 'treasure', name: lines.line('frame.treasure'), tip: treasureLines.line('treasure.case'), key: 'N', ui: 'treasure-tag', act: () => treasure?.act() },
      { id: 'ship', name: lines.line('frame.fleet'), tip: chartLines.line('chart.ships'), key: 'B', ui: 'helm-ship', act: o.ship },
      { id: 'map', name: lines.line('frame.map'), tip: chartLines.line('chart.open'), key: 'M', ui: 'helm-map', act: o.map },
      { id: 'home', name: lines.line('frame.home'), tip: homeLines.line('homeward.send'), key: 'H', ui: 'helm-home', act: o.home },
    ],
    { touch },
  );
  has.hidden = touch;
  el.append(has, places.el);
  parent.append(el);
  up = el;

  let looks = 0, was: 'may' | 'going' | null = null, came = -Infinity, goldWas = NaN, blocksWas = NaN;
  const set = (n: HTMLElement, text: string): void => {
    if (n.textContent !== text) n.textContent = text;
  };
  return {
    el,
    show(on, { ships, home, map, flies }) {
      const now = performance.now();
      if (comingNow(o.stage)) came = now;
      const passing = (touch || !on) && (on || flies) && now - came < STAYS, count = passing || (on && !touch);
      if (el.hidden === (on || passing)) el.hidden = !(on || passing);
      if (has.hidden === count) has.hidden = !count;
      has.classList.toggle('lc-count-passing', passing);
      el.classList.toggle('lc-helm-column-passing', passing && !on);
      const e = o.empire;
      if (count) {
        const g = shown?.gold ?? e.gold, b = shown?.blocks ?? e.blocks;
        if (g !== goldWas) set(gold, goldText((goldWas = g)));
        if (b !== blocksWas) set(blocks, goldText((blocksWas = b)));
      }
      if (!on) return void (looks = 0);
      const ids: PlaceId[] = [];
      if (treasure?.has) ids.push('treasure');
      if (ships) ids.push('ship');
      if (!touch) ids.push('map');
      ids.push('home');
      places.show(ids, home === 'going' ? 'home' : treasure?.has && treasure.open ? 'treasure' : map ? 'map' : null);
      places.rest('home', home === null);
      if (home && home !== was) places.say('home', homeLines.line((was = home) === 'going' ? 'homeward.stay' : 'homeward.send'));
      if (touch || looks++ % LOOK_EVERY) return;
      set(rate, rateText(e.shownRate));
      const made = e.blocksAMinute ?? 0;
      blocksRate.hidden = made <= 0;
      set(blocksRate, blocksRateText(made));
      set(people, goldText(e.people));
    },
    dispose() {
      el.remove();
      if (up === el) up = null;
      shown = null;
    },
  };
}
