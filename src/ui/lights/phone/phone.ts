// (Look 04) The Empire's town on a phone: the world fills the screen, one short line of text at most, everything else a
// picture to tap. Derek, 2026-12-22: "Phone is cooked also, the layout is completely unplayable, there's way too much
// text onscreen." Owner: Look.
//
//   ┌──────────────────────────┐
//   │ (≡)     ● 1,240 ▣ 43 👥 23 │   the menu; what she has in one pill; the places; the Missions, a dot when there is a
//   │      [Book Fleet Map Home] │   new one
//   │                     (☑)• │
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
import type { Logbook } from '../logbook';
import start from '../guide/start.lines';
import { touchLook, TOUCH_LOOK } from './look';
import { drawnSheets } from './sheets';
import './phone.css';

export interface Phone {
  /** Laid out for a finger now. */
  readonly on: boolean;
  /** The round Missions button and its dot (the column on the right, under the places). */
  readonly missions: HTMLElement;
  attach(root: HTMLElement): void;
  /** The Missions' sheet, up. */
  openMissions(): void;
  /** The Missions' sheet put away; true if it was open. */
  close(): boolean;
  /** Once a frame. */
  frame(map: boolean): void;
  dispose(): void;
}

/** The Missions: a small scroll, its first line ticked. */
const SCROLL =
  '<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">' +
  '<path d="M11.4 10.6 L35.6 9.8 L36.8 38.2 L12.4 38.8 Z" fill="#fffaf0"/><path d="M8.8 7.4 Q24 5 38.8 6.8 Q41.6 9.6 38.6 12 Q24 10.4 9 12.6 Q6.4 10 8.8 7.4 Z" fill="#e2b27a"/>' +
  '<path d="M9.6 36.4 Q24 34.2 39.4 35.8 Q42 38.8 39.2 41 Q24 39.6 9.8 41.6 Q7 39 9.6 36.4 Z" fill="#e2b27a"/>' +
  '<path stroke="#5e9c4b" stroke-width="3" d="M15.6 18.6 L18 21 L22.2 16"/><path stroke-width="1.8" d="M25.4 19 L32.6 18.8 M16 26.4 L21 26.2 M25.4 26.4 L32.6 26.2 M16 31.4 L20.4 31.3 M25.4 31.4 L30.6 31.3"/></g></svg>';
/** The drawers' pictures, for their tabs. */
const TAB: Readonly<Record<string, string>> = { build: 'marble', buildings: 'windmill', nature: 'tree', tools: 'mend', mischief: 'bomb' };
/** A piece's name stays over it this long after the tap (ms). */
const NAME_MS = 1300;
/** Frames between looks at what is open. */
const LOOK_EVERY = 4;

export function createPhone(o: { logbook: Logbook }): Phone {
  let root: HTMLElement | null = null;
  let mapped = false;
  let frames = 0;
  const offs: (() => void)[] = [];

  // ── the Missions: a round button, a dot when there is a new one, a sheet ──
  const dot = el('i', { class: 'lc-phone-dot', attrs: { hidden: '', 'data-ui': 'missions-dot' } });
  const missionsButton = el('button', { class: 'lc-btn lc-round', html: `<span class="lc-btn-icon">${SCROLL}</span>`, attrs: { type: 'button', 'data-ui': 'missions-open', 'aria-label': start.line('start.title') } });
  missionsButton.append(dot);
  const missions = el('div', { class: 'lc-card lc-missions-card', attrs: { hidden: '' } }, [missionsButton]);
  const sheet = o.logbook.el;
  const shut = (): boolean => {
    const was = sheet.classList.contains('lc-missions-up');
    sheet.classList.remove('lc-missions-up');
    return was;
  };
  /** The missions she has looked at (null: not read yet; those there as the town opens are no news). */
  let known: Set<string> | null = null;
  const ids = (): string[] => [...sheet.querySelectorAll<HTMLElement>('[data-todo]:not([data-done])')].map((n) => n.dataset.todo!);
  const news = (): void => {
    const now = ids();
    if (now.length === 0) return;
    if (known === null) known = new Set(now);
    const up = sheet.classList.contains('lc-missions-up');
    if (up) for (const id of now) known.add(id);
    const fresh = now.some((id) => !known!.has(id));
    if (dot.hidden === fresh) dot.hidden = !fresh;
    if (missions.hidden) missions.hidden = false;
  };
  missionsButton.addEventListener('click', () => {
    if (shut()) return;
    api.openMissions();
  });
  // (A mission tapped: the sheet goes, and the guide's hand is at the place.)
  sheet.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('.lc-logbook-row')) shut();
  });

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
    missions,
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
          if (s === sheet) return void shut();
          // (The Almanac has no button of its own to close it: its round button does.)
          if (s.matches('.lc-recipe-sheet')) return void r.querySelector<HTMLElement>('[data-ui="almanac-open"][aria-expanded="true"]')?.click();
          s.querySelector<HTMLElement>('.lc-welcome-close')?.click();
        }),
      );
    },
    openMissions() {
      sheet.classList.add('lc-missions-up');
      news();
    },
    close: shut,
    frame(map) {
      if (map !== mapped) {
        mapped = map;
        if (map) shut();
      }
      if ((frames = (frames + 1) % LOOK_EVERY) !== 0 || !root || !touchLook()) return;
      news();
      // One sheet at a time: a card opened over the Missions puts them away; the tray, the note and the round buttons
      // step back under whatever is up.
      const card = !!root.querySelector('.lc-lights-card:not([hidden]), .lc-almanac:not([hidden])');
      if (card) shut();
      const up = card || sheet.classList.contains('lc-missions-up');
      if (root.classList.contains('lc-sheeted') !== up) root.classList.toggle('lc-sheeted', up);
    },
    dispose() {
      for (const off of offs) off();
      window.clearTimeout(nameTimer);
      root?.classList.remove('lc-touch', 'lc-sheeted');
      root?.querySelectorAll('.lc-tab-pic').forEach((n) => n.remove());
      name.remove();
      missions.remove();
    },
  };
  return api;
}
