// The talk with the shipwrecked (Sea 46): its camera and its words. ./rescue.show.ts draws the people it is with.
//
//   near       she slows a little by herself as she comes up to them, once
//   Talk       (../acts/talk.act.ts) she glides alongside their rock and the view flies from hers to one that has her boat
//              and the rock in it, in one move (../../films/flight.ts); the sea goes on moving
//   the talk   one line at a time; a click, a tap, E, Enter or Space for the next. "Come aboard" or "Not now" (Escape too)
//   over       the view flies back to the one she would have had, and the helm is hers as it lands
//
// Stepped before the other shows, as the films are: her helm has set its own eye by then. Owner: Sea.

import { contentOf } from '@/empire/lights/shared/content';
import { SEA_Y } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import type { EyePose } from '@/render/api';
import { headingOf } from '@/empire/voyage/sailing';
import births from '../../births/births.rules';
import { empireOf } from '../../empire';
import { ask, unask } from '../../ask/ask';
import askLines from '../../ask/ask.lines';
import { flight, flightSeconds, smooth } from '../../films/flight';
import { appView } from '../../view';
import { seaOf, type SeaShow } from '../show';
import { alongside, barrelsBy, layRescue, type Lay } from './lay';
import lines from './rescue.lines';
import rescue, { RESCUE, type Rescue } from './rescue.rules';
import { HAUL, talkOf, type Beat, type Talk } from './talk';
import './talk.css';

/** The count's own coin (src/ui/lights/count.ts, a later layer). */
const COIN = '<svg class="lc-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="#f2c14e" stroke="currentColor" stroke-width="1.8"/><path d="M9.2 9.6c0-1.3 1.2-2 2.8-2s2.8.7 2.8 1.9M14.8 14.4c0 1.3-1.2 2-2.8 2s-2.8-.7-2.8-1.9M12 6v12" fill="none" stroke="#9a6a12" stroke-width="1.4" stroke-linecap="round"/></svg>';
/** Seconds she takes to come alongside; seconds from one view of the talk to the other. */
const GLIDE = 3.2, TURN = 1.6;
/** Seconds "New: Cannon" is up before a click may end it, and at the most. */
const NEW = { least: 1.1, most: 4.5 } as const;

interface Hands {
  escapeFirst: (() => boolean) | null;
  keyFirst: ((e: KeyboardEvent) => boolean) | null;
  hand(who: string, on: boolean): void;
  readonly active: unknown;
}
const frameOf = (): Hands | null => (globalThis as { __lc?: { jobs?: { frame?: Hands } } }).__lc?.jobs?.frame ?? null;
interface EyeView {
  getEyeCamera?(): EyePose | null;
  setEyeCamera?(p: EyePose | null): void;
  canvas?: { clientWidth: number; clientHeight: number };
}
type Mut = { x: number; z: number; heading: number; speed: number; throttle: number };

interface Going {
  lay: Lay;
  /** How much of the picture is the talk's (0 to 1, not eased), and which way it goes. */
  k: number;
  secs: number;
  home: boolean;
  /** She glides from here to there. */
  from: Mut;
  to: { x: number; z: number; heading: number } | null;
  glide: number;
  /** Which side of the line from her to them the eye stands. */
  side: 1 | -1;
  /** 0: on her and them; 1: toward the Great Lighthouse. */
  look: number;
  el: HTMLElement;
  line: HTMLElement;
  /** What her answer does (E, X or a click: ../../ask/ask.ts). */
  answer: (a: 'yes' | 'no' | 'next') => void;
  free: () => void;
  said: string;
}
interface State {
  stage: LifeStage;
  going: Going | null;
  slowed: boolean;
}

