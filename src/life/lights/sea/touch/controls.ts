// (Look 04) The helm under two thumbs (Derek, 2026-12-22: "Phone is cooked also, the layout is completely unplayable,
// there's way too much text onscreen"). Owner: Look.
//
//   left thumb    the job frame's stick (src/empire/jobs/frame.ts), which is not drawn until a thumb is down, where it
//                 is down. Her first helm on this page shows it once, as a picture: a pale stick with a thumb pushing
//                 it up, till a thumb takes it
//   right thumb   Fire: held it aims (the circle on the water, laid on the nearest foe in reach and riding with her;
//                 the thumb's movement carries it off), let go it fires. Its ring fills as the crew loads and the
//                 button swells as it is loaded. Over it a small button for her other weapon, only with a mortar
//                 fitted, and (Home 34) one for the next ship of hers while one is near. Beside it one button for what is in reach (light, moor, hail, spear), only while it is
//   anywhere else a drag looks round (the frame's)
//
// Only on a coarse pointer (./start.ts makes it there alone); with a mouse nothing here exists. The page's own part:
// what is shown and which finger holds what. Where the shot goes is ../start.ts's (`touchAim`), the help ./aim-help.ts.

import lines from './touch.lines';
import { COIN_PICTURE, touchPicture } from './pictures';
import './touch.css';

export interface TouchHooks {
  /** Fire let go: fires the chosen weapon at the circle. False: nothing loaded fires there. */
  fire(): boolean;
  weapon(): void;
  act(): void;
  /** (Home 34) The helm of the next ship of hers. */
  next(): void;
}

/** What the context button offers: an act by its name, whether it can be done now, its price in gold, how many (spears). */
export interface TouchAct {
  name: string;
  can: boolean;
  price?: string;
  count?: number;
}

export interface TouchNow {
  /** She is at the helm, the glide down to her done. */
  on: boolean;
  /** Her weapon now, how far loaded (0 to 1), or null: nothing aboard fires. */
  weapon: 'guns' | 'mortar' | 'missile' | null;
  loaded: number;
  /** She carries both: the small button over Fire. */
  both: boolean;
  act: TouchAct | null;
  /** The stick is held. */
  steering: boolean;
  /** (Home 34) Another ship of hers is near: the small button that takes her helm. */
  next: boolean;
}

export interface HelmTouch {
  readonly el: HTMLElement;
  /** Fire is held: the circle shows. */
  readonly aiming: boolean;
  /** How far the thumb has carried the circle (CSS pixels). */
  readonly carried: { readonly x: number; readonly y: number };
  step(now: TouchNow): void;
  dispose(): void;
}

/** The Fire button's ring: its length for `stroke-dasharray` (a 46 radius in a 100 box). */
const RING = 2 * Math.PI * 46;
/** The thumb rests: a movement under this (CSS pixels) carries nothing. */
const REST = 7;

