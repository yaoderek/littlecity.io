// The siege of the Iron City as it is seen (World 13), from its rules (./iron-city.rules.ts) and nothing else.
//
//   the boom      when its rules say the boom is down, each of its timbers still standing goes up in the one blast
//                 (the Free game's mischief blast, the cannonball's own), one after another across the mouth, BOOM_GAP
//                 seconds apart: the way in is open (rubble on the water bars nothing). A reloaded save whose boom is
//                 down and its timbers already rubble does nothing.
//   the smoke     the city's works' stacks (./iron-works.show.ts) smoke while she is within SMOKE_NEAR columns of the city: a soft puff from
//                 each stack's top every SMOKE seconds, drifting downwind (the steamers' own puff, src/life/ships/tug.ts).
//   the Missions  the siege's first step not done, with its hint (the logbook's hook: shown in the Missions ashore and
//                 at the helm, its hint tucked with them): breach the outer wall (the gate towers' guns, n of m), sink
//                 the ironclads (n of m), silence the inner ring (n of m), light the Iron Light. Leads while she is near.
//                 (Sea 40) Won, at the helm: her new ship, the ironclad, until she has one.
//   the hand      the first time she sights the city at the helm, the guide's hand points at the gate towers for HAND
//                 seconds (the lookout towers' glove, ../towers/towers.show.ts).
//   the words     her first sight of the city (the helm's caption, and its hint on the passing line), the boom going,
//                 the treasury, the iron plate and her new ship when the Iron Light is lit. (Its conquest is the conquest's own.)

import { CELL_H, key, keyX, keyZ } from '@/core/grid';
import type { World } from '@/core/world';
import type { ShapePlan } from '@/resolve/plan';
import type { EyePose } from '@/render/api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import { fxOf } from '@/life/fx/fx';
import { place } from '@/life/motion/pose';
import { PALETTE, RAMPS } from '@/style/palette';
import { ruinStage } from '@/world/damage';
import { chimneys, GATE_TOP, GATE_X, MZ } from '../../wonders/iron-city.plan';
import { empireOf } from '../../empire';
import { eyeToScreen, seenOnScreen } from '../../sea/eye';
import { sayAtSea, seaOf } from '../../sea/show';
import { passLine } from '../../tag/passing';
import { addTodos } from '../../todo';
import { appView } from '../../view';
import { lookingFrom } from '../sight';
import { rewardOf } from '../wonder-task/wonder-task.show';
import lines from './iron-city.lines';
import siege, { SIEGE, type Siege, type SiegeTold } from './iron-city.rules';
import sieges from '../siege/siege.rules';
import { onPage, seaLayer } from '@/life/page';

/** Seconds between the boom's timbers going up; the blast's power (her cannonball's). */
const BOOM_GAP = 0.28, BOOM_POWER = 1.5;
/** Seconds between a chimney's puffs; within this many columns of the city's middle only. */
const SMOKE = 1.3, SMOKE_NEAR = 160;
/** Seconds the hand points at the gate. */
const HAND = 14;
/** The city within its lagoon lies within this of its middle (columns). */
const HILL = 38;
/** Seconds a said line stays. */
const SAY = 6;

interface State {
  stage: LifeStage;
  world: World | null;
  shape: ShapePlan | null;
  seenTold: WeakSet<SiegeTold>;
  /** The boom's timbers still to blow, and seconds to the next. */
  blowing: { x: number; z: number }[];
  blowIn: number;
  smoke: number[];
  puffs: number;
  hand: { el: HTMLElement; t: number } | null;
  handDone: boolean;
  untodo: (() => void) | null;
  later: { in: number; text: string; ui: string; life: number }[];
}

const GLOVE =
  `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M15.4 4.2 L33.6 4.4 L33.2 10.6 L15.6 10.4 Z" fill="${RAMPS.roof[1]}"/>` +
  `<path d="M16 10.6 L33 10.8 Q37.6 17.4 35.6 24.8 Q33.6 30.4 27.8 30.6 L26.2 30.4 L26.2 41.8 Q26 45.6 22.8 45.6 Q19.6 45.6 19.6 41.8 L19.6 29.6 Q14.2 28.6 13.4 23.2 Q9.6 21.4 11.4 17.4 Q13.4 14.8 16.4 16.8 Z" fill="${PALETTE.white}"/>` +
  `<path stroke-width="1.2" d="M26.4 24.6 Q30.6 25.8 35 23.6 M26.8 19.4 Q31 20.8 35.8 18.6 M16.4 16.8 Q16.8 20.6 19.6 22.6 M19.6 29.6 L19.6 25.6"/></svg>`;

