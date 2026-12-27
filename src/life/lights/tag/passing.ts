// The passing line (Platform 13): words that cannot be acted on are said once, at the bottom, and pass. Owner: Platform.
//
// `passLine(stage, { key, text, life? })` says one. The shell gives the sink with `setPassing(stage, sink)`
// (../sea/start.ts: at a job a line just above the keys line, in the town view the toast). `mountPassing` is that
// line at a job: one line a key (the same key again while it shows replaces its words and starts its time again),
// one at a time (Fighting 15: at the helm the keys line, the fleet's tip and a tower's hint were three stacked): a
// line that comes while another has shown under PASS_SEEN seconds waits its turn (PASS_WAITING at most, the oldest
// waiting dropped), else takes its place. Nothing here remembers what was said once: that is each owner's.

import type { LifeStage } from '@/life/api';
import { sizeOf } from '../boxes';

export interface PassLine {
  /** One line a key: the same key again while it shows replaces it. */
  key: string;
  text: string;
  /** Seconds it shows (left out: PASS_LIFE). */
  life?: number;
}

/** Seconds a passing line shows when it does not say. */
export const PASS_LIFE = 3.2;
/** Lines shown at once, at most; seconds a line shows before a new one may take its place; lines waiting, at most. */
export const PASS_MOST = 1;
export const PASS_SEEN = 2.5;
export const PASS_WAITING = 2;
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

const hushes = new WeakMap<LifeStage, Map<string, (key: string) => boolean>>();

/**
 * (Fighting 26b) While `on()` nothing passes on this stage: a line then is not said, nor kept for later (a raid at home:
 * ../raid/raid.system.ts; a great fight: ../fighting/wonder-fights/quiet.show.ts, which asks by the line's key and lets
 * the fight's own through). `who`: whose hush it is, one each. Null: no hush of theirs.
 */
export function hushPassing(stage: LifeStage, on: ((key: string) => boolean) | null, who = 'raid'): void {
  let m = hushes.get(stage);
  if (!m) hushes.set(stage, (m = new Map()));
  if (on) m.set(who, on);
  else m.delete(who);
}
/** Whether a line of this key would pass unsaid now. */
export function hushed(stage: LifeStage, key: string): boolean {
  for (const on of hushes.get(stage)?.values() ?? []) if (on(key)) return true;
  return false;
}

/** Says a passing line. Returned: takes it back at once (if it still shows, and its sink can). No sink: nothing. */
export function passLine(stage: LifeStage, l: PassLine): () => void {
  if (hushed(stage, l.key)) return () => {};
  return sinks.get(stage)?.(l) ?? (() => {});
}

/** The lines at a job, made in `parent`: `make` makes one line's element (its class and place are the caller's). */
export interface Passing {
  say(l: PassLine): () => void;
  /** Each frame: their time, and where each stands (`bottom`: the lowest line's bottom, CSS pixels). */
  step(dt: number, bottom: number): void;
  /** The lines showing now, the older first. */
  shown(): readonly { key: string; text: string }[];
  /** All of them gone, or (`which`) those of some keys. */
  clear(which?: (key: string) => boolean): void;
  /** (Fighting 41) Those of some keys, showing or waiting, taken off to be said later. */
  take(which: (key: string) => boolean): PassLine[];
}

export function mountPassing(parent: HTMLElement, make: () => HTMLElement, gap = 6): Passing {
  type Line = { key: string; text: string; el: HTMLElement; age: number; life: number };
  const lines: Line[] = [];
  const waiting: PassLine[] = [];
  const drop = (q: Line): void => {
    q.el.remove();
    const i = lines.indexOf(q);
    if (i >= 0) lines.splice(i, 1);
  };
  const api: Passing = {
    say(l) {
      let q = lines.find((x) => x.key === l.key);
      if (q) {
        // (Its words replaced, its time from the start; it stays where it stands.)
        q.text = l.text;
        q.el.textContent = l.text;
        q.age = Math.min(q.age, FADE);
        q.life = l.life ?? PASS_LIFE;
      } else if (lines.length >= PASS_MOST && lines[0]!.age < PASS_SEEN) {
        // (Its turn after the one showing: the same key waiting has its words replaced.)
        const w = waiting.find((x) => x.key === l.key);
        if (w) Object.assign(w, l);
        else waiting.push({ ...l });
        while (waiting.length > PASS_WAITING) waiting.shift();
        return () => {
          const i = waiting.findIndex((x) => x.key === l.key && x.text === l.text);
          if (i >= 0) waiting.splice(i, 1);
        };
      } else {
        const el = make();
        el.textContent = l.text;
        el.style.opacity = '0';
        parent.appendChild(el);
        q = { key: l.key, text: l.text, el, age: 0, life: l.life ?? PASS_LIFE };
        lines.push(q);
        // (At most PASS_MOST: the oldest goes.)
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
        at += (sizeOf(q.el).h || 26) + gap;
      }
      // A line waiting takes its turn once the one showing has had its time (stood in place on the next step).
      if (waiting.length && (lines.length < PASS_MOST || lines[0]!.age >= PASS_SEEN)) api.say(waiting.shift()!);
    },
    shown: () => lines.map((q) => ({ key: q.key, text: q.text })),
    take(which) {
      const all = [...lines, ...waiting].filter((l) => which(l.key)).map(({ key, text, life }) => ({ key, text, ...(life === undefined ? {} : { life }) }));
      api.clear(which);
      return all;
    },
    clear(which = () => true) {
      for (let i = waiting.length - 1; i >= 0; i--) if (which(waiting[i]!.key)) waiting.splice(i, 1);
      for (const q of lines.filter((l) => which(l.key))) drop(q);
    },
  };
  return api;
}
