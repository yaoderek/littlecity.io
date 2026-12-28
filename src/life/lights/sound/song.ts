// A song sung out at sea (Sea 55: the Sirens'; tools/music/sirens.py): the music itself, but it has a place, and each voice a mouth.
// Asked for by `songAt` (./hooks.ts); played here, into the music's own way.
//
// Its parts are loops of one length begun on the same sample, so a voice that falls out is truly gone from the song and comes back in its
// place. Each voice comes from where its singer sits; far off the whole is faint and dull, and the harp under it is not heard yet.
// The last one left sings another loop, by herself. Nothing is fetched before one is near, and all of it is let go after.

import { fetchSound, type Desk } from './desk';
import type { Song } from './hooks';
import { LEAD } from './pieces';

const PARTS = ['low', 'mid', 'high'] as const;
type Part = 'bed' | (typeof PARTS)[number] | 'last-bed' | `last-${(typeof PARTS)[number]}` | 'won';
/** The loops' lengths (seconds): tools/music/sirens.py LONG and LAST. */
const LONG = (48 * 60) / 68, LAST = (48 * 60) / 112;
/** Decoded at (samples a second): voices, held in memory whole. */
const RATE = 24000;
const SOON = 0.08, LET_GO = 30, EVERY = 0.1;

interface Line {
  src: AudioBufferSourceNode;
  out: GainNode;
  top: BiquadFilterNode;
  side: StereoPannerNode | null;
}
interface Playing {
  last: number | null;
  /** The bed, then the voices (one, when it is the last's). */
  bed: Line;
  voices: (Line | null)[];
}

export interface SongPlayer {
  frame(song: Song | null): void;
  /** (Tests, the console) What plays, and how loud each voice is asked to be. */
  readonly now: { last: number | null; voices: number[]; loaded: string[] } | null;
  dispose(): void;
}

export function createSong(desk: Desk): SongPlayer {
  const { ac } = desk, held = new Map<Part, AudioBuffer | null>();
  let playing: Playing | null = null, used = -1e9, next = 0, wonFor: object | null = null, asked: number[] = [0, 0, 0];
  const load = (part: Part): AudioBuffer | null => {
    const was = held.get(part);
    if (was !== undefined) return was;
    held.set(part, null);
    void fetchSound(`music/empire/sirens-${part}.mp3`, RATE).then((b) => {
      if (!held.has(part)) return;
      if (b) held.set(part, b);
      // (It would not come: asked for again after a while.)
      else setTimeout(() => held.delete(part), 8000);
    });
    return null;
  };
  const line = (b: AudioBuffer, at: number, long: number | null): Line => {
    const src = ac.createBufferSource(), out = ac.createGain(), top = ac.createBiquadFilter(), side = typeof ac.createStereoPanner === 'function' && b.numberOfChannels === 1 ? ac.createStereoPanner() : null;
    src.buffer = b;
    if (long !== null) [src.loop, src.loopStart, src.loopEnd] = [true, LEAD, LEAD + long];
    out.gain.value = 0;
    top.type = 'lowpass';
    top.frequency.value = 900;
    top.Q.value = 0.4;
    const n = src.connect(top).connect(out);
    (side ? n.connect(side) : n).connect(desk.music);
    src.start(at, LEAD);
    return { src, out, top, side };
  };
  const stop = (p: Playing, ease: number): void => {
    const t = ac.currentTime;
    for (const l of [p.bed, ...p.voices]) {
      if (!l) continue;
      l.out.gain.cancelScheduledValues(t);
      l.out.gain.setTargetAtTime(0, t, ease);
      l.src.stop(t + ease * 7);
    }
    if (playing === p) playing = null;
  };
  const begin = (last: number | null): void => {
    const parts: Part[] = last === null ? ['bed', ...PARTS] : ['last-bed', `last-${PARTS[last]!}`], bs = parts.map(load);
    if (bs.some((b) => !b)) return;
    const at = ac.currentTime + SOON, [bed, ...v] = bs.map((b) => line(b!, at, last === null ? LONG : LAST));
    playing = { last, bed: bed!, voices: last === null ? v : PARTS.map((_, i) => (i === last ? v[0]! : null)) };
    next = 0;
  };
  return {
    frame(song) {
      const t = ac.currentTime;
      if (!song || !desk.musicOn) {
        if (playing) stop(playing, 0.7);
        if (held.size && t - used > LET_GO) held.clear();
        asked = [0, 0, 0];
        return;
      }
      used = t;
      if (song.won) {
        if (playing) stop(playing, 0.25);
        const b = load('won');
        if (b && wonFor !== song.key) {
          wonFor = song.key;
          const l = line(b, t + 0.5, null);
          l.top.frequency.value = 16000;
          l.out.gain.setValueAtTime(1, t + 0.4);
        }
        return;
      }
      // (One gone, or one left: what is coming is brought near.)
      const left = song.voices.flatMap((v, i) => (v.on ? [i] : []));
      if (song.few) {
        load('last-bed');
        for (const i of left) load(`last-${PARTS[i]!}`);
        load('won');
      }
      if (playing && playing.last !== song.last) {
        stop(playing, song.last === null ? 0.5 : 0.15);
        if (song.last !== null) for (const p of ['bed', ...PARTS] as const) held.delete(p);
      }
      if (!playing) begin(song.last);
      if (!playing || t < next) return;
      next = t + EVERY;
      const { ear } = desk, near = song.near, set = (l: Line, gain: number, top: number, side: number, ease: number): void => {
        l.out.gain.setTargetAtTime(gain, t, ease);
        l.top.frequency.setTargetAtTime(top, t, 0.4);
        l.side?.pan.setTargetAtTime(side, t, 0.2);
      };
      set(playing.bed, song.hush ? 0 : near ** 2, 1200 + 14800 * near ** 2, 0, song.hush ? 0.12 : 0.4);
      playing.voices.forEach((l, i) => {
        const v = song.voices[i]!, dx = v.x - ear.x, dz = v.z - ear.z, side = Math.max(-1, Math.min(1, (dx * ear.rx + dz * ear.rz) / (Math.hypot(dx, dz) + 6))) * 0.75;
        // (Far off one is heard before the others: the high one.)
        const gain = v.on && !song.hush ? Math.min(1, near ** 1.3 * (i === 2 ? 1.5 : 1)) * (v.loud ?? 1) : 0;
        asked[i] = l ? gain : 0;
        if (l) set(l, gain, 900 + 15100 * near ** 1.6, side, gain > 0 ? 0.25 : 0.04);
      });
    },
    get now() {
      return playing ? { last: playing.last, voices: [...asked], loaded: [...held].filter(([, b]) => b).map(([k]) => k) } : null;
    },
    dispose() {
      if (playing) for (const l of [playing.bed, ...playing.voices]) l?.src.stop();
      playing = null;
      held.clear();
    },
  };
}
