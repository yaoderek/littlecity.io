// The dock card (Slice 05): her ships' upgrades and her fleet. Owner: Ships.
//
// A click on a dock where a ship of hers lies (src/life/lights/ships/dock.ts) opens it on that ship; the shipyard's
// card's "Your fleet" opens it on Fleet. The shipyard's card's manner and sizes (./shipyard.ts): the same frame,
// fonts and buttons, never bigger. Two tabs in its title:
//
//   Upgrades   her hull drawn, her name and her kind; three rows, Hull, Guns and Sails, each with its three levels as
//              pips, what a level does in a few words, and one button with the next level's price in gold AND blocks
//              (the rules': src/empire/lights/sea/upgrades.ts). Short of either: that part of the price shakes and the
//              count it is short of shakes. Bought: the pip fills with a bounce, the counts drop, and the ship shows
//              it in a moment of its own (her guns run out, her sails, her iron bands: src/life/lights/ships/
//              dress.ts) while a short line floats up over her mast, the unlock's words ("Hope’s guns: 1 more a
//              side"; level 3 a second line, "Fully upgraded").
//   Fleet      every ship of hers, one row each: her hull, her name, where she is, her three upgrades as pips, and
//              "Take the helm" and "Upgrade" (the Upgrades tab on her). A line over them says the one rule: take
//              any ship's helm and the others follow you and fire with you.
//
//   ┌──────────────────────────────┐
//   │ Upgrades  Fleet            ✕ │
//   │ [⛵] Hope  Your first boat    │
//   │ Hull   ●○○   [● 250  ▣ 15]   │
//   │   More hits before she sinks │
//   │ Guns   ○○○   [● 100  ▣ 6]    │
//   │ Sails  ○○○   [● 100  ▣ 6]    │
//   └──────────────────────────────┘

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { levelsOf, shipKey, tierFor, UPGRADE, UPGRADE_TOP, upgradePrice, UPGRADES, type Levels, type Upgrade } from '@/empire/lights/sea/upgrades';
import { t } from '@/i18n';
import type { DockKind, DockShip, DockWhere } from '@/life/lights/ships/dock';
import { el, iconButton } from '../dom';
import type { Empire } from './api';
import { blockIcon } from './block-icon';
import { cardBandIn } from './bounds';
import { COIN } from './count';
import lines from './dock.lines';
import yardLines from './yard.lines';
import { shipName, shipPicture } from './shipyard';
import './shipyard.css';
import './dock.css';

export type ShipRef = 'first' | number;

/** What the shell hands the dock card (src/app/main.ts, from src/life/lights/ships/start.ts). */
export interface DockSource {
  /** Her ships and where each one is, first boat first. */
  ships(): readonly DockShip[];
  /** Over her masthead, or null. */
  shipTop(ship: ShipRef): { x: number; y: number; z: number } | null;
  /** Take her helm (any kind, the first boat too). False: not now. */
  helm(ship: ShipRef): boolean;
}

export interface DockUi {
  readonly el: HTMLElement;
  /** What is open: `up:<ship>`, `fleet`, or null. */
  readonly open: string | null;
  /** The card on Upgrades for her (`at`: where it was opened, it stands beside it; else beside her). */
  openShip(ship: ShipRef, at?: { x: number; y: number; z: number } | null): boolean;
  /** The card on Fleet (`at`: as above; else where the card was, or under the count). */
  openFleet(at?: { x: number; y: number; z: number } | null): boolean;
  close(): boolean;
  /** Once a frame (`map`: the view is the map: the card closes). */
  frame(map: boolean): void;
  debug(): { open: string | null; tab: 'upgrades' | 'fleet' | null; rows: string[] };
  dispose(): void;
}