export function mountHelmTouch(parent: HTMLElement, hooks: TouchHooks): HelmTouch {
  const make = (tag: string, cls: string, ui: string): HTMLElement => {
    const e = document.createElement(tag);
    e.className = cls;
    if (ui) e.dataset.ui = ui;
    if (tag === 'button') (e as HTMLButtonElement).type = 'button';
    return e;
  };
  const el = make('div', 'lc-helm-touch', 'helm-touch');
  el.dataset.uiKeep = '';
  el.hidden = true;
  const fire = make('button', 'lc-ht-btn lc-ht-fire', 'helm-fire');
  fire.setAttribute('aria-label', lines.line('helm-touch.fire'));
  const face = make('span', 'lc-ht-face', '');
  fire.innerHTML = `<svg class="lc-ht-ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="lc-ht-ring-under" cx="50" cy="50" r="46"/><circle class="lc-ht-ring-load" cx="50" cy="50" r="46" stroke-dasharray="${RING.toFixed(1)}" stroke-dashoffset="0"/></svg>`;
  fire.appendChild(face);
  const load = fire.querySelector<SVGCircleElement>('.lc-ht-ring-load')!;
  // (Nothing aboard that fires: no button, from the first.)
  fire.hidden = true;
  const other = make('button', 'lc-ht-btn lc-ht-weapon', 'helm-weapon');
  other.setAttribute('aria-label', lines.line('helm-touch.weapon'));
  const act = make('button', 'lc-ht-btn lc-ht-act', 'helm-act');
  const next = make('button', 'lc-ht-btn lc-ht-next', 'helm-next');
  next.setAttribute('aria-label', lines.line('helm-touch.next'));
  next.innerHTML = touchPicture('next');
  next.hidden = true;
  const ghost = make('div', 'lc-ht-ghost', 'helm-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.innerHTML = '<i></i>';
  el.append(ghost, act, next, other, fire);
  parent.appendChild(el);

  // ── the Fire button ──
  let finger: { id: number; x: number; y: number } | null = null;
  let carried = { x: 0, y: 0 };
  const again = (e: HTMLElement, cls: string): void => {
    e.classList.remove(cls);
    void e.offsetWidth;
    e.classList.add(cls);
  };
  fire.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (finger) return;
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
    carried = { x: 0, y: 0 };
    fire.classList.add('lc-ht-held');
    try {
      fire.setPointerCapture(e.pointerId);
    } catch {
      // Gone already.
    }
  });
  fire.addEventListener('pointermove', (e) => {
    if (!finger || finger.id !== e.pointerId) return;
    const dx = e.clientX - finger.x, dy = e.clientY - finger.y, d = Math.hypot(dx, dy);
    // (From the edge of the rest, so the circle never jumps as the thumb begins to move.)
    const k = d <= REST ? 0 : (d - REST) / d;
    carried = { x: dx * k, y: dy * k };
  });
  const letGo = (e: PointerEvent, shoot: boolean): void => {
    if (!finger || finger.id !== e.pointerId) return;
    if (shoot) again(fire, hooks.fire() ? 'lc-ht-shot' : 'lc-ht-no');
    finger = null;
    carried = { x: 0, y: 0 };
    fire.classList.remove('lc-ht-held');
  };
  fire.addEventListener('pointerup', (e) => letGo(e, true));
  fire.addEventListener('pointercancel', (e) => letGo(e, false));
  fire.addEventListener('lostpointercapture', (e) => letGo(e, false));
  // (iOS: no loupe, no text, no page bounce under a thumb held here.)
  for (const b of [fire, other, act, next]) {
    b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // (A tap is told on the finger's way up over the button: a touchstart taken above gives no click. Enter gives one.)
  const tap = (b: HTMLElement, run: () => void): void => {
    b.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      b.classList.add('lc-ht-held');
      try {
        b.releasePointerCapture(e.pointerId);
      } catch {
        // Not held.
      }
    });
    b.addEventListener('pointerup', (e) => {
      if (!b.classList.contains('lc-ht-held')) return;
      b.classList.remove('lc-ht-held');
      e.stopPropagation();
      run();
    });
    for (const end of ['pointerleave', 'pointercancel'] as const) b.addEventListener(end, () => b.classList.remove('lc-ht-held'));
    b.addEventListener('click', (e) => {
      if (e.detail === 0) run();
    });
  };
  tap(other, () => hooks.weapon());
  tap(act, () => hooks.act());
  tap(next, () => hooks.next());

  // ── a frame ──
  const drawn = { on: false, weapon: '', part: -1, ready: true, both: false, act: '?' };
  let ghostDone = false;
  return {
    el,
    get aiming() {
      return finger !== null;
    },
    get carried() {
      return carried;
    },
    step(now) {
      if (now.on !== drawn.on) {
        drawn.on = now.on;
        el.hidden = !now.on;
        if (!now.on) {
          finger = null;
          carried = { x: 0, y: 0 };
          fire.classList.remove('lc-ht-held');
        }
      }
      if (!now.on) return;
      if (next.hidden === now.next) {
        next.hidden = !now.next;
        if (now.next) again(next, 'lc-ht-in');
      }
      if (now.steering && !ghostDone) ghostDone = true;
      if (ghost.hidden !== ghostDone) ghost.hidden = ghostDone;
      const w = now.weapon ?? '';
      if (w !== drawn.weapon) {
        drawn.weapon = w;
        fire.hidden = !w;
        if (w) {
          face.innerHTML = touchPicture(w);
          again(fire, 'lc-ht-in');
          other.innerHTML = touchPicture(w === 'guns' ? 'mortar' : 'guns');
        } else finger = null;
      }
      if (now.both !== drawn.both || other.hidden === (now.both && !!w)) {
        drawn.both = now.both;
        other.hidden = !now.both || !w;
      }
      // (Two pixels of the ring at a time: written only when it shows.)
      const part = Math.round(Math.max(0, Math.min(1, now.loaded)) * 90) / 90;
      if (part !== drawn.part) {
        drawn.part = part;
        load.setAttribute('stroke-dashoffset', (RING * (1 - part)).toFixed(1));
      }
      const ready = part >= 1;
      if (ready !== drawn.ready) {
        drawn.ready = ready;
        fire.classList.toggle('lc-ht-loading', !ready);
        if (ready) again(fire, 'lc-ht-ready');
      }
      const a = now.act;
      const k = a ? `${a.name}|${a.can ? 1 : 0}|${a.price ?? ''}|${a.count ?? ''}` : '';
      if (k !== drawn.act) {
        const fresh = drawn.act.split('|')[0] !== (a?.name ?? '');
        drawn.act = k;
        act.hidden = !a;
        if (a) {
          const word = lines.line(`helm-touch.${KNOWN.has(a.name) ? a.name : 'place'}` as Parameters<typeof lines.line>[0]);
          act.dataset.act = a.name;
          act.setAttribute('aria-label', word);
          act.innerHTML = `${touchPicture(a.name)}<b class="lc-ht-word"></b>${a.price ? `<span class="lc-ht-price">${COIN_PICTURE}<i></i></span>` : ''}${a.count ? '<span class="lc-ht-count"></span>' : ''}`;
          act.querySelector('.lc-ht-word')!.textContent = word;
          if (a.price) act.querySelector('.lc-ht-price i')!.textContent = a.price;
          if (a.count) act.querySelector('.lc-ht-count')!.textContent = String(a.count);
          act.classList.toggle('lc-ht-lacking', !a.can);
          if (fresh) again(act, 'lc-ht-in');
        }
      }
    },
    dispose: () => el.remove(),
  };
}

/** The acts with a word and a picture of their own (one added later shows the spyglass). */
export const KNOWN: ReadonlySet<string> = new Set(['relight', 'talk', 'raise', 'moor', 'hail', 'join', 'sorry', 'spear', 'harpoon', 'mend', 'salvage', 'wreck-find', 'take', 'castaways', 'cast-off', 'read', 'treasure', 'place', 'tow', 'loose', 'lift', 'light', 'dive', 'surface', 'race']);
