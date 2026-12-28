// The frame round the view (Home 42; Derek, 2026-12-27: "make the icons in the top right layout feel more intuitive, right
// now they look haphazard"): one column at the top right, the same in town and at the helm. What she has, then the places
// to go and things to open (this strip), then the Missions (./mission-card.ts). Owner: Home.
//
// The strip is one card, a small painted picture a button (public/ui, tools/ui-icons), its name always under it and its key
// after the name. Home stands at the right end and never moves; what is new comes in at the left.

import './frame.css';

export type PlaceId = 'treasure' | 'book' | 'ship' | 'map' | 'home';
export interface Place {
  id: PlaceId;
  /** Its short name, under the picture, and all it does, on hover. */
  name: string;
  tip: string;
  key?: string;
  /** What the guide's hand and the tests find it by. */
  ui: string;
  act(): void;
}
export interface Places {
  readonly el: HTMLElement;
  /** Those here now; `on`: open or under way. */
  show(ids: readonly PlaceId[], on?: PlaceId | null): void;
  button(id: PlaceId): HTMLButtonElement | null;
}

/** A painted picture of the frame's family. */
export const paint = (name: string, cls = 'lc-paint'): string =>
  `<img class="${cls}" src="${import.meta.env.BASE_URL}ui/${name}.webp" alt="" width="96" height="96" decoding="async" draggable="false">`;

export function createPlaces(all: readonly Place[], o: { touch?: boolean } = {}): Places {
  const el = document.createElement('div');
  el.className = 'lc-card lc-places';
  el.dataset.ui = 'places';
  const made = new Map<PlaceId, HTMLButtonElement>();
  for (const p of all) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-place';
    b.dataset.ui = p.ui;
    b.title = p.key && !o.touch ? `${p.tip} (${p.key})` : p.tip;
    b.setAttribute('aria-label', p.tip);
    b.innerHTML = `${paint(p.id)}<span></span>`;
    b.querySelector('span')!.textContent = p.name;
    if (p.key && !o.touch) {
      const k = document.createElement('kbd');
      k.textContent = p.key;
      b.append(k);
    }
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.detail > 0) b.blur();
      p.act();
    });
    made.set(p.id, b);
    el.append(b);
  }
  return {
    el,
    show(ids, on = null) {
      for (const [id, b] of made) {
        const off = !ids.includes(id);
        if (b.hidden !== off) b.hidden = off;
        b.classList.toggle('lc-place-on', id === on);
      }
      if (el.hidden !== (ids.length === 0)) el.hidden = ids.length === 0;
    },
    button: (id) => made.get(id) ?? null,
  };
}
