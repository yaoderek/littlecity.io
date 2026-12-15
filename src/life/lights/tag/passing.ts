// The passing line (Platform 13): words that cannot be acted on are said once, at the bottom, and pass. Owner: Platform.
//
// `passLine(stage, { key, text, life? })` says one. The shell gives the sink with `setPassing(stage, sink)`
// (../sea/start.ts: at a job a line just above the keys line, in the town view the toast). `mountPassing` is that
// line at a job: one line a key (the same key again while it shows replaces its words and starts its time again),
// at most two at once, the older above. Nothing here remembers what was said once: that is each owner's.

import type { LifeStage } from '@/life/api';

export interface PassLine {
  /** One line a key: the same key again while it shows replaces it. */
  key: string;
  text: string;
  /** Seconds it shows (left out: PASS_LIFE). */
  life?: number;
}

/** Seconds a passing line shows when it does not say. */
export const PASS_LIFE = 3.2;
/** Lines shown at once, at most. */
export const PASS_MOST = 2;
/** Seconds a line takes to fade in and out. */
const FADE = 0.3;

/** Where the shell puts a line; returned (where it can be): takes it back at once. */
export type PassSink = (l: PassLine) => (() => void) | void;

const sinks = new WeakMap<LifeStage, PassSink>();

/** The shell's: where this stage's passing lines go (null: none, nothing is said). */
export function setPassing(stage: LifeStage, sink: PassSink | null): void {
  if (sink) sinks.set(stage, sink);
  else sinks.delete(stage);
}

/** Says a passing line. Returned: takes it back at once (if it still shows, and its sink can). No sink: nothing. */
export function passLine(stage: LifeStage, l: PassLine): () => void {
  return sinks.get(stage)?.(l) ?? (() => {});
}

/** The lines at a job, made in `parent`: `make` makes one line's element (its class and place are the caller's). */
export interface Passing {
  say(l: PassLine): () => void;
  /** Each frame: their time, and where each stands (`bottom`: the lowest line's bottom, CSS pixels). */
  step(dt: number, bottom: number): void;
  /** The lines showing now, the older first. */
  shown(): readonly { key: string; text: string }[];
  clear(): void;
}

export function mountPassing(parent: HTMLElement, make: () => HTMLElement, gap = 6): Passing {
  type Line = { key: string; text: string; el: HTMLElement; age: number; life: number };
  const lines: Line[] = [];
  const drop = (q: Line): void => {
    q.el.remove();
    const i = lines.indexOf(q);
    if (i >= 0) lines.splice(i, 1);
  };
  return {
    say(l) {
      let q = lines.find((x) => x.key === l.key);
      if (q) {
        // (Its words replaced, its time from the start; it stays where it stands.)
        q.text = l.text;
        q.el.textContent = l.text;
        q.age = Math.min(q.age, FADE);
        q.life = l.life ?? PASS_LIFE;
      } else {
        const el = make();
        el.textContent = l.text;
        el.style.opacity = '0';
        parent.appendChild(el);
        q = { key: l.key, text: l.text, el, age: 0, life: l.life ?? PASS_LIFE };
        lines.push(q);
        // (At most two: the oldest goes.)
        while (lines.length > PASS_MOST) drop(lines[0]!);
      }
      const mine = q;
      return () => {
        if (lines.includes(mine) && mine.text === l.text) drop(mine);
      };
    },
    step(dt, bottom) {
      let at = bottom;
      for (let i = lines.length - 1; i >= 0; i--) {
        const q = lines[i]!;
        q.age += dt;
        if (q.age >= q.life) {
          drop(q);
          continue;
        }
        const k = Math.min(1, q.age / FADE, (q.life - q.age) / FADE);
        q.el.style.opacity = (k * 0.88).toFixed(2);
        q.el.style.bottom = `${Math.round(at)}px`;
        at += (q.el.offsetHeight || 26) + gap;
      }
    },
    shown: () => lines.map((q) => ({ key: q.key, text: q.text })),
    clear() {
      for (const q of lines.splice(0)) q.el.remove();
    },
  };
}