function caption(stage: LifeStage, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'iron-city', text, x: 0, y: 0, z: 0, life: SAY }, stage);
}

function sayTold(st: State, api: Siege): void {
  for (const tl of api.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    if (tl.what === 'seen') {
      caption(st.stage, lines.line('iron-city.first'));
      passLine(st.stage, { key: 'iron-city:hint', text: lines.line('iron-city.first-hint'), life: 8 });
    } else if (tl.what === 'boom') {
      st.blowing = [...api.boomAt()];
      st.blowIn = 0.6;
      st.later.push({ in: 1.2, text: lines.line('iron-city.boom'), ui: 'iron-city', life: SAY });
    } else if (tl.what === 'called') {
      passLine(st.stage, { key: 'iron-city:called', text: lines.line('iron-city.called'), life: 6 });
    } else if (tl.what === 'second') {
      passLine(st.stage, { key: 'iron-city:second', text: lines.line('iron-city.second'), life: 6 });
    } else if (tl.what === 'won') {
      st.later.push({ in: 2.5, text: lines.line('iron-city.treasury'), ui: 'iron-city', life: 7 });
      if ((tl.n ?? 0) > 0) st.later.push({ in: 5, text: lines.line('iron-city.plate'), ui: 'iron-city-plate', life: 8 });
    }
  }
}

/** Blows the boom's timbers that still stand, one after another (a save whose boom is down finds them rubble). */
function blowBoom(st: State, api: Siege, dt: number): void {
  const w = st.world;
  if (!st.blowing.length) {
    // (A save reloaded with the boom down: any timber still whole is blown at once, quietly, one at a time.)
    if (!api.boomHolds() && w) {
      const left = api.boomAt().filter((b) => {
        const blk = w.blocks.get(key(Math.floor(b.x), 0, Math.floor(b.z)));
        return !!blk && ruinStage(blk.ruin) < 3;
      });
      if (left.length) [st.blowing, st.blowIn] = [left, 0];
    }
    return;
  }
  st.blowIn -= dt;
  if (st.blowIn > 0) return;
  st.blowIn = BOOM_GAP;
  const b = st.blowing.shift()!;
  mischiefOf(st.stage).blastNow([b.x, CELL_H * 0.5, b.z], BOOM_POWER);
}

const PUFF = { actor: 'puff', variant: 'smoke' } as const;
/** Seconds a puff of a stack's smoke lives; how far it climbs and how far the wind carries it (world units); its size at first and at its biggest. */
const PLUME = { life: 6.5, rise: 4.2, drift: 5.5, from: 0.55, to: 2.3 } as const;

/**
 * A puff of a works' stack's smoke from its lip at (x, y, z): the game's own drawn cloud (a house's chimney's, L02),
 * at the stack's size: it swells as it climbs and leans downwind, and thins to nothing at the end of its life.
 */
function stackSmoke(stage: LifeStage, x: number, y: number, z: number, wind: { dirX: number; dirZ: number; strength: number }, n: number): void {
  const carry = PLUME.drift * (0.5 + wind.strength), side = ((n * 0.618) % 1) - 0.5;
  fxOf(stage).play(PUFF, PLUME.life, (t, m) => {
    const grow = Math.min(1, t / 0.55), fade = t > 0.8 ? (1 - t) / 0.2 : 1;
    const s = (PLUME.from + (PLUME.to - PLUME.from) * grow) * fade;
    const out = t * t * 0.6 + t * 0.4;
    place(x + wind.dirX * carry * out + wind.dirZ * side * t * 0.9, y + PLUME.rise * (1 - (1 - t) * (1 - t)) * 0.8 + t * 0.6, z + wind.dirZ * carry * out - wind.dirX * side * t * 0.9, n * 1.9, s, s * 0.9, s, m);
  });
}

