// The red pins at the helm (Fighting 13), from ./pins.ts: a small red map pin over every gun pinned, in screen
// space on the sea's layer, the size of the helm's own marks and no text. When a gun fires (a new ball of the duel's
// from it), its pin pulses once and a thin ring goes out from its head; when a gun is lost, its pin fades and drops
// away. A gun off the screen has a small red pointer at the screen's edge (fight-view's `edgeOf`, the sea's own edge
// mark's margins) pointing the way to it; pointers at one place are one, and none stands on the sea's own mark (the
// nearest foe firing from out of the view). Only at the helm, never over the map. Nothing here is saved.
//
// (2026-12-15, Derek: "with an exclamation point once they see you, one-time") The first time a gun of blocks has
// her within WGUN.sight while its pin is on the screen, a "!" pops up over its pin and fades: once a gun, never again
// this game (the guns turn to her at the same distance: ../wonder-guns/wonder-guns.show.ts). (World 11) A lookout's
// guns at their own sight, farther. (Fighting 15) A Grey Court warship's the same, the first time she is within
// NAVY.sight of it (its patrol turns on her then).

import type { EyePose } from '@/render/api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { edgeOf, FIGHT } from '@/life/lights/sea/fight-view';
import { seaOf } from '@/life/lights/sea/show';
import { appView, mapK } from '@/life/lights/view';
import { canvasBox, stillBox } from '../../boxes';
import duel from '../duel/duel.rules';
import { isWonderGun, WGUN } from '../wonder-guns/wonder-guns.rules';
import { isNavy, NAVY } from '../foes/grey-navy/grey-navy.rules';
import { pinsOf, spread, type PinSource, type Pointer } from './pins';
import './pins.css';
import { onPage, seaLayer, theOne } from '@/life/page';

const NS = 'http://www.w3.org/2000/svg';
/** Seconds a lost gun's pin takes to fade (as pins.css). */
const GONE = 0.45;

interface Pin {
  el: HTMLElement;
  /** Seconds since its gun was lost, or null: it stands. */
  gone: number | null;
}

interface State {
  stage: LifeStage;
  pins: Map<string, Pin>;
  pointers: HTMLElement[];
  /** The duel's balls of pinned guns seen so far (`foe@fired`): a ball not among them is a shot just fired. */
  balls: Set<string>;
  /** Guns that have shown their "!" (once a gun). */
  spotted: Set<string>;
}

const layerOf = seaLayer;
/** The loading drawing (index.html, ../../../../app/loader.ts) still over the world: a "!" there would never be seen. */
const curtained = (): boolean => onPage('lc-loading');

function svg(view: string, draw: (s: SVGSVGElement) => void): SVGSVGElement {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', view);
  draw(s);
  return s;
}
function shape(s: SVGSVGElement, tag: string, attrs: Record<string, string>): void {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  s.appendChild(el);
}

function makePin(layer: HTMLElement): HTMLElement {
  const el = document.createElement('div');
  el.className = 'lc-pin';
  el.dataset.ui = 'fight-pin';
  const body = document.createElement('div');
  body.className = 'lc-pin-body';
  body.appendChild(
    svg('0 0 16 22', (s) => {
      shape(s, 'path', { d: 'M 8 20.6 C 6.6 18.2 1.6 12.6 1.6 8 A 6.4 6.4 0 0 1 14.4 8 C 14.4 12.6 9.4 18.2 8 20.6 Z' });
      shape(s, 'circle', { cx: '8', cy: '8', r: '2.4' });
    }),
  );
  el.appendChild(body);
  layer.appendChild(el);
  return el;
}

function makePointer(layer: HTMLElement): HTMLElement {
  const el = document.createElement('div');
  el.className = 'lc-pin-edge';
  el.dataset.ui = 'fight-pin-edge';
  el.appendChild(svg('-9 -9 18 18', (s) => shape(s, 'path', { d: 'M -6 -6 L 8 0 L -6 6 L -3 0 Z' })));
  layer.appendChild(el);
  return el;
}

/** CSS pixels a pin stands up from its point, and with its "!" over it. */
const TALL = { pin: 26, spot: 52 } as const;

/** A pulse, once: the class taken off and put back so its animation runs again. */
function pulse(el: HTMLElement): void {
  el.classList.remove('lc-pin-fire');
  void el.offsetWidth;
  el.classList.add('lc-pin-fire');
}

/** The "!" over a gun's pin: it pops up, holds, and fades (pins.css), and stays faded. */
function spot(pin: HTMLElement): void {
  const el = document.createElement('div');
  el.className = 'lc-pin-spot';
  el.dataset.ui = 'fight-pin-spot';
  el.textContent = '!';
  pin.appendChild(el);
}

/** Where the sea's own edge mark stands now, if it shows. */
function seaMark(layer: HTMLElement): { x: number; y: number }[] {
  const m = layer.querySelector<HTMLElement>('[data-ui="sea-edge"]');
  if (!m || m.hidden) return [];
  const t = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(m.style.transform);
  return t ? [{ x: Number(t[1]), y: Number(t[2]) }] : [];
}