const INK = 'stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
/** The first boat, 32 × 24: a small open hull, one mast, one square sail with its red band. */
const FIRST =
  `<path d="M3 21c4 1.2 22 1.2 26 0" fill="none" ${INK} opacity=".45"/>` +
  `<path d="M7 16.5h18l-2.6 3.8H9.6z" fill="#b8583e" ${INK}/><path d="M7.6 16.5h16.8" fill="none" stroke="#e8d7b4" stroke-width="1.2"/>` +
  `<path d="M16 16.5V3.5" fill="none" ${INK}/>` +
  `<path d="M10.8 5h10.4c.5 2.6.5 5.2 0 7.8H10.8c-.5-2.6-.5-5.2 0-7.8z" fill="#efe7d6" ${INK}/><path d="M10.6 10.6h10.8" fill="none" stroke="#c2523c" stroke-width="1.6"/>`;

/** Her picture for a card's row. */
export function dockPicture(kind: DockKind): string {
  return kind === 'first' ? `<svg class="lc-ship-pic" viewBox="0 0 32 24" aria-hidden="true" focusable="false">${FIRST}</svg>` : shipPicture(kind);
}

/** Her name: the first boat is the Hope; a shipyard ship a sea bird's name by her id (a number after the twelfth). */
export function dockName(ship: ShipRef): string {
  if (ship === 'first') return lines.line('dock.name-first');
  const i = Math.max(0, ship - 1);
  const name = lines.line(`dock.name-${i % 12}` as 'dock.name-0');
  return i >= 12 ? `${name} ${Math.floor(i / 12) + 1}` : name;
}

/** What she is: "Your first boat", or her kind's word. */
export function dockKindWord(kind: DockKind): string {
  return kind === 'first' ? lines.line('dock.first') : shipName(kind);
}

/** Where she is, in words. */
export function whereWords(w: DockWhere): string {
  return lines.line(w === 'helm' ? 'dock.at-helm' : w === 'following' ? 'dock.following' : w === 'route' ? 'dock.route' : w === 'dock' ? 'dock.at-dock' : 'dock.at-sea');
}

const UP_WORD: Record<Upgrade, 'dock.hull' | 'dock.guns' | 'dock.sails'> = { hull: 'dock.hull', guns: 'dock.guns', sails: 'dock.sails' };
const UP_WHAT: Record<Upgrade, 'dock.hull-what' | 'dock.guns-what' | 'dock.sails-what'> = { hull: 'dock.hull-what', guns: 'dock.guns-what', sails: 'dock.sails-what' };

/** Three pips, `n` of them filled (the town card's pips). */
function pips(n: number, what: string): HTMLElement {
  const p = el('span', { class: 'lc-town-pips lc-dock-pips', attrs: { 'data-pips': what, 'data-level': String(n) } });
  for (let i = 0; i < UPGRADE_TOP; i++) p.append(el('i', { class: i < n ? 'lc-pip-on' : '' }));
  return p;
}