/** The works' stacks smoke while she is near. */
function smoke(st: State, api: Siege, dt: number, wind: (x: number, z: number) => { dirX: number; dirZ: number; strength: number }): void {
  const c = api.city;
  const b = lookingFrom(st.stage);
  if (!c || !b || Math.hypot(b.x - c.x, b.z - c.z) > SMOKE_NEAR) return;
  chimneys().forEach((ch, i) => {
    st.smoke[i] = (st.smoke[i] ?? (i * 0.41) % SMOKE) - dt;
    if (st.smoke[i]! > 0) return;
    st.smoke[i] = SMOKE;
    const x = c.x0 + ch.x + 0.5, z = c.z0 + ch.z + 0.5;
    const w = st.world;
    // (A stack whose works' shed is blasted to rubble has fallen: it smokes no more. ./iron-works.show.ts draws the stack.)
    const shed = w?.blocks.get(key(c.x0 + ch.x, ch.foot - 1, c.z0 + ch.z));
    if (w && (!shed || ruinStage(shed.ruin) >= 2)) return;
    // (Under the mist the city is its silhouette: no smoke is drawn crisp over it.)
    if (seaOf(st.stage)?.seen?.(x, z) === false) return;
    stackSmoke(st.stage, x, ch.top * CELL_H, z, wind(x, z), i + st.puffs++);
  });
}

function drawHand(st: State, api: Siege, dt: number): void {
  const layer = seaLayer();
  const voyage = seaOf(st.stage)?.voyage;
  const view = appView();
  const eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
  const c = api.city;
  if (!c) return;
  if (!st.hand && !st.handDone && layer && voyage?.helm && api.seen && api.boomHolds()) {
    const el = document.createElement('div');
    el.className = 'lc-tutor-hand lc-guide-hand';
    el.dataset.ui = 'iron-city-hand';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = GLOVE;
    el.style.pointerEvents = 'none';
    layer.appendChild(el);
    st.hand = { el, t: 0 };
  }
  const h = st.hand;
  if (!h) return;
  // (Not over a new area's name, and its time not spent under it.)
  if (seaOf(st.stage)?.discovering) return void (h.el.hidden = true);
  h.t += dt;
  if (h.t > HAND || !api.boomHolds() || !voyage?.helm || !layer) {
    h.el.remove();
    st.hand = null;
    st.handDone = true;
    return;
  }
  // Over the gate tower north of the mouth, its gun's top.
  const w = view?.canvas?.clientWidth ?? 0, ht = view?.canvas?.clientHeight ?? 0;
  const top = { x: c.x0 + (GATE_X[0] + GATE_X[1]) / 2 + 0.5, y: (GATE_TOP + 1.6) * CELL_H, z: c.z0 + MZ - 6 };
  const over = eye ? eyeToScreen(eye, [top.x, top.y, top.z], w, ht) : null;
  const up = !!over && over[1] < 70;
  const at = up && eye ? eyeToScreen(eye, [top.x, top.y - 6, top.z], w, ht) : over;
  const on = !!at && at[0] > 0 && at[0] < w && at[1] > (onPage('lc-foe-bar-up') ? 90 : 0) && at[1] < ht;
  h.el.hidden = !on;
  h.el.classList.toggle('lc-guide-hand-up', up);
  if (at && on) h.el.style.transform = `translate(${Math.round(at[0] - 28)}px, ${Math.round(up ? at[1] + 6 : at[1] - 56)}px)`;
}

/** (Fighting 46) How far she has got, over all her visits. */
export function soFar(api: Siege): string {
  const { gate, fleet, inner } = api.counts();
  return lines.line('iron-city.so-far', { g: gate[1] - gate[0], go: gate[1], s: fleet[1] - fleet[0], so: fleet[1], i: inner[1] - inner[0], io: inner[1] });
}

/**
 * Whether the city stands on the page: worked out (a far district may come after the page opened: its land alone counts as
 * whole till then), and drawn in full round its middle; asked, it is built (and kept) as near things are.
 */
function built(st: State, c: { x: number; z: number }): boolean {
  const view = appView() as { aheadAt?(x: number, z: number, reach?: number): void; aheadWhole?(): boolean } | undefined;
  if (!view?.aheadAt || !st.shape) return true;
  view.aheadAt(c.x, c.z, HILL);
  let there = false;
  for (const s of st.shape.structures.values()) if ((there = s.cells.some((k) => Math.hypot(keyX(k) - c.x, keyZ(k) - c.z) < 8))) break;
  return there && (view.aheadWhole?.() ?? true);
}

