// What the helm is told of the guns against her (Fighting 35; the red pins and the red arrows at the screen's edge are
// gone: red is where a shot lands, ../landing, and her own target, ../target). In screen space on the sea's layer, in the
// helm's ink and paper, and nothing of it stays:
//
//   the ball  a gun off the screen has just fired at her ship: a cannonball and an arrow at the screen's edge, on the way it lies,
//             that swell and fade in ARC.life seconds. Guns that lie one way fire as one.
//   the "!"   (2026-12-15, Derek: "with an exclamation point once they see you, one-time") the first time a gun has her
//             within its sight while it is on the screen, a "!" pops up over it and fades: once a gun, never again this
//             game (./guns-near.ts says which guns, and from how far).

import type { EyePose } from '@/render/api';
import { craftKey } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { edgeOf, FIGHT, touchMargins } from '@/life/lights/sea/fight-view';
import { seaOf } from '@/life/lights/sea/show';
import { appView, mapK } from '@/life/lights/view';
import { offPage } from '@/life/lights/tag/keep-clear';
import { onPage, seaLayer, theOne } from '@/life/page';
import { SEA_Y } from '@/core/grid';
import { canvasBox, stillBox } from '../../boxes';
import duel, { type DuelBall } from '../duel/duel.rules';
import { gunsNear, sightOf, type GunSource } from './guns-near';
import './under-fire.css';

/** Seconds an arc and a "!" stand (as under-fire.css); arcs nearer than this (CSS pixels) are one; how far one reaches from its middle. */
const ARC = { life: 0.9, apart: 90, half: 18 } as const, SPOT = 1.9;
/** Pixels a "!" stands up from its gun. */
const TALL = 34;

interface Spot {
  el: HTMLElement;
  age: number;
}
interface State {
  stage: LifeStage;
  balls: WeakSet<DuelBall>;
  arcs: { el: HTMLElement; x: number; y: number; age: number }[];
  spots: Map<string, Spot>;
  /** Guns that have shown their "!" (once a gun). */
  spotted: Set<string>;
}

function clear(st: State): void {
  for (const a of st.arcs) a.el.remove();
  for (const s of st.spots.values()) s.el.remove();
  st.arcs = [];
  st.spots.clear();
}

function put(layer: HTMLElement, cls: string, ui: string, html: string): HTMLElement {
  const el = document.createElement('div');
  el.className = cls;
  el.dataset.ui = ui;
  el.innerHTML = html;
  layer.appendChild(el);
  return el;
}
/** A cannonball and an arrow to where it comes from (+x: off the screen). (Look 09: it was a bare white curve, and nobody could tell what flashed at the edge.) */
const ARC_ART = '<svg viewBox="-14 -34 28 68"><circle class="lc-fired-ball" cx="-6" cy="0" r="8"/><path class="lc-fired-glint" d="M-10 -2.500a4.500 4.500 0 0 1 3 -2.500"/><path class="lc-fired-under" d="M7 -9L16 0L7 9"/><path class="lc-fired-line" d="M7 -9L16 0L7 9"/></svg>';

export default defineSystem<State>({
  id: 'lights.fighting.under-fire',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, balls: new WeakSet(), arcs: [], spots: new Map(), spotted: new Set() }),
  update(st, dt) {
    const e = empireOf(st.stage) as GunSource | null;
    const voyage = seaOf(st.stage)?.voyage;
    const view = appView();
    const layer = seaLayer();
    const eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
    if (!e || !voyage?.helm || !view?.canvas || !eye || !layer || mapK() > 0.05) return clear(st);
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight;

    // ── shots just fired at her from off the screen ──
    const helm = craftKey(voyage.craft as Parameters<typeof craftKey>[0]);
    for (const b of contentOf(e, duel)?.balls ?? []) {
      if (st.balls.has(b)) continue;
      st.balls.add(b);
      if (b.craft !== helm) continue;
      const at = edgeOf(eye, [b.fromX, SEA_Y + 0.6, b.fromZ], w, h, w < 700 || h < 500 ? touchMargins(w, h).mark : undefined);
      if (!at || st.arcs.some((a) => Math.hypot(a.x - at.x, a.y - at.y) < ARC.apart)) continue;
      const el = put(layer, 'lc-fired', 'fired-on', ARC_ART);
      // (Look 09: a shot from the lower left had its mark under the small map.)
      const [px, py] = offPage(at.x, at.y, ARC.half, layer);
      el.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px) rotate(${at.turn.toFixed(1)}deg)`;
      st.arcs.push({ el, x: at.x, y: at.y, age: 0 });
    }
    if (st.arcs.length)
      st.arcs = st.arcs.filter((a) => {
        if ((a.age += dt) < ARC.life) return true;
        a.el.remove();
        return false;
      });

    // ── a gun's first sight of her ──
    // (Not under the drawing the page loads behind, where it would never be seen.)
    const guns = gunsNear(e, voyage.boat);
    let cards: { left: number; top: number; cards: DOMRect[] } | null = null;
    // (2026-12-16) Never over the helm's bars, cards and caption: it would cover their words.
    const covered = (x: number, y: number): boolean => {
      if (!cards) {
        const box = canvasBox(layer), caption = theOne('[data-ui="job-show"]');
        const all = [...layer.querySelectorAll<HTMLElement>('[data-ui="foe-bar"], [data-ui="own-bar"], [data-ui="helm-missions"], [data-ui="helm-column"]'), ...(caption ? [caption] : [])];
        cards = { left: box.left, top: box.top, cards: all.filter((c) => !c.closest('[hidden]')).map(stillBox).filter((r) => r.width > 0) };
      }
      const { left, top } = cards;
      return cards.cards.some((r) => x >= r.left - left - 14 && x <= r.right - left + 14 && y >= r.top - top - 6 && y <= r.bottom - top + TALL);
    };
    for (const g of guns) {
      const up = st.spots.get(g.id);
      if (!up && (st.spotted.has(g.id) || Math.hypot(g.x - voyage.boat.x, g.z - voyage.boat.z) > sightOf(g) || onPage('lc-loading'))) continue;
      const at = eyeToScreen(eye, [g.x, g.y, g.z], w, h);
      const on = !!at && at[0] >= FIGHT.seen && at[0] <= w - FIGHT.seen && at[1] >= FIGHT.seen && at[1] <= h - FIGHT.seen;
      if (!up) {
        if (!on) continue;
        st.spotted.add(g.id);
        if (covered(at[0], at[1])) continue;
      }
      const s = up ?? { el: put(layer, 'lc-spotted', 'gun-spotted', '<span>!</span>'), age: 0 };
      if (!up) st.spots.set(g.id, s);
      s.el.hidden = !on;
      if (on) s.el.style.transform = `translate(${Math.round(at[0])}px, ${Math.round(at[1])}px)`;
    }
    for (const [id, s] of st.spots) {
      if ((s.age += dt) < SPOT) continue;
      s.el.remove();
      st.spots.delete(id);
    }
  },
  dispose: clear,
});
