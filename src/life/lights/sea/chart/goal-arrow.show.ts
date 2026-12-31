// The way to the mission chosen, at the helm (Sea 47): the map's gold pin at the edge of the view, its tip the way the
// place lies, and how far it is; where the place is in the view, the pin stands over it. Owner: Sea.
//
// The chosen one is the nearest, or the one she clicked in the Missions or on the map (./goals.ts). It only points:
// nothing while she is fired at, in a race, a film or a flight, nothing once she is there (a find: once it is offered), and nothing while the world map is up.
//
// (Sea 52) It points along the water, not over the land: to the next turning of the way there (./goal-way.ts), at the
// edge of the view on the line she would sail there, until the place is in sight over open water. The distance is
// to the place, as the crow. (Sea 60, Derek 2026-12-31: "directional pointers point at the sky") It always stands on the
// water: over a place near enough to see, else no further ahead of her than she can see plainly, never up at the horizon. Where it points now is read a few times a second, and the pin glides to it.

import { SEA_Y } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { appView } from '@/life/lights/view';
import { findsOf } from '@/life/lights/finds/finds';
import { seaLayer, theOne } from '@/life/page';
import type { EyePose } from '@/render/api';
import { FIND_REACH } from '@/world/big/finds';
import { eyeToScreen } from '../eye';
import { raceNow } from '../race/race';
import { seaOf } from '../show';
import lines from './chart.lines';
import { GoalWay, MOVED } from './goal-way';
import { goalsOf, pinSvg, tipTo, type Goal } from './goals';

/** Columns from the place within which nothing points any more; how near a find the way to it leads (as her own course does, src/empire/voyage/voyage.ts); metres a column is said to be; seconds between reads; the room kept at the edges (CSS pixels). */
const ARROW = { there: 12, find: FIND_REACH - 1.5, metres: 4, every: 0.3, side: 40, top: 96, bottom: 150 } as const;
/** The room under a pin that points along the water, and the low corners it keeps out of (CSS pixels): the chart's, the keys'. */
const FOOT = { up: 90, wide: 190, high: 150 } as const;
/** Columns off to which a place wears its pin; and how far ahead of her at most one that points the way stands. */
const SEEN = { place: 45, ahead: 20 } as const;
/** Seconds the pin takes to glide most of the way to where it points now. */
const GLIDE = 0.22;

/** What stands on the view that the pin keeps clear of: the small chart, its buttons and the Missions. */
const CARDS = '[data-ui="helm-chart"], .lc-helm-column, .lc-helm-column-touch > .lc-places, [data-ui="helm-missions"]';
/** The pin with its distance, to any side of its tip (CSS pixels), and over how many more it makes way for a card. */
const PIN = { wide: 34, high: 46, ramp: 80 } as const;

type Card = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

/** The cards on a view now, from its own corner. */
function cardsOn(canvas: object): Card[] {
  const o = (canvas as HTMLElement).getBoundingClientRect(), out: Card[] = [];
  for (const el of document.querySelectorAll(CARDS)) {
    const c = el.getBoundingClientRect();
    if (c.width > 0 && c.height > 0) out.push({ left: c.left - o.left, right: c.right - o.left, top: c.top - o.top, bottom: c.bottom - o.top });
  }
  return out;
}

/** Moves a pin at the view's edge clear of the cards there: above those in the lower half, below those in the upper, more and more as it comes to them. */
export function clearOf(cards: readonly Card[], p: { x: number; y: number }, h: number): void {
  let up = 0, down = 0;
  for (const c of cards) {
    const k = 1 - (Math.max(c.left - p.x, p.x - c.right, 0) - PIN.wide) / PIN.ramp;
    if (k <= 0) continue;
    if (c.top + c.bottom > h) up = Math.max(up, (p.y - (c.top - PIN.high)) * Math.min(1, k));
    else down = Math.max(down, (c.bottom + PIN.high - p.y) * Math.min(1, k));
  }
  p.y += down - up;
}

/** Where the pin stands on a w × h view over the place itself, or null: the place is out of the view, or under a card. */
export function pinOver(eye: EyePose, x: number, z: number, w: number, h: number, cards: readonly Card[] = []): { x: number; y: number } | null {
  const p = eyeToScreen(eye, [x, SEA_Y + 1.5, z], w, h);
  if (!p || p[0] < ARROW.side || p[0] > w - ARROW.side || p[1] > h - Math.min(ARROW.bottom, h * 0.35)) return null;
  const y = Math.max(Math.min(ARROW.top, h * 0.3), p[1]);
  if (cards.some((c) => p[0] > c.left - PIN.wide && p[0] < c.right + PIN.wide && y > c.top && y < c.bottom + PIN.high)) return null;
  return { x: p[0], y };
}

