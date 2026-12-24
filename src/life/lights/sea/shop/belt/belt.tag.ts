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

/** Round the ring. */
const ROUND = 2 * Math.PI * 21;

export interface BeltTag {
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
  id: GearId;
  ready: number;
}

export function mountBelt(layer: HTMLElement, empire: Empire, touch: boolean, say: (words: string) => void): BeltTag {
  const box = document.createElement('div');
  box.className = `lc-belt${touch ? ' lc-belt-touch' : ''}`;
  box.dataset.ui = 'sea-belt';
  box.hidden = true;
  layer.appendChild(box);
  let slots: Slot[] = [], shown = '', where: { x: number; z: number } | null = null;
  const again = (el: HTMLElement, cls: string): void => {
    el.classList.remove('lc-belt-no', 'lc-belt-go', 'lc-belt-full');
    void el.offsetWidth;
    el.classList.add(cls);
  };
  const use = (s: Slot): void => {
    if (!where) return;
    again(s.el, useBelt(empire, s.id, where, say) === 'ok' ? 'lc-belt-go' : 'lc-belt-no');
  };
  const make = (id: GearId, n: number): Slot => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'lc-belt-item';
    el.dataset.belt = id;
    el.title = lines.line(`shop.${id}`);
    el.setAttribute('aria-label', el.title);
    el.innerHTML = `<svg class="lc-belt-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/></svg><span class="lc-belt-pic">${beltIcon(id as NewGear)}</span>${touch ? '' : `<kbd>${n}</kbd>`}`;
    const s: Slot = { el, ring: el.querySelector('circle')!, id, ready: 1 };
    // (A press here is the belt's: never a shot, or the view's.)
    for (const what of ['pointerdown', 'mousedown', 'touchstart'] as const) el.addEventListener(what, (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      use(s);
      el.blur();
    });
    return s;
  };
  return {
    press(n) {
      const s = slots[n - 1];
      if (!s || box.hidden) return false;
      use(s);
      return true;
    },
    step(at) {
      where = at;
      const items = at ? (contentOf(empire, beltRules)?.items() ?? []) : [];
      if (box.hidden !== !items.length) box.hidden = !items.length;
      if (!items.length) return;
      let key = '';
      for (const i of items) key += `${i.id}|`;
      if (key !== shown) {
        shown = key;
        slots = items.map((i) => make(i.id, i.n));
        box.replaceChildren(...slots.map((s) => s.el));
      }
      items.forEach((it, i) => {
        const s = slots[i]!, r = Math.round(it.ready * 120) / 120;
        if (r !== s.ready) {
          s.ring.style.strokeDashoffset = String(ROUND * (1 - r));
          if (r === 1) again(s.el, 'lc-belt-full');
          s.ready = r;
        }
        s.el.classList.toggle('lc-belt-loading', r < 1);
        s.el.classList.toggle('lc-belt-on', it.on);
        s.el.classList.toggle('lc-belt-idle', !it.can && !it.on);
      });
    },
  };
}