/** The Missions' row: the siege's first step not done. (`first`: Wonders 02's, above every other row while she is in its waters.) */
function row(api: Siege, b: { x: number; z: number } | null, near: boolean, siege: boolean): { id: string; text: string; picture: 'cannon' | 'goldblock'; at: { x: number; z: number }; hint: string; lead: boolean; siege: boolean; first: boolean }[] {
  const c = api.city;
  if (!c || !api.seen) return [];
  const n = api.counts();
  const done = (p: [number, number]): number => p[1] - p[0];
  // (Fighting 46) While she fights, how it is done; else how far she has got.
  const begun = done(n.gate) + done(n.fleet) + done(n.inner) > 0;
  const hint = (how: string): string => (siege || !begun ? how : soFar(api));
  // (Its pin stands at the nearest of what is to be done, not on the city's middle.)
  const nearest = (): { x: number; z: number } => {
    const o = b ?? c;
    const t = api.targets().sort((p, q) => Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z))[0];
    return t ? { x: t.x, z: t.z } : c;
  };
  switch (api.step()) {
    case 'breach':
      return [{ id: 'iron-city', text: lines.line('iron-city.breach', { n: done(n.gate), of: n.gate[1] || 2 }), picture: 'cannon', at: api.mouth() ?? c, hint: hint(lines.line('iron-city.breach-hint')), lead: near, siege, first: near }];
    case 'fleet':
      return [{ id: 'iron-city', text: lines.line('iron-city.fleet', { n: done(n.fleet), of: n.fleet[1] }), picture: 'cannon', at: nearest(), hint: hint(lines.line('iron-city.fleet-hint')), lead: near, siege, first: near }];
    case 'inner':
      return [{ id: 'iron-city', text: lines.line('iron-city.inner', { n: done(n.inner), of: n.inner[1] || 8 }), picture: 'cannon', at: nearest(), hint: hint(lines.line('iron-city.inner-hint')), lead: near, siege, first: near }];
    case 'take':
      return [{ id: 'iron-city', text: lines.line('iron-city.take'), picture: 'goldblock', at: api.treasure(b ?? undefined) ?? api.foot() ?? c, hint: lines.line('iron-city.take-hint'), lead: near, siege, first: near }];
    default:
      return [];
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.iron-city',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, world: null, shape: null, seenTold: new WeakSet(), blowing: [], blowIn: 0, smoke: [], puffs: 0, hand: null, handDone: false, untodo: null, later: [] };
    st.untodo = addTodos(ctx.stage, () => {
      const e = empireOf(st.stage);
      const api = e ? contentOf(e, siege) : null;
      if (!api?.city) return [];
      const b = lookingFrom(st.stage);
      const near = !!b && Math.hypot(b.x - api.city.x, b.z - api.city.z) <= SIEGE.sight + 20;
      // (Wonders 02) What its light gives, and in place of the plain row of the next light.
      const gives = api.step() === 'take' ? undefined : rewardOf('wonder-iron-city');
      return row(api, b, near, contentOf(e!, sieges)?.now?.place === 'iron-city').map((r) => ({ ...r, instead: 'next-light-21', ...(gives ? { gives } : {}) }));
    });
    return st;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage);
    const api = e ? contentOf(e, siege) : null;
    for (const l of st.later) l.in -= dt;
    for (const l of st.later.filter((x) => x.in <= 0)) sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
    st.later = st.later.filter((x) => x.in > 0);
    if (!api?.city) return;
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.ironCity !== api) {
      lc.ironCity = api;
      // (For scripts that aim as she does: where the boom's timbers and the city's standing guns lie on the screen.)
      lc.ironCityOnScreen = () => {
        const view = appView() as Parameters<typeof seenOnScreen>[0] | undefined;
        const guns = (globalThis as { __lc?: { wonderGuns?: { standing(w?: string): readonly { id: string; wonder: string; x: number; z: number; muzzle: number }[] } } }).__lc?.wonderGuns;
        if (!view) return null;
        return {
          boom: api.boomAt().map((b) => seenOnScreen(view, [b.x, CELL_H * 0.5, b.z])),
          guns: (guns?.standing() ?? []).filter((g) => g.wonder.startsWith('iron-city')).map((g) => ({ id: g.id, wonder: g.wonder, x: g.x, z: g.z, p: seenOnScreen(view, [g.x, g.muzzle, g.z]) })),
        };
      };
    }
    api.stands = () => built(st, api.city!);
    sayTold(st, api);
    blowBoom(st, api, dt);
    smoke(st, api, dt, signals.wind);
    drawHand(st, api, dt);
  },
  sync(st, next) {
    st.shape = next.shape;
    st.world = next.shape.world;
  },
  dispose(st) {
    st.hand?.el.remove();
    st.untodo?.();
  },
});
