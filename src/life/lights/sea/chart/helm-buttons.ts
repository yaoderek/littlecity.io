// The buttons beside the helm's small chart (Home 31; Derek, 2026-12-24): the world map (M), and the ship menu: ship, shop,
// fleet and trade in one place (B); and (Sea 48) home (H): the ship she steers sails there by herself. Owner: Sea. The rolled
// treasure map (N) stands after them (../treasure/card.ts).
//
// The treasure map's button in size and look. On a phone the chart itself opens the map, and the ship menu's button stands
// under it; no keys are written there.

import lines from './chart.lines';
import homeLines from '@/life/lights/fighting/fleet/homeward.lines';
import { HOME_ART } from './home-art';
import { SHIP_ART } from './ship-art';

const MAP_ART =
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 6.200l5.900-1.900 6.600 2.100 5.900-2v11.600l-5.900 2.100-6.600-2.200-5.900 2z" fill="#cfe6ee"/><path d="M5.200 12.800q1.700-3.300 4.700-2.600 2.200-2 4.600-.5 3 .5 2.300 3.500-1.900 2.700-5.400 1.900-4 1.100-6.200-2.300z" fill="#b9d58a" stroke-width="1.100"/><path d="M8.700 4.500v13.300M15.300 6.500v13.200" opacity=".5" stroke-width="1"/></svg>'.replace(/(\.\d)00/g, '$1');

export interface HelmButtons {
  /** Shown at the helm; `ships`: there is a ship menu to open; `home`: she may be sent home, is on her way, or neither. */
  show(on: boolean, ships: boolean, home: 'may' | 'going' | null): void;
  dispose(): void;
}

export function mountHelmButtons(parent: HTMLElement, o: { touch: boolean; map(): void; ship(): void; home(): void }): HelmButtons {
  const make = (ui: string, art: string, key: string, word: string, act: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `lc-helm-btn${o.touch ? ' lc-helm-btn-touch' : ''}`;
    b.dataset.ui = ui;
    b.title = o.touch ? word : `${word} (${key})`;
    b.setAttribute('aria-label', word);
    b.innerHTML = `${art}<i>${key}</i>`;
    b.hidden = true;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      b.blur();
      act();
    });
    parent.appendChild(b);
    return b;
  };
  const map = make('helm-map', MAP_ART, 'M', lines.line('chart.open'), o.map);
  const ship = make('helm-ship', SHIP_ART, 'B', lines.line('chart.ships'), o.ship);
  const home = make('helm-home', HOME_ART, 'H', homeLines.line('homeward.send'), o.home);
  let was: string | null = null;
  const set = (b: HTMLElement, off: boolean): void => {
    if (b.hidden !== off) b.hidden = off;
  };
  return {
    show(on, ships, back) {
      set(map, !on);
      set(ship, !on || !ships);
      set(home, !on || !back);
      if (back && back !== was) {
        const w = homeLines.line((was = back) === 'going' ? 'homeward.stay' : 'homeward.send');
        home.title = o.touch ? w : `${w} (H)`;
        home.setAttribute('aria-label', w);
        home.classList.toggle('lc-helm-btn-on', back === 'going');
      }
    },
    dispose() {
      map.remove();
      ship.remove();
      home.remove();
    },
  };
}
