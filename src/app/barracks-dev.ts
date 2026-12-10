// The barracks' plain bubble and dev handle (Stage 5a, pieces owner), until the Interface owner's barracks menu.
//
// A small paper bubble over each barracks that can train a squad now (the rules' `barracks()`: `can`), a shield in
// it; a tap trains one (`train`). `window.__lc.barracks.train()` does the same for the first that can (the console,
// the browser checks). The menu (its price, the people it takes, the training's progress) is the Interface owner's:
// when it exists, this bubble goes.

import { t } from '@/i18n';
import type { Barracks, Squad } from '@/empire/lights-api';
import { barracksOn } from '@/life/lights/pieces/barracks.system';
import type { TownView } from '@/render/api';

const SHIELD_SVG =
  `<svg viewBox="0 0 24 26" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">` +
  `<path class="lc-job-hand-paper" d="M7 2.2h10.2c3 0 4.8 1.9 4.8 4.8v6.4c0 2.9-1.8 4.8-4.8 4.8h-2.6L12 23.6l-2.4-5.4H7c-3 0-4.8-1.9-4.8-4.8V7c0-2.9 1.8-4.8 4.8-4.8z" stroke="currentColor" stroke-width="1.5"/>` +
  `<g fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 5.2l4.4 1.6v3.4c0 2.6-1.8 4.4-4.4 5.4-2.6-1-4.4-2.8-4.4-5.4V6.8z"/><path d="M12 5.4v10"/></g></svg>`;

/** Over a barracks' door, world units (a storey is 0.8, its roof's ridge about 1.3). */
const ABOVE = 1.45;

interface BarracksEmpire {
  barracks(): readonly Barracks[];
  squads(): readonly Squad[];
  train(key: string): boolean;
}

export interface BarracksBubble {
  frame(): void;
  /** Trains a squad at the first barracks that can (false: none can). */
  train(key?: string): boolean;
  /** The rules' barracks and squads, and the town's drawing of them (for the console and checks). */
  state(): { barracks: readonly Barracks[]; squads: readonly Squad[]; town: ReturnType<typeof barracksOn> };
  dispose(): void;
}

export function startBarracksBubble(o: { view: TownView; parent: HTMLElement; empire: () => BarracksEmpire; hidden?: () => boolean }): BarracksBubble {
  const layer = document.createElement('div');
  layer.className = 'lc-job-hands';
  layer.setAttribute('data-ui', 'barracks-bubbles');
  o.parent.appendChild(layer);
  const buttons: { b: HTMLButtonElement; key: string | null }[] = [];
  const train = (key?: string): boolean => {
    const e = o.empire();
    const b = e.barracks().find((x) => x.can && (key === undefined || x.key === key));
    return !!b && e.train(b.key);
  };
  const button = (i: number): { b: HTMLButtonElement; key: string | null } => {
    let slot = buttons[i];
    if (slot) return slot;
    const label = t('Train a squad');
    const b = document.createElement('button');
    b.className = 'lc-job-hand';
    b.type = 'button';
    b.setAttribute('data-ui', 'barracks-bubble');
    b.setAttribute('aria-label', label);
    b.title = label;
    b.hidden = true;
    b.innerHTML = SHIELD_SVG;
    slot = { b, key: null };
    const s = slot;
    b.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (s.key !== null) train(s.key);
    });
    layer.appendChild(b);
    buttons.push(slot);
    return slot;
  };
  const hideFrom = (n: number): void => {
    for (let i = n; i < buttons.length; i++) {
      buttons[i]!.b.hidden = true;
      buttons[i]!.key = null;
    }
  };
  return {
    frame() {
      if (o.hidden?.() === true || o.view.getEyeCamera() !== null) return hideFrom(0);
      const places = barracksOn(o.view.stage)?.places ?? [];
      const r = o.view.canvas.getBoundingClientRect();
      const w = r.width || window.innerWidth, h = r.height || window.innerHeight;
      let n = 0;
      for (const b of o.empire().barracks()) {
        if (!b.can) continue;
        const p = places.find((x) => x.key === b.key);
        if (!p) continue;
        const [x, y] = o.view.worldToScreen([p.door.x, p.y + ABOVE, p.door.z]);
        if (!(x > 8 && y > 40 && x < w - 8 && y < h - 8)) continue;
        const s = button(n++);
        s.key = b.key;
        s.b.hidden = false;
        s.b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      }
      hideFrom(n);
    },
    train,
    state() {
      const e = o.empire();
      return { barracks: e.barracks(), squads: e.squads(), town: barracksOn(o.view.stage) };
    },
    dispose() {
      layer.remove();
      buttons.length = 0;
    },
  };
}