export function createDockUi(o: {
  empire: () => Empire;
  source: DockSource;
  worldToScreen(p: Vec3): readonly [number, number];
  /** A short line by the pointer (the interface's). */
  say(line: string, x: number, y: number): void;
  /** Not enough gold: the gold count shakes; not enough blocks: the Blocks count shakes. */
  shortGold?(): void;
  shortBlocks?(): void;
  /** Something was done (analytics). */
  track?(event: string, props: Record<string, string | number>): void;
}): DockUi {
  const root = el('div', { class: 'lc-survivors lc-dock', attrs: { 'data-ui': 'dock-ui', 'data-ui-keep': '' } });
  const tabUp = el('button', { class: 'lc-dock-tab', text: lines.line('dock.upgrades'), attrs: { type: 'button', role: 'tab', 'data-tab': 'upgrades' } });
  const tabFleet = el('button', { class: 'lc-dock-tab', text: lines.line('dock.fleet'), attrs: { type: 'button', role: 'tab', 'data-tab': 'fleet' } });
  const title = el('strong', { class: 'lc-town-title lc-dock-tabs', attrs: { role: 'tablist' } }, [tabUp, tabFleet]);
  const body = el('div', { class: 'lc-lights-card-body' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-yard-card lc-dock-card', attrs: { 'data-ui': 'dock-card', role: 'dialog', hidden: '' } }, [
    title,
    body,
    iconButton('close', t('Close'), { class: 'lc-welcome-close', on: { click: () => api.close() } }),
  ]);
  root.append(card);
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && api.close()) e.stopPropagation();
  };
  window.addEventListener('keydown', onKey);

  let open: string | null = null;
  /** The ship Upgrades is on (kept while Fleet shows, so the tab goes back to her). */
  let on: ShipRef | null = null;
  /** Where the card stands: the dock square it was opened from, or null (beside her, or under the count). */
  let at: { x: number; y: number; z: number } | null = null;
  let key = '';

  const shake = (b: HTMLElement): void => {
    b.classList.remove('lc-shake');
    void b.offsetWidth;
    b.classList.add('lc-shake');
  };
  const shipsNow = (): readonly DockShip[] => o.source.ships();
  const find = (ship: ShipRef): DockShip | null => shipsNow().find((s) => s.ship === ship) ?? null;
  const levels = (ship: ShipRef): Levels => {
    const e = o.empire();
    const l = e.upgrades?.(ship);
    return l ? { hull: l.hull, guns: l.guns, sails: l.sails } : levelsOf(null, shipKey(ship));
  };

  // ── Upgrades ─────────────────────────────────────────────────────────
  const buy = (ship: ShipRef, what: Upgrade, gold: HTMLElement, blocks: HTMLElement, ev: MouseEvent): void => {
    const e = o.empire();
    const before = levels(ship)[what];
    const why = e.upgrade?.(ship, what);
    if (why === 'gold') {
      shake(gold);
      o.shortGold?.();
      return o.say(t('Not enough gold'), ev.clientX, ev.clientY);
    }
    if (why === 'blocks') {
      shake(blocks);
      o.shortBlocks?.();
      return o.say(lines.line('dock.short-blocks'), ev.clientX, ev.clientY);
    }
    // (Bought: her level is up. The empire's wrapper may not hand the rules' null back, so the level says it.)
    const level = levels(ship)[what];
    if (level <= before) return;
    o.track?.('empire_ship_upgraded', { what, level, kind: find(ship)?.kind ?? '' });
    key = '';
    fill();
    // (Slice 05b) The moment, on the card: the new pip fills with its own bounce (level 3: all three in a wave);
    // on her, the part arrives (src/life/lights/ships/dress.ts) and a short line floats up over her mast.
    const row = body.querySelectorAll<HTMLElement>(`[data-pips="${what}"] > i`);
    row.forEach((p, i) => {
      if (i === level - 1 || (level >= UPGRADE_TOP && i < level)) {
        p.classList.add('lc-pip-pop');
        p.style.animationDelay = `${level >= UPGRADE_TOP ? i * 0.09 : 0}s`;
      }
    });
    said(ship, what, level);
  };
  // ── the line over her mast (the unlock's words, src/ui/unlock.ts: same look and timing) ──
  let saying: { node: HTMLElement; ship: ShipRef } | null = null;
  const placeSaid = (): void => {
    if (!saying) return;
    const p = o.source.shipTop(saying.ship);
    if (!p) return void (saying.node.style.visibility = 'hidden');
    const [x, y] = o.worldToScreen([p.x, p.y, p.z]);
    const W = root.clientWidth || window.innerWidth;
    const w = saying.node.offsetWidth, h = saying.node.offsetHeight;
    // (Over her masthead, clear of the "Take the helm" tag there.)
    const left = Math.min(Math.max(8, x - w / 2), Math.max(8, W - w - 8)), top = Math.max(8, y - h - 46);
    saying.node.style.visibility = '';
    saying.node.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };
  const said = (ship: ShipRef, what: Upgrade, level: number): void => {
    saying?.node.remove();
    const n = what === 'guns' ? level * UPGRADE.guns : what === 'hull' ? level * UPGRADE.hull : Math.round(level * UPGRADE.sails * 100);
    const words = lines.line(`dock.up-${what}` as 'dock.up-guns', { name: dockName(ship), n });
    const node = el('div', { class: `lc-unlock lc-dock-said${level >= UPGRADE_TOP ? ' lc-dock-said-top' : ''}`, attrs: { 'data-ui': 'dock-said', 'aria-live': 'polite' } }, [
      el('strong', { text: words }),
      ...(level >= UPGRADE_TOP ? [el('span', { text: lines.line('dock.up-top') })] : []),
    ]);
    const me = { node, ship };
    node.addEventListener('animationend', () => {
      node.remove();
      if (saying === me) saying = null;
    });
    window.setTimeout(() => {
      node.remove();
      if (saying === me) saying = null;
    }, 4200);
    saying = me;
    root.append(node);
    placeSaid();
  };
  /** (Sea 24) Her best shipyard's tier (0: none): levels 2 and 3 need a bigger yard (src/empire/lights/sea/upgrades.ts). */
  const yardTier = (): number => Math.max(0, ...o.empire().yards().map((y) => y.slip));
  const upRow = (ship: ShipRef, what: Upgrade, level: number, gold: number, blocks: number, tier: number): HTMLElement => {
    const price = upgradePrice(level);
    const head = el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-dock-word', text: lines.line(UP_WORD[what]) }), pips(level, what)]);
    // (Sea 24) The next level waits for a bigger shipyard: said in place of its price.
    const needs = price && tier < tierFor(level) ? yardLines.line(level >= 2 ? 'yard.up-3' : 'yard.up-2') : null;
    if (!price) head.append(el('span', { class: 'lc-dock-full', attrs: { 'data-ui': `full-${what}` }, text: lines.line('dock.full') }));
    else if (needs) return el('div', { class: 'lc-deal lc-dock-up lc-dock-wait', attrs: { 'data-up': what } }, [el('div', { class: 'lc-deal-words' }, [head, el('p', { class: 'lc-deal-line lc-dock-what lc-dock-need', attrs: { 'data-ui': `need-${what}` }, text: needs })])]);
    else {
      const g = el('span', { class: 'lc-dock-cost', attrs: { 'data-cost': 'gold' } }, [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: price.gold.toLocaleString() })]);
      const b = el('span', { class: 'lc-dock-cost', attrs: { 'data-cost': 'blocks' } }, [el('span', { class: 'lc-dock-ico', html: blockIcon('lc-dock-block') }), el('span', { text: price.blocks.toLocaleString() })]);
      const short = gold < price.gold || blocks < price.blocks;
      const btn = el('button', {
        class: 'lc-text-btn lc-ship-build lc-dock-buy',
        attrs: { type: 'button', 'data-ui': `up-${what}`, 'aria-label': `${lines.line('dock.upgrade')}: ${lines.line(UP_WORD[what])} · ${lines.line('dock.price', { gold: price.gold, blocks: price.blocks })}`, ...(short ? { 'aria-disabled': 'true' } : {}) },
      }, [g, b]);
      btn.addEventListener('click', (ev) => buy(ship, what, g, b, ev));
      head.append(btn);
    }
    return el('div', { class: 'lc-deal lc-dock-up', attrs: { 'data-up': what } }, [el('div', { class: 'lc-deal-words' }, [head, el('p', { class: 'lc-deal-line lc-dock-what', text: lines.line(UP_WHAT[what]) })])]);
  };
  const fillUpgrades = (ship: ShipRef): void => {
    const s = find(ship);
    if (!s) return void showFleet();
    const e = o.empire();
    const l = levels(ship);
    const tier = yardTier();
    const st = `u|${ship}|${s.kind}|${l.hull}${l.guns}${l.sails}|${tier}|${UPGRADES.map((w) => {
      const p = upgradePrice(l[w]);
      return p ? `${e.gold >= p.gold ? 1 : 0}${e.blocks >= p.blocks ? 1 : 0}` : '-';
    }).join('')}`;
    if (st === key) return;
    key = st;
    card.dataset.ship = String(ship);
    const head = el('p', { class: 'lc-deal-head lc-dock-ship-head' }, [
      el('span', { class: 'lc-deal-pic', html: dockPicture(s.kind) }),
      el('span', { class: 'lc-ship-name', attrs: { 'data-ui': 'dock-name' }, text: dockName(ship) }),
      el('span', { class: 'lc-dock-kind', text: dockKindWord(s.kind) }),
    ]);
    body.replaceChildren(head, ...UPGRADES.map((w) => upRow(ship, w, l[w], e.gold, e.blocks, tier)));
  };

  // ── Fleet ────────────────────────────────────────────────────────────
  const fleetRow = (s: DockShip): HTMLElement => {
    const l = levels(s.ship);
    const head = el('p', { class: 'lc-deal-head' }, [
      el('span', { class: 'lc-deal-pic', html: dockPicture(s.kind) }),
      el('span', { class: 'lc-ship-name', text: dockName(s.ship) }),
      el('span', { class: 'lc-dock-where', attrs: { 'data-where': s.where }, text: whereWords(s.where) }),
    ]);
    const kind = el('p', { class: 'lc-dock-kind lc-dock-row-kind', text: dockKindWord(s.kind) });
    const ups = el('p', { class: 'lc-ship-bars lc-dock-levels' }, UPGRADES.map((w) => el('span', { class: 'lc-ship-bar' }, [el('span', { class: 'lc-ship-bar-word', text: lines.line(UP_WORD[w]) }), pips(l[w], w)])));
    const acts = el('div', { class: 'lc-find-acts lc-dock-acts' });
    if (s.where !== 'helm' && s.where !== 'route') {
      const h = el('button', { class: 'lc-text-btn lc-primary', text: t('Take the helm'), attrs: { type: 'button', 'data-act': 'helm' } });
      h.addEventListener('click', (ev) => {
        if (o.source.helm(s.ship)) {
          o.track?.('empire_dock_helm', { kind: s.kind });
          return void api.close();
        }
        shake(h);
        o.say(whereWords(s.where), ev.clientX, ev.clientY);
      });
      acts.append(h);
    }
    const u = el('button', { class: 'lc-text-btn', text: lines.line('dock.upgrade'), attrs: { type: 'button', 'data-act': 'upgrade' } });
    u.addEventListener('click', () => showShip(s.ship));
    acts.append(u);
    return el('div', { class: 'lc-deal lc-dock-ship', attrs: { 'data-ship': String(s.ship) } }, [el('div', { class: 'lc-deal-words' }, [head, kind, ups, acts])]);
  };
  const fillFleet = (): void => {
    const list = shipsNow();
    const st = `f|${list.map((s) => `${s.ship}:${s.kind}:${s.where}:${Object.values(levels(s.ship)).join('')}`).join(',')}`;
    if (st === key) return;
    key = st;
    delete card.dataset.ship;
    if (!list.length) return void body.replaceChildren(el('p', { class: 'lc-lights-none', attrs: { 'data-ui': 'no-ships' }, text: lines.line('dock.none') }));
    body.replaceChildren(el('p', { class: 'lc-deal-line lc-dock-rule', text: lines.line('dock.follow') }), ...list.map(fleetRow));
  };

  const fill = (): void => {
    if (open === 'fleet') fillFleet();
    else if (on !== null) fillUpgrades(on);
  };
  const tabs = (): void => {
    const up = open !== 'fleet';
    tabUp.setAttribute('aria-selected', String(up));
    tabFleet.setAttribute('aria-selected', String(!up));
    // (Upgrades needs a ship: from Fleet with none picked, the first one.)
    tabUp.disabled = on === null && !shipsNow().length;
    card.dataset.tab = up ? 'upgrades' : 'fleet';
  };
  const showShip = (ship: ShipRef): void => {
    on = ship;
    open = `up:${ship}`;
    key = '';
    tabs();
    fill();
    place();
  };
  const showFleet = (): void => {
    open = 'fleet';
    key = '';
    tabs();
    fill();
    place();
  };
  tabUp.addEventListener('click', () => {
    if (open === 'fleet') {
      const pick = on !== null && find(on) ? on : (shipsNow()[0]?.ship ?? null);
      if (pick !== null) showShip(pick);
    }
  });
  tabFleet.addEventListener('click', () => {
    if (open !== 'fleet') showFleet();
  });

  // ── where the card stands (the yard's card's placing) ────────────────
  const anchor = (): { x: number; y: number; z: number } | null => at ?? (on !== null && open !== 'fleet' ? o.source.shipTop(on) : null);
  const place = (): void => {
    const p = anchor();
    if (!p) {
      card.classList.remove('lc-trade-card-beside');
      card.style.transform = '';
      return;
    }
    card.classList.add('lc-trade-card-beside');
    let [x, y] = o.worldToScreen([p.x, p.y, p.z]);
    // (Clear of the tag over her masthead, "Take the helm": a little further off than the yard's card.)
    let off = 76;
    const W = root.clientWidth || window.innerWidth;
    const w = card.offsetWidth || 264, h = card.offsetHeight || 160;
    const { ceiling, floor } = cardBandIn(root);
    // (Slice 05b) On Upgrades the card stands clear of her whole: her masthead down to the water and as wide as
    // she stands tall, so her upgrade's moment is seen. Beside her on the side the dock square is.
    const top0 = open !== 'fleet' && on !== null ? o.source.shipTop(on) : null;
    if (top0) {
      const [mx, my] = o.worldToScreen([top0.x, top0.y, top0.z]);
      const [, wy] = o.worldToScreen([top0.x, SEA_Y, top0.z]);
      const half = Math.max(48, (wy - my) * 1.3);
      const right = x >= mx;
      x = mx;
      y = (my + wy) / 2;
      off = half + 18;
      if (!right && x - off - w >= 10) {
        card.style.transform = `translate(${(x - off - w).toFixed(0)}px, ${Math.min(Math.max(ceiling, y - h / 2), floor - h).toFixed(0)}px)`;
        return;
      }
    }
    let left: number, top: number;
    if (x + off + w <= W - 10 || x - off - w >= 10) {
      left = x + off + w <= W - 10 ? x + off : x - off - w;
      top = Math.min(Math.max(ceiling, y - h / 2), floor - h);
    } else {
      left = Math.min(Math.max(10, x - w / 2), W - w - 10);
      top = y + off + h <= floor ? y + off : Math.max(ceiling, y - off - h);
    }
    card.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };

  const api: DockUi = {
    el: root,
    get open() {
      return open;
    },
    openShip(ship, where = null) {
      if (!find(ship)) return false;
      at = where;
      card.hidden = false;
      showShip(ship);
      o.track?.('empire_dock_card', { tab: 'upgrades', kind: find(ship)?.kind ?? '' });
      return true;
    },
    openFleet(where = null) {
      at = where;
      card.hidden = false;
      if (on !== null && !find(on)) on = null;
      showFleet();
      o.track?.('empire_dock_card', { tab: 'fleet', kind: '' });
      return true;
    },
    close() {
      if (!open) return false;
      open = null;
      card.hidden = true;
      return true;
    },
    frame(map) {
      placeSaid();
      if (!open) return;
      // One card at a time: another of the interface's cards opened, or the map: this one closes.
      if (map || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-dock-card)')) return void api.close();
      if (open !== 'fleet' && on !== null && !find(on)) return void showFleet();
      fill();
      if (open) place();
    },
    debug() {
      return { open, tab: open ? (open === 'fleet' ? 'fleet' : 'upgrades') : null, rows: [...body.querySelectorAll('.lc-deal, p')].map((d) => d.textContent ?? '') };
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
      root.remove();
    },
  };
  return api;
}
