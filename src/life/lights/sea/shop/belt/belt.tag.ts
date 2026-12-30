// Her belt at the helm (Sea 43): a picture button for each thing from the Shop that is used, in the bottom right corner, the
// number that uses it on a key cap, a ring that fills while it is made ready again. On a phone they are in a row over the
// thumb's other buttons, with no key. What each does: ./belt.rules.ts. Owner: Sea.

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import type { GearId, NewGear } from '@/empire/lights/sea/gear';
import fleet from '../../../fighting/fleet/fleet.rules';
import lines from '../shop.lines';
import beltRules, { BELT } from './belt.rules';
import { beltIcon } from './icons';
import './belt.css';

/** (Fighting 33) What her giant's item does when asked: a button of its own before the belt's, G its key. */
export interface GiantSlot {
  /** Each frame at the helm: null, her ship has none that waits for a word. */
  now(): { id: string; name: string; pic: string; ready: number; on: boolean } | null;
  use(): boolean;
}

/** (Fighting 41) Her firework rockets: a button with how many she has, V its key. */
export interface RocketSlot {
  /** Each frame at the helm: null, none to light here. */
  now(): { left: number; name: string; pic: string } | null;
  use(): boolean;
}

/** (Fighting 48) The planes on her carrier's deck: a button each, its key on it. */
export interface DeckSlot {
  /** Each frame at the helm: none, no deck here. `ready`: the share of the wait that is over (1: she can fly). */
  now(): readonly { id: string; name: string; pic: string; key: string; ready: number }[];
  use(id: string): boolean;
}

/** (Derek, 2026-12-29: "where's switch weapon icon") Her guns and her mortar side by side: the one a click fires lit, C on the other. */
export interface WeaponSlot {
  /** Each frame at the helm: none, she has no two weapons to choose from. */
  now(): readonly { id: string; name: string; pic: string; ready: number; on: boolean }[];
  use(id: string): boolean;
}

/** Round the ring. */
const ROUND = 2 * Math.PI * 21;

export interface BeltTag {
  /** (Fighting 33) G at the helm. False: she has no such item. */
  giant(): boolean;
  /** (Fighting 41) V at the helm. False: no rocket's button is up. */
  rocket(): boolean;
  /** (Fighting 48) J, K or L at the helm of her carrier (`key`: the letter). False: no plane is on it. */
  plane(key: string): boolean;
  /** A number key at the helm (1 to 5). False: nothing is on it. */
  press(n: number): boolean;
  /** Each frame: `at` nobody at a helm, null. */
  step(at: { x: number; z: number } | null): void;
}

/** Uses `id`; every ship of hers in hearing of a rocket sails to her. What could not be done is said (`say`). */
export function useBelt(empire: Empire, id: GearId, at: { x: number; z: number }, say: (words: string) => void): 'ok' | 'wait' | 'no' | 'none' {
  const got = contentOf(empire, beltRules)?.use(id) ?? 'none';
  if (got === 'no' && (id === 'grapnel' || id === 'bell')) say(lines.line(id === 'bell' ? 'shop.over' : 'shop.weak'));
  if (got === 'ok' && id === 'rocket') {
    const f = contentOf(empire, fleet);
    for (const s of f?.ships() ?? []) if (s.lies !== 'with' && s.lies !== 'helm' && Math.hypot(s.x - at.x, s.z - at.z) <= BELT.call) f!.loose(s.ship);
  }
  return got;
}

interface Slot {
  el: HTMLButtonElement;
  ring: SVGCircleElement;
  use: () => boolean;
  ready: number;
}

