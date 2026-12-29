// (Look 04) The Empire's town on a phone: the world fills the screen, one short line of text at most, everything else a
// picture to tap. Derek, 2026-12-22: "Phone is cooked also, the layout is completely unplayable, there's way too much
// text onscreen." Owner: Look.
//
//   ┌──────────────────────────┐
//   │ (≡)     ● 1,240 ▣ 43 👥 23 │   the menu; what she has in one pill; the places; the Missions on
//   │      [Book Fleet Map Home] │   one line, the picked one's: a tap opens the list
//   │      Bring the cargo to… │
//   │          world           │
//   │     Pick the House  ×    │   the guide's step, five words at most, gone when done (./hint.ts)
//   │ (⌂)(♣)(⚒)        − 1 +   │   the drawers as pictures; undo at their end while there is something to undo
//   │ 12 | 🏠 🪵 🏪 …       (◐) │   one row; a piece's name comes up over it as it is tapped
//   └──────────────────────────┘
//
// The cards are sheets from the bottom (./sheets.ts). Only where `touchLook()` says so (./look.ts); the class `lc-touch`
// on the interface's root turns every rule of ./phone.css on, so a mouse's screen is as it was.

import { el } from '../../dom';
import { icon } from '../../icons';
import type { Missions } from '../missions/missions';
import { touchLook, TOUCH_LOOK } from './look';
import { drawnSheets } from './sheets';
import './phone.css';

export interface Phone {
  /** Laid out for a finger now. */
  readonly on: boolean;
  attach(root: HTMLElement): void;
  /** The Missions back to their one line; true if they were open. */
  close(): boolean;
  /** Once a frame. */
  frame(map: boolean): void;
  dispose(): void;
}

/** The drawers' pictures, for their tabs. */
const TAB: Readonly<Record<string, string>> = { build: 'marble', buildings: 'stall', harbour: 'lighthouse', defence: 'cannon', nature: 'tree', tools: 'mend', mischief: 'bomb' };
/** A piece's name stays over it this long after the tap (ms). */
const NAME_MS = 1300;
/** Frames between looks at what is open. */
const LOOK_EVERY = 4;

export function createPhone(o: { missions: Missions }): Phone {
  let root: HTMLElement | null = null;
  let mapped = false;
  let frames = 0;
  const offs: (() => void)[] = [];

  // ── the tray: its tabs as pictures, a piece's name over it as it is tapped ──
  const tabs = (tray: HTMLElement): void => {
    for (const tab of tray.querySelectorAll<HTMLElement>('.lc-tab[data-drawer]')) {
      if (tab.querySelector('.lc-tab-pic')) continue;
      tab.setAttribute('aria-label', tab.textContent ?? '');
      tab.append(el('span', { class: 'lc-tab-pic', html: icon(TAB[tab.dataset.drawer!] ?? 'house') }));
    }
  };
  const name = el('div', { class: 'lc-phone-name', attrs: { 'data-ui': 'phone-name', 'aria-hidden': 'true', hidden: '' } });
  let nameTimer = 0;
  const sayName = (item: HTMLElement): void => {
    const words = item.querySelector('.lc-btn-label')?.textContent;
    const host = root?.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    if (!words || !host || r.width < 1) return;
    name.textContent = words;
    name.hidden = true;
    void name.offsetWidth;
    name.hidden = false;
    const w = name.offsetWidth;
    const x = Math.min(Math.max(8, r.left - host.left + r.width / 2 - w / 2), host.width - w - 8);
    name.style.transform = `translate(${Math.round(x)}px, ${Math.round(r.top - host.top - name.offsetHeight - 5)}px)`;
    window.clearTimeout(nameTimer);
    nameTimer = window.setTimeout(() => (name.hidden = true), NAME_MS);
  };

  const api: Phone = {
    get on() {
      return touchLook();
    },
    attach(r) {
      root = r;
      const query = matchMedia(TOUCH_LOOK);
      const fit = (): void => {
        r.classList.toggle('lc-touch', query.matches);
        if (!query.matches) api.close();
      };
      fit();
      query.addEventListener('change', fit);
      offs.push(() => query.removeEventListener('change', fit));
      r.append(name);
      const tray = r.querySelector<HTMLElement>('.lc-tray');
      if (tray) {
        tabs(tray);
        const onTap = (e: Event): void => {
          const item = e.target instanceof Element ? e.target.closest<HTMLElement>('.lc-item[data-item]') : null;
          if (item && touchLook()) sayName(item);
        };
        tray.addEventListener('click', onTap, true);
        offs.push(() => tray.removeEventListener('click', onTap, true));
      }
      offs.push(
        drawnSheets(r, (s) => {
          // (The Almanac has no button of its own to close it: its round button does.)
          if (s.matches('.lc-recipe-sheet')) return void r.querySelector<HTMLElement>('[data-ui="almanac-open"][aria-expanded="true"]')?.click();
          s.querySelector<HTMLElement>('.lc-welcome-close')?.click();
        }),
      );
    },
    close: () => touchLook() && o.missions.open(false),
    frame(map) {
      if (map !== mapped) {
        mapped = map;
        if (map) o.missions.open(false);
      }
      if ((frames = (frames + 1) % LOOK_EVERY) !== 0 || !root || !touchLook()) return;
      // The tray, the note and the buttons step back under a sheet.
      const card = !!root.querySelector('.lc-lights-card:not([hidden]), .lc-almanac:not([hidden])');
      if (root.classList.contains('lc-sheeted') !== card) root.classList.toggle('lc-sheeted', card);
    },
    dispose() {
      for (const off of offs) off();
      window.clearTimeout(nameTimer);
      root?.classList.remove('lc-touch', 'lc-sheeted');
      root?.querySelectorAll('.lc-tab-pic').forEach((n) => n.remove());
      name.remove();
    },
  };
  return api;
}
