// (Look 04) The Empire's town on a phone: the world fills the screen, one short line of text at most, everything else a
// picture to tap. Derek, 2026-12-22: "Phone is cooked also, the layout is completely unplayable, there's way too much
// text onscreen." Owner: Look.
//
//   ┌──────────────────────────┐
//   │ (≡)(↶)      ● 1,240 👥 23 │   one button for the map, home, the wings and the menu; undo while there is something
//   │                     (☑)• │   to undo; the gold and the people in one pill; the Missions, a dot when there is a
//   │                     (📖) │   new one; the Almanac
//   │          world           │
//   │     Pick the House  ×    │   the guide's step, five words at most, gone when done (./hint.ts)
//   │ (⌂)(♣)(⚒)        − 1 +   │   the drawers as pictures
//   │ 12 | 🏠 🪵 🏪 …       (◐) │   one row; a piece's name comes up over it as it is tapped
//   └──────────────────────────┘
//
// The cards are sheets from the bottom (./sheets.ts). Only where `touchLook()` says so (./look.ts); the class `lc-touch`
// on the interface's root turns every rule of ./phone.css on, so a mouse's screen is as it was.

import { el } from '../../dom';
import { icon } from '../../icons';
import { HOME_SVG } from '../../nav';
import type { Logbook } from '../logbook';
import start from '../guide/start.lines';
import { t } from '@/i18n';
import { touchLook, TOUCH_LOOK } from './look';
import lines from './phone.lines';
import { drawnSheets } from './sheets';
import './phone.css';

/** What the corner's pictures do (the interface's own acts: ../../interface.ts). */
export interface PhoneDoes {
  menu(): void;
  /** To the flat map, or back to where she was. */
  map(): void;
  home(): void;
  fly(): void;
  /** (Fighting 48) She has a runway to fly from: else the picture is not there. */
  flies(): boolean;
}

export interface Phone {
  /** Laid out for a finger now. */
  readonly on: boolean;
  /** The round Missions button and its dot (the column on the right, above the Almanac's). */
  readonly missions: HTMLElement;
  does(d: PhoneDoes): void;
  attach(root: HTMLElement): void;
  /** The Missions' sheet, up. */
  openMissions(): void;
  /** The fold and the Missions' sheet put away; true if either was open. */
  close(): boolean;
  /** Once a frame. */
  frame(map: boolean): void;
  dispose(): void;
}

/** A folded chart: the way to the map. */
const MAP =
  '<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">' +
  '<path d="M5.6 12.4 L17.4 8.6 L30.6 12.8 L42.4 8.8 L42 35.6 L30.4 39.8 L17.6 35.4 L6 39.4 Z" fill="#cfe6ee"/>' +
  '<path d="M9.4 26.6 Q13 19.4 19.4 21 Q23.6 16.4 28.4 19.6 Q34.6 20.4 33.4 26.8 Q29.6 32.4 22.4 30.6 Q14.4 33 9.4 26.6 Z" fill="#b9d58a" stroke-width="1.6"/>' +
  '<path stroke-width="1.4" d="M17.4 8.8 L17.6 35.2 M30.6 13 L30.4 39.6" opacity=".55"/><path stroke="#d2573e" stroke-width="2.6" d="M34.6 15.6 L39 20 M39 15.4 L34.6 20.2"/></g></svg>';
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
  let does: PhoneDoes | null = null;
  let mapped = false;
  let frames = 0;
  const offs: (() => void)[] = [];

  // ── the fold: one button at the top left ──
  const more = el('button', { class: 'lc-btn lc-round', attrs: { type: 'button', 'data-ui': 'phone-more', 'aria-expanded': 'false' } });
  const act = (ui: string, picture: string, label: string, run: () => void): HTMLButtonElement =>
    el('button', { class: 'lc-btn lc-round', html: `<span class="lc-btn-icon">${picture}</span>`, attrs: { type: 'button', 'data-ui': ui, 'aria-label': label }, on: { click: () => (fold(false), run()) } });
  const list = el('div', { class: 'lc-phone-fold-list', attrs: { hidden: '' } }, [
    act('phone-map', MAP, lines.line('phone.map'), () => does?.map()),
    act('phone-home', HOME_SVG, t('Home island'), () => does?.home()),
    act('phone-fly', icon('wings'), t('Fly'), () => does?.fly()),
    act('phone-menu', icon('tune'), lines.line('phone.settings'), () => does?.menu()),
  ]);
  const corner = el('div', { class: 'lc-card lc-corner lc-corner-left lc-phone-fold', attrs: { 'data-ui': 'phone-fold' } }, [more, list]);
  let picture = '';
  const paintMore = (): void => {
    const want = mapped ? 'back' : list.hidden ? 'menu' : 'close';
    if (want === picture) return;
    picture = want;
    more.innerHTML = `<span class="lc-btn-icon">${want === 'back' ? HOME_SVG : icon(want)}</span>`;
    more.setAttribute('aria-label', want === 'back' ? lines.line('phone.back') : want === 'close' ? t('Close') : lines.line('phone.more'));
  };
  const fold = (open: boolean): void => {
    list.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
    paintMore();
  };
  more.addEventListener('click', () => {
    if (mapped) return void does?.map();
    const open = !!list.hidden;
    list.querySelector<HTMLElement>('[data-ui="phone-fly"]')!.hidden = !does?.flies();
    shut();
    fold(open);
  });
  paintMore();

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
    does: (d) => void (does = d),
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
      r.append(corner, name);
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
      fold(false);
      sheet.classList.add('lc-missions-up');
      news();
    },
    close() {
      const was = !list.hidden;
      if (was) fold(false);
      return shut() || was;
    },
    frame(map) {
      if (map !== mapped) {
        mapped = map;
        if (map) shut();
        fold(false);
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
      corner.remove();
      name.remove();
      missions.remove();
    },
  };
  return api;
}
