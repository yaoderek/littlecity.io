// A light lit by her hand (Lighthouses 10): the five seconds. Owner: Lighthouses.
//
// The town does the lighting itself (./towers.show.ts: the spark, the lamp catching, the sweep, the birds; the mist
// rolls back by src/app/lights.ts RELIT_SPREAD_MS). This is what the player is shown of it: at a helm the view draws
// back once to hold the tower and the sea it clears, then returns to her; a rising chord as the beam goes out; and at
// LIGHTING.card what the light gives, its picture and its few words. A wonder's picture wears the Great Lighthouse's
// rays, those lit burning: how far she is. The one that wakes it sends the view on, once, to the Great Lighthouse
// itself. Any key or click ends all of it. Nothing here is saved.

import { powerOfLight } from '@/empire/lights/lighthouses/powers';
import type { Empire, Lighthouse } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { seaOf } from '@/life/lights/sea/show';
import { holdAudio } from '@/life/sound/context';
import { strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import chainLines from './chain.lines';
import { nameOf } from './chain';
import './lighting.css';
import { powerSvg } from './powers.art';
import powerLines from './powers.lines';
import { LIGHTING } from './towers';
import { lampOf } from './towers.show';

/** The view held: columns across the picture it keeps round a tower, a wonder, the Great one; seconds the picture stays; how long the look at the waking Great one lasts, and its picture into it. */
const FILM = { tower: 30, wonder: 46, great: 84, card: 3.4, wake: 6, wakeCard: 1.4 } as const;
/** The chord as the beam goes out: each note's pitch, `gap` seconds apart. */
const CHORD = { notes: [261.6, 392, 523.3, 659.3, 784], gap: 0.17, gain: 0.07 } as const;

interface Film {
  /** Seconds in. */
  t: number;
  l: Lighthouse;
  /** The look at the Great Lighthouse as it wakes (after the sixth wonder's own). */
  wakes: boolean;
  viewed: boolean;
  carded: boolean;
  rang: boolean;
}

interface State {
  stage: LifeStage;
  empire: Empire | null;
  offs: (() => void)[];
  film: Film | null;
  next: Film | null;
  card: HTMLElement | null;
  fade: ReturnType<typeof setTimeout> | null;
}

const films = new WeakMap<LifeStage, State>();
/** For tests and pictures: the light whose lighting is shown now, and its seconds; null: none. */
export const filmOf = (stage: LifeStage): { id: string; t: number; wakes: boolean; card: boolean } | null => {
  const st = films.get(stage), f = st?.film;
  return f ? { id: f.l.id, t: f.t, wakes: f.wakes, card: !!st!.card } : null;
};

/** The picture's rays, one for each wonder the Great one needs, those lit burning (inline SVG round a 132 px box). */
export function raysSvg(lit: number, need: number): string {
  let out = '';
  for (let i = 0; i < need; i++) {
    const on = i < lit;
    out += `<path class="${on ? 'lc-ray-on' : 'lc-ray-off'}${i === lit - 1 ? ' lc-ray-new' : ''}" transform="rotate(${(i * 360) / need})" d="M-5 -56 L-11 -84 Q0 -91 11 -84 L5 -56 Z"/>`;
  }
  return `<svg class="lc-light-rays" viewBox="-92 -92 184 184" width="184" height="184" aria-hidden="true">${out}</svg>`;
}

/** The rest of the interface steps back while the view is drawn out (./lighting.css). */
const clear = (on: boolean): void => {
  if (typeof document !== 'undefined') document.body.classList.toggle('lc-lighting', on);
};

function dropCard(st: State, now = false): void {
  const el = st.card;
  if (!el) return;
  st.card = null;
  if (st.fade) clearTimeout(st.fade);
  st.fade = null;
  if (now) return el.remove();
  el.classList.add('lc-light-won-out');
  setTimeout(() => el.remove(), 420);
}

function showCard(st: State, f: Film): void {
  const at = typeof document === 'undefined' ? null : (document.querySelector('.lc-sea') ?? document.body);
  const power = powerOfLight(f.l.id);
  if (!at || !power) return;
  dropCard(st, true);
  const { lit, need } = st.empire!.lightsLit();
  const el = document.createElement('div');
  el.className = `lc-light-won${f.l.step === 'near' ? '' : ' lc-light-won-rays'}`;
  el.dataset.ui = 'light-won';
  el.dataset.power = power.power;
  el.dataset.uiKeep = '';
  el.setAttribute('role', 'status');
  const rays = f.l.step === 'near' ? '' : raysSvg(Math.min(lit, need), need);
  el.innerHTML = `<div class="lc-light-won-art">${rays}${powerSvg(f.wakes ? 'dawn' : power.power, 112)}</div><div class="lc-light-won-name"></div><div class="lc-light-won-words"></div>`;
  el.querySelector('.lc-light-won-name')!.textContent = f.wakes ? chainLines.line('chain.count', { lit: Math.min(lit, need), need }) : nameOf(f.l.n);
  el.querySelector('.lc-light-won-words')!.textContent = f.wakes ? chainLines.line('chain.wakes') : powerLines.line(`power.${power.power}`);
  at.appendChild(el);
  st.card = el;
  st.fade = setTimeout(() => dropCard(st), FILM.card * 1000);
}

function chord(): void {
  if (!soundOn() || typeof AudioContext === 'undefined') return;
  const ac = holdAudio();
  const out = ac.createGain();
  out.gain.value = 0.7 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  out.connect(ac.destination);
  if (ac.state === 'suspended') void ac.resume();
  CHORD.notes.forEach((n, i) => strike(ac, out, n, 'soft', CHORD.gain, ac.currentTime + i * CHORD.gap));
}

/** The view and the picture ended by the player: back to her at once (eased by the helm itself). */
function end(st: State): void {
  if (!st.film) return;
  st.film = null;
  st.next = null;
  clear(false);
  dropCard(st);
  seaOf(st.stage)?.showLight?.(null);
}

function step(st: State, dt: number): void {
  const f = st.film!;
  f.t += dt;
  const seconds = f.wakes ? FILM.wake : LIGHTING.over;
  if (!f.viewed) {
    const lamp = lampOf(st.stage, f.l.id);
    // (The town stands the tower up, or finds its lantern, at its next look: a moment later.)
    if (!lamp && f.t < 1) return;
    f.viewed = true;
    const across = f.l.step === 'great' ? FILM.great : f.l.step === 'wonder' ? FILM.wonder : FILM.tower;
    if (lamp && seaOf(st.stage)?.showLight?.({ x: lamp.x, z: lamp.z, top: lamp.y + 1, across, seconds })) clear(true);
  }
  if (!f.rang && f.t >= (f.wakes ? FILM.wakeCard : LIGHTING.beam)) {
    f.rang = true;
    chord();
  }
  if (!f.carded && f.t >= (f.wakes ? FILM.wakeCard : LIGHTING.card)) {
    f.carded = true;
    showCard(st, f);
  }
  if (f.t < seconds) return;
  st.film = st.next;
  st.next = null;
  if (st.film) dropCard(st);
  else clear(false);
}

function listen(st: State, e: Empire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  end(st);
  dropCard(st, true);
  st.empire = e;
  if (!e) return;
  let awake = e.lightsLit().awake;
  st.offs.push(
    e.on('relit', ({ id }) => {
      const all = e.lighthouses();
      const l = all.find((q) => q.id === id);
      const now = e.lightsLit().awake;
      const woke = now && !awake;
      awake = now;
      if (!l || !powerOfLight(id)) return;
      const great = woke ? all.find((q) => q.step === 'great') : undefined;
      const film = (q: Lighthouse, wakes: boolean): Film => ({ t: 0, l: q, wakes, viewed: false, carded: false, rang: false });
      st.film = film(l, false);
      st.next = great ? film(great, true) : null;
    }),
  );
  if (typeof window === 'undefined') return;
  // (Not the key that lit it, still held.)
  const skip = (ev: Event): void => {
    if (st.film && st.film.t > 0.4 && !(ev as KeyboardEvent).repeat) end(st);
  };
  window.addEventListener('keydown', skip, true);
  window.addEventListener('pointerdown', skip, true);
  st.offs.push(() => {
    window.removeEventListener('keydown', skip, true);
    window.removeEventListener('pointerdown', skip, true);
  });
}

export default defineSystem<State>({
  id: 'lights.lighthouses.lighting',
  // After the towers (44): their lamps are where they are drawn.
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, offs: [], film: null, next: null, card: null, fade: null };
    films.set(ctx.stage, st);
    return st;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) listen(st, e);
    if (st.film) step(st, dt);
  },
  dispose(st) {
    listen(st, null);
    films.delete(st.stage);
  },
});