export function mountBelt(layer: HTMLElement, empire: Empire, touch: boolean, say: (words: string) => void, giant?: GiantSlot, rockets?: RocketSlot, deck?: DeckSlot, weapon?: WeaponSlot): BeltTag {
  const box = document.createElement('div');
  box.className = `lc-belt${touch ? ' lc-belt-touch' : ''}`;
  box.dataset.ui = 'sea-belt';
  box.hidden = true;
  layer.appendChild(box);
  let planes: (Slot & { key: string })[] = [], arms: Slot[] = [];
  let slots: Slot[] = [], big: Slot | null = null, fly: Slot | null = null, shown = '', where: { x: number; z: number } | null = null;
  const again = (el: HTMLElement, cls: string): void => {
    el.classList.remove('lc-belt-no', 'lc-belt-go', 'lc-belt-full');
    void el.offsetWidth;
    el.classList.add(cls);
  };
  const use = (s: Slot): void => {
    if (!where) return;
    again(s.el, s.use() ? 'lc-belt-go' : 'lc-belt-no');
  };
  const make = (id: string, name: string, pic: string, key: string, does: () => boolean): Slot => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'lc-belt-item';
    el.dataset.belt = id;
    el.title = name;
    el.setAttribute('aria-label', el.title);
    el.innerHTML = `<svg class="lc-belt-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/></svg><span class="lc-belt-pic">${pic}</span>${touch ? '' : `<kbd>${key}</kbd>`}`;
    const s: Slot = { el, ring: el.querySelector('circle')!, use: does, ready: 1 };
    // (A press here is the belt's: never a shot, or the view's.)
    for (const what of ['pointerdown', 'mousedown', 'touchstart'] as const) el.addEventListener(what, (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      use(s);
      el.blur();
    });
    return s;
  };
  const loaded = (s: Slot, ready: number, on: boolean, idle: boolean): void => {
    const r = Math.round(ready * 120) / 120;
    if (r !== s.ready) {
      s.ring.style.strokeDashoffset = String(ROUND * (1 - r));
      if (r === 1) again(s.el, 'lc-belt-full');
      s.ready = r;
    }
    s.el.classList.toggle('lc-belt-loading', r < 1);
    s.el.classList.toggle('lc-belt-on', on);
    s.el.classList.toggle('lc-belt-idle', idle);
  };
  return {
    giant() {
      if (!big || box.hidden) return false;
      use(big);
      return true;
    },
    rocket() {
      if (!fly || box.hidden) return false;
      use(fly);
      return true;
    },
    plane(key) {
      const s = box.hidden ? undefined : planes.find((q) => q.key === key);
      if (s) use(s);
      return !!s;
    },
    press(n) {
      const s = slots[n - 1];
      if (!s || box.hidden) return false;
      use(s);
      return true;
    },
    step(at) {
      where = at;
      const items = at ? (contentOf(empire, beltRules)?.items() ?? []) : [];
      const her = at ? (giant?.now() ?? null) : null, up = at ? (rockets?.now() ?? null) : null, aloft = at ? (deck?.now() ?? []) : [], armed = at ? (weapon?.now() ?? []) : [], none = !items.length && !her && !up && !aloft.length && !armed.length;
      if (box.hidden !== none) box.hidden = none;
      if (none) return;
      let key = her ? `${her.id}!` : '';
      if (up) key += 'firework|';
      for (const i of items) key += `${i.id}|`;
      for (const p of aloft) key += `${p.id}/`;
      for (const w of armed) key += `${w.id};`;
      if (key !== shown) {
        shown = key;
        slots = items.map((i) => make(i.id, lines.line(`shop.${i.id}`), beltIcon(i.id as NewGear), String(i.n), () => !!where && useBelt(empire, i.id, where, say) === 'ok'));
        big = her && giant ? make(her.id, her.name, her.pic, 'G', giant.use) : null;
        big?.el.classList.add('lc-belt-giant');
        fly = up && rockets ? make('firework', up.name, up.pic, 'V', rockets.use) : null;
        if (fly) fly.el.append(Object.assign(document.createElement('b'), { className: 'lc-belt-n' }));
        planes = aloft.map((p) => ({ ...make(`plane-${p.id}`, p.name, p.pic, p.key, () => deck!.use(p.id)), key: p.key }));
        arms = armed.map((w) => make(w.id, w.name, w.pic, 'C', () => weapon!.use(w.id)));
        for (const s of arms) s.el.classList.add('lc-belt-weapon');
        box.replaceChildren(...[...planes, big, fly, ...slots, ...arms].flatMap((s) => (s ? [s.el] : [])));
      }
      items.forEach((it, i) => loaded(slots[i]!, it.ready, it.on, !it.can && !it.on));
      aloft.forEach((p, i) => loaded(planes[i]!, p.ready, false, false));
      armed.forEach((w, i) => loaded(arms[i]!, w.ready, w.on, false));
      const n = fly?.el.lastElementChild;
      if (n && up && n.textContent !== `×${up.left}`) n.textContent = `×${up.left}`;
      if (big && her) loaded(big, her.ready, her.on, false);
    },
  };
}