/**
 * Where the pin stands on a w × h view when it points over the water from her to (x, z), and the way its tip points: on
 * the line she would sail as it is seen, at the edge of the view's room (its low corners cut off: the chart and the keys), or SEEN.ahead of her if that is nearer.
 */
export function pinToward(eye: EyePose, her: { x: number; z: number }, x: number, z: number, w: number, h: number): { x: number; y: number; dx: number; dy: number } {
  const d = Math.hypot(x - her.x, z - her.z) || 1, l = ARROW.side, r = w - l, t = Math.min(ARROW.top, h * 0.3), b = h - Math.min(FOOT.up, h * 0.25);
  const at = eyeToScreen(eye, [her.x, SEA_Y, her.z], w, h) ?? [w / 2, h * 0.7];
  const on = eyeToScreen(eye, [her.x + ((x - her.x) / d) * 0.5, SEA_Y, her.z + ((z - her.z) / d) * 0.5], w, h) ?? [at[0], at[1] - 1];
  const n = Math.hypot(on[0] - at[0], on[1] - at[1]) || 1, dx = (on[0] - at[0]) / n, dy = (on[1] - at[1]) / n;
  const sx = Math.min(r - 1, Math.max(l + 1, at[0])), sy = Math.min(b - 1, Math.max(t + 1, at[1]));
  // (Each edge as "out · p ≤ far"; the cut corners from (l, b − high) to (l + wide, b), and the same on the right.)
  const wide = Math.min(FOOT.wide, w * 0.3), high = Math.min(FOOT.high, h * 0.3);
  let go = Infinity;
  for (const [ox, oy, far] of [[-1, 0, -l], [1, 0, r], [0, -1, -t], [0, 1, b], [-high, wide, wide * (b - high) - high * l], [high, wide, wide * (b - high) + high * r]] as const) {
    const out = dx * ox + dy * oy;
    if (out > 1e-6) go = Math.min(go, Math.max(0, (far - sx * ox - sy * oy) / out));
  }
  const k = Math.min(d, SEEN.ahead) / d, up = eyeToScreen(eye, [her.x + (x - her.x) * k, SEA_Y, her.z + (z - her.z) * k], w, h);
  if (up) go = Math.min(go, Math.max(0, (up[0] - sx) * dx + (up[1] - sy) * dy));
  return { x: sx + dx * go, y: sy + dy * go, dx, dy };
}

interface At {
  x: number;
  y: number;
  turn: number;
  on: boolean;
}

interface State {
  stage: LifeStage;
  el: HTMLElement | null;
  pin: SVGElement | null;
  far: HTMLElement | null;
  goal: Goal | null;
  /** The goal is a find (a dark lighthouse, a wreck): it is pointed at till she has come within its reach and is offered it. */
  find: boolean;
  readIn: number;
  /** The way to it over the water, and one being laid to take its place (the place moved, a pier was built). */
  way: GoalWay | null;
  next: GoalWay | null;
  to: { x: number; z: number } | null;
  /** How far the pin still stands from where it points (it glides there). */
  off: { x: number; y: number; turn: number };
  cards: Card[];
  /** Where it pointed last. */
  at: At | null;
  drawn: string;
}

/** A find she has reached is the place. */
const isAt = (f: { x: number; z: number } | null, g: Goal): boolean => !!f && f.x + 0.5 === g.x && f.z + 0.5 === g.z;

/** Adds to `off` what keeps the pin where it stood as where it points changes from `was` to `now`. */
function glide(off: State['off'], was: At, now: At): void {
  off.x += was.x - now.x;
  off.y += was.y - now.y;
  off.turn += was.turn - now.turn;
  off.turn = Math.atan2(Math.sin(off.turn), Math.cos(off.turn));
}