const nextOf = (st: State, r: Rescue, answer: 'yes' | 'no' | 'next'): void => {
  const t = talkOf(st.stage), g = st.going;
  if (!g || g.home || !t.beat) return;
  const to = (b: Beat | null): void => {
    t.beat = b;
    t.t = 0;
  };
  switch (t.beat) {
    case 'ahoy':
      return answer === 'no' ? over(st) : to('room');
    case 'room': {
      if (answer === 'next') return;
      const got = answer === 'yes' ? r.take() : null;
      if (!got) return to('wait');
      t.gun = got.gun;
      t.yes = 0;
      return to('light');
    }
    case 'wait':
      return over(st);
    case 'light':
      return t.gun ? to('cannon') : (r.give(), to('new'));
    case 'cannon':
      return to('haul');
    case 'haul':
      return;
    case 'new':
      if (t.t >= NEW.least) over(st);
  }
};

function over(st: State): void {
  const g = st.going;
  if (!g || g.home) return;
  g.home = true;
  g.free();
}

/** Her hands during the talk: a click, a tap or E for the next, her two answers, and nothing of it reaches the game under it. */
function hands(st: State, r: () => Rescue | null): () => void {
  const frame = frameOf(), was = frame ? { esc: frame.escapeFirst, key: frame.keyFirst } : null;
  const act = (a: 'yes' | 'no' | 'next'): void => {
    const now = r();
    if (now) nextOf(st, now, a);
  };
  const mine = (e: Event): boolean => e.target instanceof Element && !!e.target.closest('.lc-ask button');
  const swallow = (e: Event): void => {
    if (mine(e)) return;
    e.stopImmediatePropagation();
    if (e.cancelable && e.type !== 'pointerdown') e.preventDefault();
    if (e.type === 'pointerdown') act('next');
  };
  const KINDS = ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart'] as const;
  for (const k of KINDS) window.addEventListener(k, swallow, { capture: true, passive: false });
  const key = (e: KeyboardEvent): boolean => {
    if (e.metaKey || e.ctrlKey) return false;
    if (!e.repeat && (e.code === 'KeyE' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      act(talkOf(st.stage).beat === 'room' ? 'yes' : 'next');
      return true;
    }
    // (The sailing keys are noted by the helm: held as the view lands, she sails.)
    return !/^(Key[WASD]|Arrow)/.test(e.code);
  };
  const esc = (): boolean => {
    const b = talkOf(st.stage).beat;
    act(b === 'room' ? 'no' : 'next');
    return true;
  };
  st.going!.answer = act;
  frame?.hand('talk', true);
  if (frame) [frame.escapeFirst, frame.keyFirst] = [esc, key];
  let done = false;
  return () => {
    if (done) return;
    done = true;
    unask('talk');
    // (The click that ended it is its own to the end.)
    setTimeout(() => {
      for (const k of KINDS) window.removeEventListener(k, swallow, true);
    }, 60);
    if (frame && was) {
      if (frame.escapeFirst === esc) frame.escapeFirst = was.esc;
      if (frame.keyFirst === key) frame.keyFirst = was.key;
      frame.hand('talk', false);
    }
  };
}

function begin(st: State, show: SeaShow): void {
  const rocks = show.rocks!, lay = layRescue(rocks.find), v = show.voyage, b = v.boat, t = talkOf(st.stage);
  const el = document.createElement('div');
  el.className = 'lc-talk';
  el.dataset.ui = 'talk';
  el.style.fontFamily = getComputedStyle(document.querySelector('.lc-ui') ?? document.body).fontFamily;
  el.innerHTML = '<div class="lc-talk-foot"><p class="lc-talk-line" role="status"></p></div>';
  document.body.appendChild(el);
  const to = alongside(lay, v.solid, b), at = to ?? b;
  // The eye on the side with no land in it, and the open sea behind them rather than the town if both are clear.
  const eyeAt = (side: number): number => {
    const dx = lay.high.x - at.x, dz = lay.high.z - at.z, l = Math.hypot(dx, dz) || 1;
    let bad = 0;
    for (let r = 2; r <= 7; r++) if (v.solid((lay.high.x + at.x) / 2 + (dz / l) * side * r, (lay.high.z + at.z) / 2 - (dx / l) * side * r)) bad++;
    return bad;
  };
  Object.assign(t, { beat: 'ahoy', t: 0, yes: null, gun: true });
  st.going = {
    lay, k: 0, secs: 1.5, home: false, from: { ...b } as Mut, to, glide: 0, side: eyeAt(1) <= eyeAt(-1) ? 1 : -1, look: 0,
    el, line: el.querySelector('.lc-talk-line')!, answer: () => {}, free: () => {}, said: '',
  };
  st.going.free = hands(st, () => contentOf(empireOf(st.stage)!, rescue));
  document.documentElement.classList.add('lc-filming');
}

/** The line of a beat, and what is under it. */
function words(g: Going, t: Talk): void {
  const up = g.k > 0.75 && !g.home && t.beat !== 'haul';
  const o = Number(g.el.style.opacity || 0), want = up ? 1 : 0;
  g.el.style.opacity = String(Math.abs(want - o) < 0.06 ? want : o + Math.sign(want - o) * 0.06);
  if (!t.beat || t.beat === 'haul' || g.said === t.beat) return;
  g.said = t.beat;
  g.line.textContent = t.beat === 'new' && !t.gun ? '' : lines.line(`rescue.${t.beat}`);
  if (t.beat === 'new') g.line.insertAdjacentHTML('beforeend', `${COIN}+${RESCUE.gold}`);
  if (t.beat === 'room') ask('talk', { words: lines.line('rescue.yes'), act: () => g.answer('yes') }, { key: 'X', words: lines.line('rescue.no'), act: () => g.answer('no') });
  else ask('talk', { words: askLines.line('ask.continue'), act: () => g.answer('next') });
}

const pose = (eye: readonly [number, number, number], at: readonly [number, number, number], fov: number): EyePose => {
  const dx = at[0] - eye[0], dy = at[1] - eye[1], dz = at[2] - eye[2];
  return { eye: [...eye], yaw: headingOf(dx, dz), pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI, fov };
};

/** The talk's eye: on her boat and their rock together, or past them toward the Great Lighthouse, `look` of the way between. */
function eyeOf(g: Going, show: SeaShow, wide: number): EyePose {
  const her = g.to ?? show.voyage.boat, { high, d } = g.lay, way = show.rocks?.way;
  const fov = wide < 1 ? 58 : 40;
  // (Told from where she will lie, so the eye does not swim as she glides in.)
  const dx = high.x - her.x, dz = high.z - her.z, l = Math.hypot(dx, dz) || 1, nx = (dz / l) * g.side, nz = (-dx / l) * g.side;
  const mx = high.x - (dx / l) * Math.min(1.1, l / 2), mz = high.z - (dz / l) * Math.min(1.1, l / 2);
  // (From off her quarter, over her to the three of them: their faces, for they look at her.)
  const near = pose([mx + nx * 4.6 - (dx / l) * 4.2, SEA_Y + 2.7, mz + nz * 4.6 - (dz / l) * 4.2], [mx - d.x * 0.5, SEA_Y + 1.05, mz - d.z * 0.5], fov);
  if (g.look <= 0 || !way) return near;
  // Behind the one who points (the third, on the low rock), on the side she does not lie on.
  const low = g.lay.low[1], { x: ux, z: uz } = way, off = (her.x - low.x) * uz - (her.z - low.z) * ux > 0 ? -1 : 1;
  const far = pose([low.x - ux * 2.9 + uz * 1.05 * off, SEA_Y + 2.15, low.z - uz * 2.9 - ux * 1.05 * off], [low.x + ux * 30, SEA_Y + 3.4, low.z + uz * 30], fov + 6);
  return flight(near, far, smooth(g.look), high);
}

export default defineSystem<State>({
  id: 'lights.sea.rescue-talk',
  order: -49,
  create: (ctx) => ({ stage: ctx.stage, going: null, slowed: false }),
  update(st, raw) {
    const show = seaOf(st.stage), empire = empireOf(st.stage), r = empire ? contentOf(empire, rescue) : null;
    if (!show?.rocks || !r || typeof document === 'undefined') return;
    const dt = Math.min(0.05, raw), v = show.voyage, b = v.boat as Mut, t = talkOf(st.stage), g = st.going;
    if (!g) {
      const asked = r.takeAsked();
      if (r.state !== 'waiting' || !v.helm) return;
      const far = Math.hypot(show.rocks.find.x + 0.5 - b.x, show.rocks.find.z + 0.5 - b.z);
      if (asked) return begin(st, show);
      // She slows as she comes up to them, the first time.
      if (far > RESCUE.slow) return;
      if (!st.slowed && b.speed > 1.7) b.speed = Math.max(1.7, b.speed - dt * 2.2);
      if (far < RESCUE.talk - 2.5) st.slowed = true;
      return;
    }
    if (!v.helm || frameOf()?.active !== 'helm') return stop(st);
    t.t += dt;
    if (t.yes !== null) t.yes += dt;
    if (t.beat === 'haul' && t.t >= HAUL) {
      r.give();
      t.beat = 'new';
      t.t = 0;
    }
    if (t.beat === 'new' && t.t >= NEW.most) over(st);
    barrels(st, false);
    // She comes alongside, her way off her.
    g.glide += dt;
    b.speed = 0;
    if (g.to && !(g.home && g.glide > GLIDE)) {
      const s = smooth(g.glide / GLIDE), turn = g.to.heading - g.from.heading;
      [b.x, b.z, b.heading] = [g.from.x + (g.to.x - g.from.x) * s, g.from.z + (g.to.z - g.from.z) * s, g.from.heading + turn * s];
    }
    const view = appView() as EyeView | undefined, play = view?.getEyeCamera?.() ?? null;
    const wide = view?.canvas ? view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight) : 1.6;
    g.look = Math.max(0, Math.min(1, g.look + (t.beat === 'light' && t.t > 0.9 ? dt : -dt) / TURN));
    const film = eyeOf(g, show, wide);
    if (play && g.k === 0 && !g.home) g.secs = flightSeconds(play, film);
    g.k = Math.max(0, Math.min(1, g.k + ((g.home ? -1 : 1) * dt) / g.secs));
    words(g, t);
    if (g.home && g.k < 0.35) document.documentElement.classList.remove('lc-filming');
    if (g.home && g.k <= 0) return stop(st);
    if (play) view!.setEyeCamera!(flight(play, film, smooth(g.k), g.lay.high));
  },
  dispose: (st) => stop(st, true),
});

