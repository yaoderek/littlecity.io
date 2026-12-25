// A film's sound (Slice 07; any drawn film may use it): what is heard is written down against the film's own clock, and this plays it on
// a mixing desk of its own (../sound/desk.ts: the Empire's sounds and its piano, under the player's own volumes). Owner: Slice.
//
//   hits     one sound of the bank each, once, as the clock passes it
//   notes    of the game's piano, the same
//   beds     how loud each loop is, as points the level is drawn between
//   tone     one low note that is made here, not recorded (a great lamp turning, something breathing): how loud, how high
//   still    moments when everything stops dead
//
// It never keeps a film waiting: what has not come when its moment does is not heard, and where there is no sound it does nothing.

import { soundOn } from '@/life/sound/volume';
import { BANK, type LoopId, type SoundId } from '../sound/bank';
import { createDesk, type Desk } from '../sound/desk';

/** When (seconds of the film), what, how loud (1), how high (1: as recorded). */
export type Hit = readonly [t: number, id: SoundId, gain?: number, rate?: number];
/** When, which note (MIDI), how hard (0 to 1), how long it is held (seconds). */
export type Key = readonly [t: number, midi: number, hard: number, held?: number];
type Point = readonly [t: number, level: number];
export interface FilmScore {
  hits: readonly Hit[];
  notes: readonly Key[];
  beds: Partial<Record<LoopId, readonly Point[]>>;
  still: readonly number[];
  /** At a moment: how loud (0 to 1) and how high (Hz). */
  tone?(t: number): { level: number; hz: number };
}

/** A line of points read at `t` (flat before its first and after its last). */
export function levelAt(line: readonly Point[], t: number): number {
  if (!line.length || t <= line[0]![0]) return line[0]?.[1] ?? 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!;
    if (t < b[0]) return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0] || 1);
  }
  return line.at(-1)![1];
}
/** What the clock passed on its way from `was` to `t`: nothing if it leapt (a tap, a page left and come back to). */
export const passed = <T extends readonly [number, ...unknown[]]>(list: readonly T[], was: number, t: number): T[] => (t <= was || t - was > 0.4 ? [] : list.filter(([at]) => at > was && at <= t));

/** Too soft to hear: it only has a loop's file fetched before it is wanted. */
const COMING = 0.0015;

export class FilmSound {
  private desk: Desk | null = null;
  private hum: { a: OscillatorNode; b: OscillatorNode; out: GainNode } | null = null;
  private was = -1;
  private readonly hidden = (): void => {
    const ac = this.desk?.ac;
    if (ac) void (document.hidden ? ac.suspend() : ac.resume()).catch(() => undefined);
  };

  constructor(private readonly score: FilmScore) {
    if (typeof AudioContext === 'undefined' || !soundOn()) return;
    try {
      this.desk = createDesk();
    } catch {
      return;
    }
    for (const g of new Set(score.hits.map(([, id]) => BANK[id].group))) this.desk.want(g);
    if (score.notes.length) this.desk.want('piano');
    document.addEventListener('visibilitychange', this.hidden);
  }

  /** The film stands at `t`; `level`: all of its beds and its tone brought down together (a tap: 0 as the paper comes); `music` false: none of its notes. */
  at(t: number, level = 1, music = true): void {
    const d = this.desk, s = this.score;
    if (!d) return;
    for (const id of Object.keys(s.beds) as LoopId[]) d.loop(id, Math.max(t < s.beds[id]!.at(-1)![0] ? COMING : 0, levelAt(s.beds[id]!, t) * level), 0.12);
    this.toneAt(t, level);
    if (passed(s.still.map((x) => [x] as const), this.was, t).length) d.still(0.12);
    for (const [, id, gain = 1, rate = 1] of passed(s.hits, this.was, t)) if (level > 0.5) d.play(id, null, { gain, rate });
    const notes = passed(s.notes, this.was, t);
    if (music && notes.length) d.notes(notes.map(([, midi, hard, held = 2.6]) => ({ midi, hard, held, at: 0 })));
    this.was = t;
    d.frame();
  }
  /** Everything sounding dies away: the film was cut short here. */
  still(seconds = 0.3): void {
    this.desk?.still(seconds);
  }
  /** The film is over: what still sounds dies away, and then the desk is let go. */
  release(): void {
    const d = this.desk;
    if (!d) return;
    this.desk = null;
    document.removeEventListener('visibilitychange', this.hidden);
    for (const id of Object.keys(this.score.beds) as LoopId[]) d.loop(id, 0, 1.6);
    this.hum?.out.gain.setTargetAtTime(0, d.ac.currentTime, 0.2);
    setTimeout(() => {
      this.hum?.a.stop();
      this.hum?.b.stop();
      d.dispose();
    }, 3200);
  }

  private toneAt(t: number, level: number): void {
    const d = this.desk!, want = this.score.tone?.(t);
    if (!want || d.ac.state !== 'running') return;
    const ac = d.ac, now = ac.currentTime, loud = d.soundsOn ? want.level * level : 0;
    if (!this.hum) {
      if (loud < 0.002) return;
      // Two soft notes a fifth apart, a hair out of tune, so that it turns; what is sharp in them taken off.
      const a = ac.createOscillator(), b = ac.createOscillator(), low = ac.createBiquadFilter(), out = ac.createGain(), under = ac.createGain();
      a.type = 'triangle';
      b.type = 'sine';
      low.type = 'lowpass';
      low.frequency.value = 620;
      under.gain.value = 0.55;
      out.gain.value = 0;
      a.connect(low);
      b.connect(under).connect(low);
      low.connect(out).connect(d.music);
      a.start();
      b.start();
      this.hum = { a, b, out };
    }
    this.hum.a.frequency.setTargetAtTime(want.hz, now, 0.05);
    this.hum.b.frequency.setTargetAtTime(want.hz * 1.503, now, 0.05);
    this.hum.out.gain.setTargetAtTime(loud, now, 0.05);
  }
}
