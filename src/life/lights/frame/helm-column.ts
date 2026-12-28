// The frame's column at the helm (Home 42): what she has, the places, the Missions, top right where they stand in town
// (src/ui/lights). It took the place of the small buttons beside the chart (Home 31, Sea 48) and of the rolled treasure
// map's own (Sea 42). Owner: Home.
//
//   ● 1,240 +78/min  ▣ 43  👥 18
//   [Treasure N] [Fleet B] [Map M] [Home H]
//   Missions (../fighting/helm-missions)
//
// On a phone the chart keeps its corner and opens the map; Fleet, Home and the treasure map stand under it as pictures, there
// is no count, and the Missions are one line beside the way out.

import type { Empire } from '@/empire/lights-api';
import chartLines from '@/life/lights/sea/chart/chart.lines';
import homeLines from '@/life/lights/fighting/fleet/homeward.lines';
import treasureLines from '@/life/lights/sea/treasure/treasure.lines';
import { goldText, rateText } from '@/ui/lights/words';
import lines from './frame.lines';
import { createPlaces, paint, type PlaceId } from './places';

/** Frames between looks at what she has. */
const LOOK_EVERY = 8;

export interface HelmColumn {
  readonly el: HTMLElement;
  /** Shown at the helm; `ships`: there is a fleet to open; `home`: she may be sent home, is on her way, or neither now. */
  show(on: boolean, o: { ships: boolean; home: 'may' | 'going' | null; map: boolean }): void;
  dispose(): void;
}

let up: HTMLElement | null = null;
/** The rolled treasure map: whether she has one, whether it is unrolled, and what a tap does (../sea/treasure/card.ts). */
let treasure: { has: boolean; open: boolean; act(): void } | null = null;

/** The column on the page, for what stands in it. */
export const helmColumn = (): HTMLElement | null => (up?.isConnected ? up : null);
export const setTreasure = (t: typeof treasure): void => void (treasure = t);
/** Where the treasure map's picture stands, or null. */
export const treasureButton = (): HTMLElement | null => helmColumn()?.querySelector<HTMLElement>('[data-ui="treasure-tag"]') ?? null;

export function mountHelmColumn(parent: HTMLElement, o: { empire: Empire; touch: boolean; map(): void; ship(): void; home(): void }): HelmColumn {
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
  const rate = document.createElement('span');
  rate.className = 'lc-rate';
  gold.after(rate);
  const blocks = part('blocks'), people = part('people');

  const places = createPlaces(
    [
      { id: 'treasure', name: lines.line('frame.treasure'), tip: treasureLines.line('treasure.case'), key: 'N', ui: 'treasure-tag', act: () => treasure?.act() },
      { id: 'ship', name: lines.line('frame.fleet'), tip: chartLines.line('chart.ships'), key: 'B', ui: 'helm-ship', act: o.ship },
      { id: 'map', name: lines.line('frame.map'), tip: chartLines.line('chart.open'), key: 'M', ui: 'helm-map', act: o.map },
      { id: 'home', name: lines.line('frame.home'), tip: homeLines.line('homeward.send'), key: 'H', ui: 'helm-home', act: o.home },
    ],
    { touch },
  );
  if (!touch) el.append(has);
  el.append(places.el);
  parent.append(el);
  up = el;

  let looks = 0, was: 'may' | 'going' | null = null;
  const set = (n: HTMLElement, text: string): void => {
    if (n.textContent !== text) n.textContent = text;
  };
  return {
    el,
    show(on, { ships, home, map }) {
      if (el.hidden === on) el.hidden = !on;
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
      const e = o.empire;
      set(gold, goldText(e.gold));
      set(rate, rateText(e.shownRate));
      set(blocks, goldText(e.blocks));
      set(people, goldText(e.people));
    },
    dispose() {
      el.remove();
      if (up === el) up = null;
    },
  };
}