export default defineSystem<State>({
  id: 'lights.sea.goal-arrow',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, el: null, pin: null, far: null, goal: null, find: false, readIn: 0, way: null, next: null, to: null, off: { x: 0, y: 0, turn: 0 }, cards: [], at: null, drawn: '' }),
  update(st, dt) {
    if (typeof document === 'undefined') return;
    const sea = seaOf(st.stage), v = sea?.voyage, view = appView(), eye = (view?.getEyeCamera?.() ?? null) as EyePose | null;
    // (The small chart stands exactly while she steers: not in a glide, a film, a flight, or behind the world map.)
    const chart = theOne('[data-ui="helm-chart"]');
    const steering = !!v?.helm && !!eye && !!view?.canvas && !!chart && !chart.hidden && !sea?.underFire && !raceNow();
    const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
    /** Where it stands for what is known now. */
    const stand = (): At | null => {
      if (!st.goal || !st.way) return null;
      const over = st.to || Math.hypot(st.goal.x - v!.boat.x, st.goal.z - v!.boat.z) > SEEN.place ? null : pinOver(eye!, st.goal.x, st.goal.z, w, h, st.cards), to = st.to ?? st.goal;
      if (over) return { ...over, on: true, turn: 0 };
      const p = pinToward(eye!, v!.boat, to.x, to.z, w, h);
      clearOf(st.cards, p, h);
      return { x: p.x, y: p.y, on: false, turn: tipTo(p.dx, p.dy) };
    };
    if ((st.readIn -= dt) <= 0) {
      st.readIn = ARROW.every;
      const was = steering ? stand() : null, id = st.goal?.id;
      st.goal = steering ? (goalsOf()[0] ?? null) : null;
      if (st.goal) {
        const g = st.goal, solid = v!.solid;
        st.find = !!findsOf(st.stage)?.finds.some((f) => f.x + 0.5 === g.x && f.z + 0.5 === g.z);
        const reach = st.find ? ARROW.find : Infinity;
        const fits = (way: GoalWay | null): boolean => !!way && way.solid === solid && way.reach === reach && Math.hypot(way.goal.x - g.x, way.goal.z - g.z) <= MOVED;
        if (id !== g.id && !fits(st.way)) st.way = null;
        if (!fits(st.way) && !fits(st.next)) st.next = new GoalWay({ x: g.x, z: g.z }, solid, reach);
        st.cards = cardsOn(view!.canvas!);
        st.to = st.way?.from(v!.boat, g) ?? null;
        const now = stand();
        if (was && now && id === g.id && st.el && !st.el.hidden) glide(st.off, was, now);
        else st.off = { x: 0, y: 0, turn: 0 };
        st.at = now;
      } else if (!v?.helm) st.way = st.next = null;
    }
    // (Laid on a slice at a time; done, it is only read.)
    if (steering && st.goal) {
      if (st.next) {
        if (st.next.lay(v!.boat)) [st.way, st.next, st.readIn] = [st.next, null, 0];
      } else st.way?.lay(v!.boat);
    }
    const g = steering ? st.goal : null, d = g ? Math.hypot(g.x - v!.boat.x, g.z - v!.boat.z) : 0, at = g ? stand() : null;
    // (Wonders 02: a wonder she may light from here is reached, however far in its light hangs.)
    const there = !!g && ((!!g.first && !!v!.light) || (st.find ? d < FIND_REACH || isAt(v!.reached, g) : d < ARROW.there));
    // (Wonders 02: in the view its targets wear their own marks. Fighting 55: also where the way there goes round.)
    if (!g || !at || there || (g.first && (at.on || pinOver(eye!, g.x, g.z, w, h)))) {
      st.at = null;
      if (st.el && !st.el.hidden) st.el.hidden = true;
      return;
    }
    if (!st.el?.isConnected) {
      const layer = seaLayer();
      if (!layer) return;
      const el = document.createElement('div');
      el.className = 'lc-goal-arrow';
      el.dataset.ui = 'goal-arrow';
      el.innerHTML = `${pinSvg()}<span></span>`;
      layer.prepend(el);
      Object.assign(st, { el, pin: el.querySelector('svg'), far: el.querySelector('span'), drawn: '' });
    }
    st.el!.hidden = false;
    // (The view turned the place in or out of it.)
    if (st.at && st.at.on !== at.on) glide(st.off, st.at, at);
    st.at = at;
    const slow = Math.exp(-dt / GLIDE);
    for (const k of ['x', 'y', 'turn'] as const) st.off[k] = Math.abs(st.off[k] * slow) < 0.01 ? 0 : st.off[k] * slow;
    const x = at.x + st.off.x, y = at.y + st.off.y, turn = at.turn + st.off.turn;
    const words = lines.line('chart.far', { n: Math.round((d * ARROW.metres) / 10) * 10 });
    const key = `${x.toFixed(1)},${y.toFixed(1)},${turn.toFixed(2)},${words}`;
    if (key === st.drawn) return;
    st.drawn = key;
    st.el!.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    st.pin!.style.transform = `rotate(${turn.toFixed(2)}rad)`;
    // (Under a pin at the edge, or its round end where its tip is up; over one on its place, and one that points down the view.)
    st.far!.style.transform = at.on || Math.cos(turn) > 0.5 ? 'translate(0, -32px)' : `translate(${(Math.sin(turn) * 8).toFixed(0)}px, ${(22 - 12 * Math.min(0, Math.cos(turn))).toFixed(0)}px)`;
    if (st.far!.textContent !== words) st.far!.textContent = words;
  },
  dispose(st) {
    st.el?.remove();
  },
});
