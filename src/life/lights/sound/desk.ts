// The Empire's mixing desk (Look 05): the music's way and the sounds' way to the speaker, over the page's one shared
// audio context. Owner: Look.
//
//   music ─ dip ─┐
//                ├─ guard ─ out ─ speaker
//   sounds ──────┘
//
//   dip      the music steps back under a big sound and comes up again
//   guard    catches what is over full, so nothing clips
//   voices   at most VOICES at once: a new one louder than the quietest takes its place, a quieter one is not heard
//
// The sounds' files (./bank.ts, public/sound/empire) are fetched when first asked for and let go when long unused; they
// are decoded at RATE, to be small in memory. What is asked for while its file is still coming is dropped, not late.

import { holdAudio, releaseAudio } from '@/life/sound/context';
import { phoneSized } from '@/life/quality';
import { detail } from '@/render/levels';
import { MUSIC_VOLUME_DEFAULT, MUSIC_VOLUME_EVENT, MUSIC_VOLUME_KEY, SOUND_EVENT, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_EVENT, SOUND_VOLUME_KEY, readVolume, soundOn } from '@/life/sound/volume';
import { BANK, LOOP_LEAD, LOOPS, PIANO, type Group, type LoopId, type SoundId } from './bank';
import type { Asked, At } from './hooks';
import type { Note } from './moments';

/** Voices at once (the loops not counted: they are ./around.ts's and ./sound.show.ts's to choose). */
export const VOICES = 22;
/** The sounds' own level under the player's. */
const SOUNDS = 0.6;
/** What the sounds are decoded at (samples a second); those that are nearly all low, at less. */
const RATE = 32000;
const LOW_RATE = 24000;
const LOW: ReadonlySet<string> = new Set(['missile', 'blast', 'guns', 'hits', 'wreck', 'fall', 'war', 'raiders', 'kraken', 'serpent', 'sirens', 'sky', 'work', 'crew', 'hand', 'farm', ...Object.keys(LOOPS).map((l) => `loop-${l}`)]);
/** A group unused this long is let go (seconds); the seldom heard sooner. */
const KEEP = 180;
const SELDOM: ReadonlySet<string> = new Set(['blast', 'fall', 'missile', 'firework', 'war', 'raiders', 'wreck', 'kraken', 'serpent', 'sirens', 'work', 'farm', 'crew', ...Object.keys(LOOPS).filter((l) => l !== 'sea' && l !== 'wind').map((l) => `loop-${l}`)]);
const KEEP_SELDOM = 45;
/**
 * Look 06's sounds held at once, at most (bytes, decoded): past it, the one longest unused goes, however short a while that is. What was here before
 * them is not counted.
 */
const BUDGET = 19.5e6;
/**
 * (Platform 41) A battle at a wall sounds with some 30 MB of them by turns: each was let go a second after it was heard, fetched and decoded again,
 * and what was asked for meanwhile was not heard. So what was heard within IN_USE seconds stays, up to this much in all.
 */
const BUDGET_MOST = 34e6, BUDGET_MOST_PHONE = 27e6;
const IN_USE = 20;
/** (Platform 41) Smaller than this makes no room worth having (the coins, 70 KB, were fetched anew at every prize). */
const SMALL = 0.6e6;
const BEFORE: ReadonlySet<string> = new Set(['piano', 'town', 'ship', 'sky', 'beasts', 'dread', 'loop-sea', 'loop-rough', 'loop-wind', 'loop-bow', 'loop-rain', 'loop-harbour']);
/** (Platform 35) A phone lets a group go sooner: at the helm the bank came to some 50 MB. */
const KEEP_PHONE = 60;
/** (But for these: a tune or a coin asked for once they are gone is not heard.) */
const HOME: ReadonlySet<string> = new Set(['piano', 'town']);
/** Below this a sound is not heard at all. */
const FAINT = 0.02;

const lin = (db: number): number => 10 ** (db / 20);
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** Where the player listens from: a place, the way to the right of the view, and how far off the view stands (0–1). */
export interface Ear {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
  far: number;
}