/** (Sea 52) The barrels float by from the first moment of the talk its view does not show them; at the latest as it ends. */
function barrels(st: State, now: boolean): void {
  const g = st.going, t = talkOf(st.stage), show = seaOf(st.stage), empire = empireOf(st.stage), r = empire ? contentOf(empire, rescue) : null;
  if (!g || !show || !r || !empire || t.yes === null || !t.gun || r.barrels.length) return;
  const at = barrelsBy(show.voyage.solid, g.to ?? show.voyage.boat, g.lay.high, RESCUE.barrels), eyes = contentOf(empire, births);
  if (now || !at.some((p) => eyes?.inSight(p.x, p.z, 1))) r.layBarrels(at);
}

/** It is over: the helm is hers, and with a new cannon the barrels to try it on (how to fire it: ./call.show.ts). */
function stop(st: State, gone = false): void {
  const g = st.going, t = talkOf(st.stage);
  if (!g) return;
  if (!gone) barrels(st, true);
  st.going = null;
  g.free();
  g.el.remove();
  document.documentElement.classList.remove('lc-filming');
  const show = seaOf(st.stage), empire = empireOf(st.stage), r = empire ? contentOf(empire, rescue) : null;
  // (She left the helm in the middle of it: what they give is hers all the same.)
  if (t.yes !== null) r?.give();
  Object.assign(t, { beat: null, t: 0, yes: t.yes === null ? null : Math.max(t.yes, 99) });
}
