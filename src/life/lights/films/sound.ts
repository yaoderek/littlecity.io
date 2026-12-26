// A film's sound (Look 06): made whole beforehand to the film's own beats (tools/music/opening.py) and played beside its clock, on a
// mixing desk of its own (../sound/desk.ts), under the player's own volumes. Owner: Look.
//
//   tracks   the score, and what is heard of the world: two files, each under its own switch
//   beds     loops of the bank under them, as points the level is drawn between: what may go on while the film's clock waits
//
// The film's clock leads. Where it waits the tracks go quiet and come in again with it; where it leaps (a tap, a page left and come back
// to, a file that came late) they are taken up again at the new place. It never keeps a film waiting, and where there is no sound it does nothing.

import { soundOn } from '@/life/sound/volume';
import type { LoopId } from '../sound/bank';
import { createDesk, fetchSound, type Desk } from '../sound/desk';

export type Point = readonly [t: number, level: number];
export interface Track {
  /** Under public/. */
  file: string;
  under: 'music' | 'sounds';
  /** What it is decoded at (samples a second): a minute of both is under 20 MB held. */
  rate: number;
  gain: number;
}
export interface FilmScore {
  tracks: readonly Track[];
  beds: Partial<Record<LoopId, readonly Point[]>>;
  /** What still rings after the film's end (seconds). */
  ring: number;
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

/** This far from the film's clock a track is taken up again at the right place (seconds); the clock standing still this long, it goes quiet. */
const ADRIFT = 0.09, STILL = 0.12;
interface Playing {
  src: AudioBufferSourceNode;
  out: GainNode;
  /** The context's second at which the film's second 0 was, or would have been. */
  zero: number;
}

export class FilmSound {
  private desk: Desk | null = null;
  private readonly tracks: { of: Track; buffer: AudioBuffer | null; now: Playing | null }[];
  private was = -1;
  private stood = 0;
  private readonly hidden = (): void => {
    const ac = this.desk?.ac;
    if (ac) void (document.hidden ? ac.suspend() : ac.resume()).catch(() => undefined);
  };

  constructor(private readonly score: FilmScore) {
    this.tracks = score.tracks.map((of) => ({ of, buffer: null, now: null }));
    if (typeof AudioContext === 'undefined' || !soundOn()) return;
    try {
      this.desk = createDesk();
    } catch {
      return;
    }
    for (const t of this.tracks) void fetchSound(t.of.file, t.of.rate).then((b) => (t.buffer = this.desk && b));
    document.addEventListener('visibilitychange', this.hidden);
  }

  /** Its files are here (a film does not wait for them; the sound room does). */
  get ready(): boolean {
    return this.tracks.every((k) => k.buffer);
  }
  /** The film stands at `t`; `level`: all of it brought down together (a tap: 0 as the paper comes); `music` false: none of its score. */
  at(t: number, level = 1, music = true): void {
    const d = this.desk;
    if (!d) return;
    for (const id of Object.keys(this.score.beds) as LoopId[]) d.loop(id, levelAt(this.score.beds[id]!, t) * level, 0.12);
    const now = d.ac.currentTime;
    if (t !== this.was) this.stood = now;
    this.was = t;
    if (d.ac.state === 'running')
      for (const k of this.tracks) {
        const quiet = now - this.stood > STILL || level < 0.02 || (k.of.under === 'music' && !music);
        if (quiet) this.stop(k, 0.12);
        else if (k.buffer && t < k.buffer.duration - 0.1) {
          // (What is played now is heard a little later: so much further on it is begun.)
          const zero = now + 0.01 - t - (d.ac.outputLatency || 0);
          if (k.now && Math.abs(k.now.zero - zero) > ADRIFT) this.stop(k, 0.05);
          k.now ??= this.start(d, k.of, k.buffer, zero);
          k.now.out.gain.setTargetAtTime(k.of.gain * level, now, 0.03);
        }
      }
    d.frame();
  }
  /** Everything sounding dies away: the film was cut short here. */
  still(seconds = 0.3): void {
    for (const k of this.tracks) this.stop(k, seconds / 3);
  }
  /** The film is over: what still rings is let ring (`cut`: it is not), and then the desk is let go. */
  release(cut = false): void {
    const d = this.desk;
    if (!d) return;
    this.desk = null;
    document.removeEventListener('visibilitychange', this.hidden);
    for (const id of Object.keys(this.score.beds) as LoopId[]) d.loop(id, 0, 1.6);
    if (cut) this.still(0.6);
    setTimeout(() => {
      this.still(0.02);
      for (const k of this.tracks) k.buffer = null;
      d.dispose();
    }, 1000 * (cut ? 2 : Math.max(2, this.score.ring)));
  }

  private start(d: Desk, of: Track, buffer: AudioBuffer, zero: number): Playing {
    const src = d.ac.createBufferSource(), out = d.ac.createGain(), at = d.ac.currentTime + 0.01;
    src.buffer = buffer;
    out.gain.value = 0;
    src.connect(out).connect(of.under === 'music' ? d.music : d.sounds);
    src.start(at, Math.max(0, at - zero));
    return { src, out, zero };
  }
  private stop(k: { now: Playing | null }, ease: number): void {
    const p = k.now;
    if (!p) return;
    k.now = null;
    const t = p.src.context.currentTime;
    p.out.gain.cancelScheduledValues(t);
    p.out.gain.setTargetAtTime(0, t, ease);
    p.src.stop(t + ease * 6);
  }
}