/** How far off a sound is half as loud (columns). */
const REACH: Partial<Record<SoundId, number>> = {
  cannon: 16, 'cannon-far': 60, swivel: 13, mortar: 17, 'splash-big': 12, 'hit-wood': 12, 'hit-stone': 14, blast: 26, 'blast-great': 90, crumble: 22, 'ship-break': 20, sinking: 16,
  'iron-gun': 34, 'war-horn': 110, 'war-horn-away': 110, 'war-drum': 45, landing: 24, arms: 14, loot: 14, alarm: 30, 'missile-ignite': 24, 'firework-up': 26, 'firework-burst': 40, 'firework-crackle': 34, 'fall-gives': 45, 'fall-lands': 45, thunder: 70, 'thunder-far': 160, horn: 60, bell: 14, whale: 26,
  'kraken-up': 30, 'kraken-call': 40, 'kraken-warn': 30, 'kraken-blow': 26, 'serpent-up': 30, 'serpent-call': 45, 'serpent-warn': 30, 'serpent-strike': 28, 'serpent-dive': 26,
  'siren-breath': 26, 'siren-ring': 34, 'siren-shriek': 45, 'siren-falls': 40, 'siren-wakes': 16,
  raise: 14, tree: 16, cheer: 22, chain: 12, rooster: 22, dog: 14, owl: 16, horse: 12,
};
const NEAR = 9;
/** The big ones are heard over everything (times as loud as their files; the guard takes what is over full). */
const PUSH: Partial<Record<SoundId, number>> = {
  cannon: 1.6, 'iron-gun': 1.8, mortar: 1.6, swivel: 1.5, blast: 1.7, 'blast-great': 1.6, 'her-hit': 1.3, 'ship-break': 1.4, 'hit-wood': 1.3, 'hit-stone': 1.3, 'missile-ignite': 1.6, 'firework-burst': 1.5, 'firework-crackle': 1.3, 'missile-boom': 1.4,
  'fall-gives': 1.5, 'fall-lands': 1.7, 'kraken-blow': 1.5, 'kraken-up': 1.3, 'kraken-call': 1.4, 'serpent-strike': 1.5, 'serpent-call': 1.3, 'siren-breath': 1.6, 'siren-ring': 1.4, 'siren-shriek': 1.7, 'siren-falls': 1.3, 'war-horn': 2, 'war-horn-away': 1.8, 'war-drum': 2.2, landing: 1.5, arms: 1.4, loot: 1.5,
};

/** How a sound at `at` reaches the ear: its gain, its side (−1 left … 1 right), and the top of what is left of it (Hz). */
export function heardAt(ear: Ear, id: SoundId, at: At): { gain: number; pan: number; top: number } {
  const reach = REACH[id] ?? NEAR;
  const dx = at.x - ear.x, dy = (at.y ?? 0) - ear.y, dz = at.z - ear.z;
  const d = Math.hypot(dx, dy, dz);
  const gain = (1 / (1 + (d / reach) ** 1.6)) * (1 - 0.5 * ear.far);
  // (Beside the ear nothing jumps from side to side; far off it leans at most four fifths over.)
  const pan = clamp((dx * ear.rx + dz * ear.rz) / (d + 3), -1, 1) * 0.8;
  return { gain, pan, top: clamp(16000 / (1 + (d / (reach * 1.6)) ** 1.4), 500, 16000) };
}

interface Voice {
  id: SoundId | 'note';
  src: AudioBufferSourceNode;
  out: GainNode;
  loud: number;
  ends: number;
}
interface Loop {
  src: AudioBufferSourceNode | null;
  out: GainNode;
  /** What is left of its top (Hz), if that was ever asked for. */
  top: BiquadFilterNode | null;
  want: number;
  quietAt: number;
}

export interface Desk {
  readonly ac: AudioContext;
  /** Where the music goes in. */
  readonly music: GainNode;
  /** Where the sounds go in (a film's own; all others by `play`). */
  readonly sounds: GainNode;
  /** The music may sound (its volume over nothing, the sound on). */
  readonly musicOn: boolean;
  readonly soundsOn: boolean;
  ear: Ear;
  /** Fetches a group ahead of its first sound. */
  want(g: Group | 'piano'): void;
  /** Is this group's file here? */
  has(g: Group): boolean;
  /** Plays a sound now; false if it is not heard (too far, too many, its file not here yet). */
  play(id: SoundId, at: At | null, o?: Asked): boolean;
  notes(list: readonly Note[]): boolean;
  /** How loud a loop is (0–1); it glides there over `ease` seconds, as do its pace (`rate`) and its top (`top`, Hz). */
  loop(id: LoopId, level: number, ease?: number, how?: { rate?: number; top?: number }): void;
  /** The music steps back by `db` for `seconds`. */
  dip(db: number, seconds: number): void;
  /** (Slice 07) Every voice now sounding dies away in `seconds` (the loops are the caller's own to bring down). */
  still(seconds: number): void;
  /** Once a frame. */
  frame(): void;
  readonly voices: number;
  /** (The sound room, tests) What is loaded now, in seconds of sound held. */
  readonly held: Record<string, number>;
  dispose(): void;
}