function clear(st: State): void {
  for (const p of st.pins.values()) p.el.remove();
  st.pins.clear();
  for (const el of st.pointers) el.hidden = true;
}

export default defineSystem<State>({
  id: 'lights.fighting.pins',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, pins: new Map(), pointers: [], balls: new Set(), spotted: new Set() }),
  update(st, dt) {
    const e = empireOf(st.stage) as (PinSource & object) | null;
    const voyage = seaOf(st.stage)?.voyage;
    const view = appView();
    const layer = layerOf();
    const eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
    if (!e || !voyage?.helm || !view?.canvas || !eye || !layer || mapK() > 0.05) return clear(st);
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
    const pinned = pinsOf(e, voyage.boat);

    // Shots just fired by a pinned gun: its pin pulses.
    const d = contentOf(e, duel);
    const ids = new Set(pinned.map((p) => p.id));
    const balls = new Set<string>();
    for (const b of d?.balls ?? []) {
      if (!ids.has(b.foe)) continue;
      const k = `${b.foe}@${b.fired}`;
      balls.add(k);
      if (!st.balls.has(k)) {
        const pin = st.pins.get(b.foe);
        if (pin) pulse(pin.el);
      }
    }
    st.balls = balls;

    // (2026-12-16) A pin or edge pointer never stands over the helm's bars and cards (the foe's health bar, hers, the
    // Missions), nor the helm's caption (Fighting 25: "Bombs! Sail out from under them"): it would cover their words.
    // (Platform 33) Looked for only when there is a pin or a pointer to place, and by the boxes kept (../../boxes.ts).
    let looked: { lr: DOMRect; cards: DOMRect[] } | null = null;
    const over = (): { lr: DOMRect; cards: DOMRect[] } => {
      const caption = theOne('[data-ui="job-show"]');
      const all = [...layer.querySelectorAll<HTMLElement>('[data-ui="foe-bar"], [data-ui="own-bar"], [data-ui="helm-missions"]'), ...(caption ? [caption] : [])];
      return { lr: canvasBox(layer), cards: all.filter((c) => !c.closest('[hidden]')).map(stillBox).filter((r) => r.width > 0) };
    };
    // (It stands up from its point: `tall` the pixels under a card that it needs.)
    const covered = (x: number, y: number, tall = 14): boolean => {
      const { lr, cards } = (looked ??= over());
      return cards.some((r) => x >= r.left - lr.left - 14 && x <= r.right - lr.left + 14 && y >= r.top - lr.top - 24 && y <= r.bottom - lr.top + tall);
    };
    const off: Pointer[] = [];
    for (const p of pinned) {
      let pin = st.pins.get(p.id);
      if (!pin || pin.gone !== null) {
        pin?.el.remove();
        pin = { el: makePin(layer), gone: null };
        st.pins.set(p.id, pin);
      }
      const at = eyeToScreen(eye, [p.x, p.y, p.z], w, h);
      const on = !!at && at[0] >= FIGHT.seen && at[0] <= w - FIGHT.seen && at[1] >= FIGHT.seen && at[1] <= h - FIGHT.seen && !covered(at[0], at[1], TALL.pin);
      pin.el.hidden = !on;
      if (on && !pin.el.classList.contains('lc-pin-in')) pin.el.classList.add('lc-pin-in');
      if (on) pin.el.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px)`;
      const sight = p.sight ?? (isWonderGun(p.id) ? WGUN.sight : isNavy(p.id) ? NAVY.sight : -1);
      if (on && !st.spotted.has(p.id) && !curtained() && Math.hypot(p.x - voyage.boat.x, p.z - voyage.boat.z) <= sight) {
        st.spotted.add(p.id);
        if (!covered(at![0], at![1], TALL.spot)) spot(pin.el);
      }
      else {
        const edge = edgeOf(eye, [p.x, p.y, p.z], w, h);
        if (edge) off.push(edge);
      }
    }
    // Lost: the pin fades and drops away, then is gone.
    for (const [id, pin] of st.pins) {
      if (ids.has(id)) continue;
      if (pin.gone === null) {
        pin.gone = 0;
        pin.el.classList.add('lc-pin-gone');
      } else if ((pin.gone += dt) >= GONE) {
        pin.el.remove();
        st.pins.delete(id);
      }
    }

    const shown = spread(off, seaMark(layer)).filter((p) => !covered(p.x, p.y));
    shown.forEach((p, i) => {
      const el = (st.pointers[i] ??= makePointer(layer));
      el.hidden = false;
      el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) rotate(${p.turn.toFixed(1)}deg)`;
    });
    for (let i = shown.length; i < st.pointers.length; i++) st.pointers[i]!.hidden = true;
  },
  dispose(st) {
    clear(st);
    for (const el of st.pointers) el.remove();
    st.pointers = [];
  },
});
