// What a hand does (Look 06, part 5): every button of the page while the Empire is played, every card that opens or
// shuts, and every act at her helm. Owner: Look.
//
//   a button        a small wooden tap; one that refuses (it shakes, or is dimmed) a dull double knock
//   a card, a list  paper as it opens, however it was opened (a click, a key), a soft shut as it goes
//   what it buys    is the rules' to tell (./sound.show.ts: gold gone, blocks come)
//
// One listener on the window, so a new card has its sounds without asking for them.

import type { LifeStage } from '@/life/api';
import type { SoundId } from './bank';
import { soundAt, type Asked, type At } from './hooks';

/** The cards and lists that open and shut (each is `hidden` when it is not there). */
const SHEETS = ['.lc-lights-card', '.lc-pop', ...['almanac-ground', 'missions', 'guide', 'world-map', 'treasure-map', 'sound-room'].map((u) => `[data-ui="${u}"]`)].map((s) => `${s}:not([hidden])`).join(',');
const PRESSED = 'button, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], summary';
/** A shake begun this lately is this click's (ms). */
const JUST = 120;

/** What a press comes to. `sheets`: how many are open before and after it. */
export function pressSound(o: { button: boolean; refused: boolean; before: number; after: number }): 'tap' | 'page' | 'shut' | 'no' | null {
  if (o.after > o.before) return 'page';
  if (o.after < o.before) return 'shut';
  return !o.button ? null : o.refused ? 'no' : 'tap';
}

const open = (): number => document.querySelectorAll(SHEETS).length;
const shaken = (b: Element): boolean => (b.getAnimations?.({ subtree: true }) ?? []).some((a) => (a as CSSAnimation).animationName === 'lc-shake' && Number(a.currentTime ?? 0) < JUST);

/** Hears the page. `play`: at her own ear. Returns what stops it. */
export function hearHands(play: (id: SoundId, o?: Asked) => void): () => void {
  let before = open(), waiting = false;
  const after = (b: Element | null, dim: boolean): void => {
    waiting = false;
    const n = open(), s = pressSound({ button: !!b, refused: dim || (!!b && shaken(b)), before, after: n });
    before = n;
    if (s) play(s);
  };
  const press = (b: Element | null): void => {
    // (Told once the page has done with it: what opened, what refused. One press, one sound.)
    if (waiting) return;
    waiting = true;
    before = open();
    const dim = !!b && (b.getAttribute('aria-disabled') === 'true' || (b as HTMLButtonElement).disabled === true);
    setTimeout(() => after(b, dim), 0);
  };
  const click = (ev: Event): void => {
    const b = ev.target instanceof Element ? ev.target.closest(PRESSED) : null;
    // (The sound room plays its own.)
    if (!b?.closest('[data-ui="sound-room"]')) press(b);
  };
  const keyed = (ev: KeyboardEvent): void => {
    // (Enter on a button is its click.)
    if (!ev.repeat && ev.key !== 'Enter' && ev.key !== ' ') press(null);
  };
  window.addEventListener('click', click, true);
  window.addEventListener('keydown', keyed, true);
  return () => {
    window.removeEventListener('click', click, true);
    window.removeEventListener('keydown', keyed, true);
  };
}

/** What each act at her helm sounds like as it is done (by its name, ../sea/acts); one not here speaks for itself, or taps. */
const ACTS: Readonly<Record<string, readonly (readonly [SoundId, Asked?])[]>> = {
  salvage: [['rope', { gain: 1.3 }], ['splash', { wait: 0.5 }], ['set', { wait: 1.1, gain: 1.2 }]],
  driftwood: [['splash'], ['set', { wait: 0.45, gain: 1.2 }]],
  raise: [['chain', { gain: 1.2 }], ['creak', { wait: 1.2, gain: 1.4 }]],
  mend: [['hammer'], ['hammer', { wait: 0.4 }], ['hammer', { wait: 0.8 }], ['raise', { wait: 1.2 }]],
  take: [['rope', { gain: 1.3 }], ['cheer', { wait: 0.4, gain: 0.6 }]],
  talk: [['bell', { gain: 0.5, rate: 1.2 }]],
  hail: [['bell', { gain: 0.7 }], ['bell', { gain: 0.5, wait: 0.7 }]],
  sorry: [['page']],
  read: [['page']],
  // (Her last of the sea: tied at the pier, ropes and planks; the anchor's chain is heard as she ties up.)
  moor: [['rope', { gain: 1.2 }]],
  relight: [['set']],
  race: [['page']],
};

/** An act at her helm was tried: what it is called, where, and whether it was done. */
export function actSound(stage: LifeStage, name: string, at: At, done: boolean): void {
  if (!done) return soundAt(stage, 'no');
  for (const [id, o] of ACTS[name] ?? [['tap']] as const) soundAt(stage, id, id === 'page' || id === 'tap' ? null : at, o);
}