const url = (file: string): string => `${import.meta.env.BASE_URL}${file}`;

/** A file as sound, decoded at `rate` (null: it would not come). */
export async function fetchSound(file: string, rate: number): Promise<AudioBuffer | null> {
  try {
    const r = await fetch(url(file));
    if (!r.ok) return null;
    return await new OfflineAudioContext(1, 1, rate).decodeAudioData(await r.arrayBuffer());
  } catch {
    return null;
  }
}

export function createDesk(): Desk {
  const ac = holdAudio();
  const out = ac.createGain();
  const guard = ac.createDynamicsCompressor();
  guard.threshold.value = -6;
  guard.knee.value = 4;
  guard.ratio.value = 14;
  guard.attack.value = 0.002;
  guard.release.value = 0.22;
  // (A browser's compressor lifts everything by itself, by its own rule: taken off again.)
  const trim = ac.createGain();
  trim.gain.value = lin(-0.6 * (6 - 6 / 14));
  const music = ac.createGain();
  const dipper = ac.createGain();
  const sounds = ac.createGain();
  music.connect(dipper).connect(guard);
  sounds.connect(guard);
  guard.connect(trim).connect(out).connect(ac.destination);

  let on = soundOn();
  let musicLevel = readVolume(MUSIC_VOLUME_KEY, MUSIC_VOLUME_DEFAULT);
  let soundLevel = readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  const levels = (ease = 0.08): void => {
    const t = ac.currentTime;
    music.gain.setTargetAtTime(on ? musicLevel : 0, t, ease);
    sounds.gain.setTargetAtTime(on ? soundLevel * SOUNDS : 0, t, ease);
  };
  music.gain.value = on ? musicLevel : 0;
  sounds.gain.value = on ? soundLevel * SOUNDS : 0;
  const onMusic = (e: Event): void => {
    musicLevel = clamp((e as CustomEvent<number>).detail, 0, 1);
    levels();
  };
  const onSound = (e: Event): void => {
    soundLevel = clamp((e as CustomEvent<number>).detail, 0, 1);
    levels();
  };
  const onSwitch = (e: Event): void => {
    on = (e as CustomEvent<boolean>).detail !== false;
    levels(0.12);
  };
  window.addEventListener(MUSIC_VOLUME_EVENT, onMusic);
  window.addEventListener(SOUND_VOLUME_EVENT, onSound);
  window.addEventListener(SOUND_EVENT, onSwitch);

  const held = new Map<string, { buffer: AudioBuffer | null; used: number; coming: boolean }>();
  const need = (name: string, file: string): AudioBuffer | null => {
    let h = held.get(name);
    if (!h) {
      held.set(name, (h = { buffer: null, used: ac.currentTime, coming: true }));
      const mine = h;
      void fetchSound(file, LOW.has(name) ? LOW_RATE : RATE).then((b) => {
        mine.buffer = b;
        mine.coming = false;
        mine.used = ac.currentTime;
        thrift(name);
        // (It would not come: asked for again after a while.)
        if (!b) setTimeout(() => held.get(name) === mine && held.delete(name), 20000);
      });
    }
    h.used = ac.currentTime;
    return h.buffer;
  };
  /** Room for what has just come: the longest unused makes way. */
  const thrift = (keep: string): void => {
    const mine = [...held].filter(([k, h]) => h.buffer && !BEFORE.has(k)), size = (b: AudioBuffer): number => b.length * b.numberOfChannels * 4;
    const most = (detail()?.spare ?? phoneSized()) ? BUDGET_MOST_PHONE : BUDGET_MOST;
    let all = mine.reduce((n, [, h]) => n + size(h.buffer!), 0);
    for (const [k, h] of mine.sort((a, b) => a[1].used - b[1].used)) {
      if (all <= BUDGET) return;
      // (What is in use this moment stays: let go, it would only be fetched again.)
      if (k === keep || size(h.buffer!) < SMALL || ac.currentTime - h.used < (all <= most ? IN_USE : 0.8)) continue;
      held.delete(k);
      all -= size(h.buffer!);
    }
  };
  const group = (g: Group | 'piano'): AudioBuffer | null => need(g, `sound/empire/${g}.mp3`);

  const keep = (): number => ((detail()?.spare ?? phoneSized()) ? KEEP_PHONE : KEEP);
  let voices: Voice[] = [];
  const last = new Map<SoundId, number>();
  let n = 0;
  /** A little chance, its own (what is heard changes nothing in the game). */
  const some = (): number => {
    n = (n * 16807 + 12345) % 2147483647;
    return n / 2147483647;
  };
  n = 1 + Math.floor((ac.currentTime * 1000) % 100000);

  /** Room for a voice this loud: the quietest makes way, or there is none. */
  const room = (loud: number): boolean => {
    const t = ac.currentTime;
    voices = voices.filter((v) => v.ends > t);
    if (voices.length < VOICES) return true;
    const quiet = voices.reduce((a, b) => (b.loud < a.loud ? b : a));
    if (quiet.loud >= loud) return false;
    quiet.out.gain.cancelScheduledValues(t);
    quiet.out.gain.setTargetAtTime(0, t, 0.02);
    quiet.src.stop(t + 0.1);
    voices = voices.filter((v) => v !== quiet);
    return true;
  };
  const start = (id: Voice['id'], buffer: AudioBuffer, from: number, seconds: number, when: number, rate: number, gain: number, pan: number, top: number): void => {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = ac.createGain();
    g.gain.value = gain;
    let node: AudioNode = src.connect(g);
    if (top < 12000) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = top;
      f.Q.value = 0.5;
      node = node.connect(f);
    }
    if (pan !== 0 && typeof ac.createStereoPanner === 'function') {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      node = node.connect(p);
    }
    node.connect(sounds);
    const life = seconds / rate;
    if (id === 'note') {
      // (Its damper falls.)
      g.gain.setValueAtTime(gain, when + Math.max(0.05, life - 0.25));
      g.gain.linearRampToValueAtTime(0, when + life);
    }
    src.start(when, from, seconds);
    voices.push({ id, src, out: g, loud: gain, ends: when + life });
  };

  const loops = new Map<LoopId, Loop>();
  let dipTill = 0, dipDb = 0, sweep = 0;

  const desk: Desk = {
    ac,
    music,
    sounds,
    get musicOn() {
      return on && musicLevel > 0;
    },
    get soundsOn() {
      return on && soundLevel > 0;
    },
    ear: { x: 0, y: 0, z: 0, rx: 1, rz: 0, far: 0 },
    want(g) {
      if (desk.soundsOn) group(g);
    },
    has: (g) => !!held.get(g)?.buffer,
    play(id, at, o = {}) {
      if (!desk.soundsOn || ac.state !== 'running') return false;
      const h = at ? heardAt(desk.ear, id, at) : { gain: 1, pan: 0, top: 16000 };
      const loud = h.gain * (o.gain ?? 1) * (PUSH[id] ?? 1);
      if (loud < FAINT) return false;
      const s = BANK[id];
      const buffer = group(s.group);
      if (!buffer || !room(loud)) return false;
      // Never the same take twice running, and each a shade higher or lower, softer or louder.
      const was = last.get(id);
      let k = Math.floor(some() * s.at.length) % s.at.length;
      if (k === was && s.at.length > 1) k = (k + 1) % s.at.length;
      last.set(id, k);
      const [from, seconds] = s.at[k]!;
      const rate = (o.rate ?? 1) * (o.exact ? 1 : 0.96 + 0.08 * some());
      start(id, buffer, from, seconds, ac.currentTime + (o.wait ?? 0) + 0.005, rate, loud * lin(-2 * some()), h.pan, h.top);
      return true;
    },
    notes(list) {
      if (!desk.soundsOn || ac.state !== 'running') return false;
      const buffer = group('piano');
      if (!buffer) return false;
      const t = ac.currentTime + 0.03;
      for (const m of list) {
        if (!room(m.hard)) continue;
        const near = PIANO.reduce((a, b) => (Math.abs(b[0] - m.midi) < Math.abs(a[0] - m.midi) ? b : a));
        const rate = 2 ** ((m.midi - near[0]) / 12);
        start('note', buffer, near[1], Math.min(near[2], m.held * rate), t + m.at, rate, m.hard, clamp((m.midi - 64) / 60, -0.4, 0.4), 16000);
      }
      return true;
    },
    loop(id, level, ease = 1.2, how) {
      const t = ac.currentTime;
      let l = loops.get(id);
      if (!l) {
        if (level <= 0.001) return;
        const g = ac.createGain();
        g.gain.value = 0;
        g.connect(sounds);
        loops.set(id, (l = { src: null, out: g, top: null, want: 0, quietAt: t }));
      }
      const w = desk.soundsOn ? Math.max(0, level) : 0;
      if (!l.src && w > 0.001) {
        const buffer = need(`loop-${id}`, `sound/empire/loop-${id}.mp3`);
        if (!buffer) return;
        l.src = ac.createBufferSource();
        l.src.buffer = buffer;
        l.src.loop = true;
        l.src.loopStart = LOOP_LEAD;
        l.src.loopEnd = LOOP_LEAD + LOOPS[id];
        if (how?.top !== undefined && !l.top) {
          l.top = ac.createBiquadFilter();
          l.top.type = 'lowpass';
          l.top.Q.value = 0.4;
          l.top.frequency.value = how.top;
          l.top.connect(l.out);
        }
        l.src.playbackRate.value = how?.rate ?? 1;
        l.src.connect(l.top ?? l.out);
        l.src.start(t, LOOP_LEAD + some() * (LOOPS[id] - 1));
      }
      if (l.src && w > 0.001) need(`loop-${id}`, '');
      if (l.src && how?.rate !== undefined) l.src.playbackRate.setTargetAtTime(how.rate, t, ease / 2);
      if (l.top && how?.top !== undefined) l.top.frequency.setTargetAtTime(how.top, t, ease / 2);
      if (Math.abs(w - l.want) > 0.004 || (w === 0 && l.want !== 0)) {
        l.want = w;
        l.out.gain.setTargetAtTime(w, t, ease / 2);
      }
      if (w > 0.001) l.quietAt = t;
      else if (l.src && t - l.quietAt > 8) {
        l.src.stop();
        l.src.disconnect();
        l.src = null;
      }
    },
    dip(db, seconds) {
      const t = ac.currentTime;
      if (t < dipTill && db < dipDb) return;
      dipDb = db;
      dipTill = t + seconds;
      dipper.gain.cancelScheduledValues(t);
      dipper.gain.setTargetAtTime(lin(-db), t, 0.06);
      dipper.gain.setTargetAtTime(1, dipTill, 0.6);
    },
    still(seconds) {
      const t = ac.currentTime;
      for (const v of voices) {
        v.out.gain.cancelScheduledValues(t);
        v.out.gain.setTargetAtTime(0, t, seconds / 3);
        v.src.stop(t + seconds * 1.5);
      }
      voices = [];
    },
    frame() {
      const t = ac.currentTime;
      if (t < sweep) return;
      sweep = t + 5;
      for (const [k, h] of held) if (!h.coming && t - h.used > (SELDOM.has(k) ? KEEP_SELDOM : HOME.has(k) ? KEEP : keep())) held.delete(k);
    },
    get voices() {
      const t = ac.currentTime;
      return voices.reduce((a, v) => a + (v.ends > t ? 1 : 0), 0);
    },
    get held() {
      return Object.fromEntries([...held].map(([k, h]) => [k, h.buffer ? h.buffer.duration * h.buffer.numberOfChannels : 0]));
    },
    dispose() {
      window.removeEventListener(MUSIC_VOLUME_EVENT, onMusic);
      window.removeEventListener(SOUND_VOLUME_EVENT, onSound);
      window.removeEventListener(SOUND_EVENT, onSwitch);
      for (const l of loops.values()) l.src?.stop();
      for (const v of voices) v.src.stop();
      out.disconnect();
      releaseAudio();
    },
  };
  return desk;
}
