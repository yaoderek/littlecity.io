// What is written down of the Empire's sound agrees with the files, the hooks reach their ears, and the mix keeps its limits.
import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { LifeStage } from '@/life/api';
import { BANK, LOOP_LEAD, LOOPS, PIANO, type SoundId } from './bank';
import { BEATS } from './beats';
import { createDesk, heardAt, VOICES, type Ear } from './desk';
import { GREAT_FOES, isGreat } from './facts';
import { bossAt, bossesOf, hearStage, momentOf, soundAt } from './hooks';
import { momentIds, notesOf } from './moments';
import { barOf, CALM, fightFile, FIGHTS, LEAD, loopOf, type CalmId, type FightId } from './pieces';
import { barAfter, BEAT_WAIT, beatAfter } from './score';
import lines from './sound-room.lines';
import { roomIds } from './sound-room';

const PUBLIC = new URL('../../../../public/', import.meta.url);
/** An mp3's length and bit rate, by its frames. */
function mp3(file: string): { seconds: number; kbps: number; bytes: number } {
  const b = fs.readFileSync(new URL(file, PUBLIC));
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6]! << 21) | (b[7]! << 14) | (b[8]! << 7) | b[9]!) : 0;
  let frames = 0;
  while (i + 4 < b.length) {
    if (b[i] !== 0xff || (b[i + 1]! & 0xfe) !== 0xfa) throw new Error(`${file}: no frame at ${i}`);
    const rate = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][b[i + 2]! >> 4]! * 1000;
    const sr = [44100, 48000, 32000][(b[i + 2]! >> 2) & 3]!;
    i += Math.floor((144 * rate) / sr) + ((b[i + 2]! >> 1) & 1);
    frames += 1152 / sr;
  }
  return { seconds: frames, kbps: (b.length * 8) / frames / 1000, bytes: b.length };
}

describe('the files', () => {
  test('every sound lies inside its file, and every loop has all of its loop', () => {
    const long = Object.fromEntries(['ship', 'guns', 'beasts', 'sky', 'town', 'dread', 'piano'].map((g) => [g, mp3(`sound/empire/${g}.mp3`).seconds]));
    for (const [id, s] of Object.entries(BANK)) for (const [from, len] of s.at) expect(from + len, id).toBeLessThanOrEqual(long[s.group]! + 0.05);
    for (const [, from, len] of PIANO) expect(from + len).toBeLessThanOrEqual(long.piano! + 0.05);
    for (const [id, len] of Object.entries(LOOPS)) expect(mp3(`sound/empire/loop-${id}.mp3`).seconds, id).toBeGreaterThan(LOOP_LEAD + len + 0.05);
  });

  test('every piece is there, a fight as long as its bars, at 128 kbps or less', () => {
    for (const id of Object.keys(CALM) as CalmId[]) {
      const f = mp3(CALM[id].file);
      if (id.startsWith('little')) continue; // (The Free game's.)
      expect(f.kbps, id).toBeLessThanOrEqual(130);
      expect(BEATS[id]!.at(-1)!, id).toBeLessThan(f.seconds);
    }
    for (const id of Object.keys(FIGHTS) as FightId[]) {
      for (const part of ['a', 'b'] as const) {
        const f = mp3(fightFile(id, part));
        expect(f.seconds, `${id}-${part}`).toBeGreaterThan(LEAD + loopOf(id) + 0.2);
        expect(f.kbps).toBeLessThanOrEqual(130);
      }
      expect(mp3(fightFile(id, 'end')).seconds).toBeGreaterThan(LEAD + 2 * barOf(id));
    }
  });

  test('the sound room has a name for all of it', () => {
    const en = lines.byLang.en as Record<string, string>;
    for (const id of Object.keys(BANK)) expect(en[`sound-room.s-${id}`], id).toBeTruthy();
    for (const id of Object.keys(LOOPS)) expect(en[`sound-room.l-${id}`], id).toBeTruthy();
    for (const id of momentIds) expect(en[`sound-room.m-${id}`], id).toBeTruthy();
    expect(new Set(roomIds()).size).toBe(roomIds().length);
  });
});

describe('on the beat', () => {
  test('a fight waits for the next beat, never long, and half a beat where they are far apart', () => {
    for (const beats of Object.values(BEATS))
      for (let t = 1; t < beats.at(-1)! - 2; t += 0.137) {
        const b = beatAfter(beats, t);
        if (b === null) continue;
        expect(b).toBeGreaterThanOrEqual(t);
        expect(b - t).toBeLessThanOrEqual(BEAT_WAIT);
      }
    expect(beatAfter([0, 1, 2], 0.2)).toBe(0.5);
    expect(beatAfter([0, 0.5, 1], 0.2)).toBe(0.5);
    expect(beatAfter([0, 1], 3)).toBeNull();
  });
  test('bars go on from where the loop began', () => {
    expect(barAfter(10, 2, 13, 0.05)).toBe(14);
    expect(barAfter(10, 2, 13.98, 0.05)).toBe(16);
    expect(barAfter(10, 2, 9)).toBe(10);
  });
});

describe('the moments', () => {
  test('in every key that plays, only notes of that key', () => {
    const major = [0, 2, 4, 5, 7, 9, 11], minor = [0, 2, 3, 5, 7, 8, 10];
    for (const { key } of [...Object.values(CALM), ...Object.values(FIGHTS)])
      for (const id of momentIds)
        for (const n of notesOf(id, key)) {
          expect((key.minor ? minor : major).map((s) => (key.tonic + s) % 12), `${id} in ${key.tonic}${key.minor ? 'm' : ''}`).toContain(n.midi % 12);
          expect(n.midi).toBeGreaterThanOrEqual(43);
          expect(n.midi).toBeLessThanOrEqual(88);
        }
  });
});

describe('the hooks other sessions call', () => {
  const stage = {} as LifeStage;
  afterEach(() => hearStage(stage, null));

  test('a sound and a moment reach the ears of their stage; with nobody listening they are nothing', () => {
    const heard: unknown[] = [];
    expect(() => soundAt(stage, 'serpent-call', { x: 1, z: 2 })).not.toThrow();
    hearStage(stage, { sound: (...a) => heard.push(a), moment: (id) => heard.push(id) });
    for (const id of ['serpent-up', 'serpent-call', 'serpent-warn', 'serpent-strike', 'serpent-dive', 'horn'] as const) soundAt(stage, id, { x: 3, z: 4 });
    momentOf(stage, 'light');
    expect(heard).toHaveLength(7);
    expect(heard[1]).toEqual(['serpent-call', { x: 3, z: 4 }, {}]);
    expect(heard[6]).toBe('light');
    soundAt({} as LifeStage, 'horn');
    expect(heard).toHaveLength(7);
  });

  test('a great foe is claimed, hurt, and beaten or gone', () => {
    const s = {} as LifeStage;
    expect(bossesOf(s)).toEqual({ up: false, nearly: 0, beaten: 0 });
    bossAt(s, 'serpent', { nearly: 0.4 });
    expect(bossesOf(s)).toEqual({ up: true, nearly: 0.4, beaten: 0 });
    bossAt(s, 'serpent', null);
    expect(bossesOf(s)).toEqual({ up: false, nearly: 0, beaten: 0 });
    bossAt(s, 'serpent', {});
    bossAt(s, 'serpent', null, true);
    bossAt(s, 'serpent', null, true); // (Said twice: beaten once.)
    expect(bossesOf(s).beaten).toBe(1);
  });

  test('the great foes by name: the kraken, the serpent, the Iron Fleet and the last wonders’ guns', () => {
    for (const owner of GREAT_FOES) expect(isGreat({ id: 'x', owner })).toBe(true);
    expect(isGreat({ id: 'wgun-iron-city-3', owner: 'wonder-guns' })).toBe(true);
    expect(isGreat({ id: 'wgun-babel-3', owner: 'wonder-guns' })).toBe(false);
    expect(isGreat({ id: 'sloop-wreckers', owner: 'sloop' })).toBe(false);
  });
});

describe('the desk', () => {
  const ear: Ear = { x: 100, y: 1, z: 100, rx: 1, rz: 0, far: 0 };
  test('near and far, left and right', () => {
    const near = heardAt(ear, 'cannon', { x: 102, z: 100 }), far = heardAt(ear, 'cannon', { x: 160, z: 100 }), left = heardAt(ear, 'cannon', { x: 80, z: 100 });
    expect(near.gain).toBeGreaterThan(0.9);
    expect(far.gain).toBeLessThan(near.gain / 5);
    expect(far.top).toBeLessThan(near.top / 2);
    expect(far.pan).toBeGreaterThan(0.6);
    expect(left.pan).toBeLessThan(-0.5);
    expect(heardAt({ ...ear, far: 1 }, 'cannon', { x: 102, z: 100 }).gain).toBeLessThan(near.gain * 0.6);
  });

  /** As little of Web Audio as the desk asks for. */
  class Fake {
    currentTime = 0;
    state = 'running';
    destination = {};
    param = () => ({ value: 1, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
    node = () => ({ connect: (n: unknown) => n, disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), gain: this.param(), frequency: this.param(), Q: this.param(), pan: this.param(), playbackRate: this.param(), threshold: this.param(), knee: this.param(), ratio: this.param(), attack: this.param(), release: this.param() });
    createGain = this.node;
    createDynamicsCompressor = this.node;
    createBufferSource = this.node;
    createBiquadFilter = this.node;
    createStereoPanner = this.node;
    resume = () => Promise.resolve();
    close = () => Promise.resolve();
  }
  beforeEach(() => {
    vi.stubGlobal('window', Object.assign(new EventTarget(), { localStorage: { getItem: () => null } }));
    vi.stubGlobal('AudioContext', Fake);
    vi.stubGlobal('OfflineAudioContext', class { decodeAudioData = () => Promise.resolve({ duration: 60, numberOfChannels: 1 }); });
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }));
  });
  afterEach(() => vi.unstubAllGlobals());

  test('at most sixteen voices: a louder one takes the quietest’s place, a quieter one is not heard', async () => {
    const d = createDesk();
    d.want('guns');
    await new Promise((r) => setTimeout(r, 5));
    for (let i = 0; i < 40; i++) d.play('cannon', null, { gain: 0.5 });
    expect(d.voices).toBe(VOICES);
    expect(d.play('cannon', null, { gain: 0.1 })).toBe(false);
    expect(d.play('cannon', null, { gain: 1 })).toBe(true);
    expect(d.voices).toBe(VOICES);
    d.dispose();
  });

  test('what is far past hearing is not played, nor anything with the sound off', async () => {
    const d = createDesk();
    d.want('guns');
    await new Promise((r) => setTimeout(r, 5));
    expect(d.play('splash' as SoundId, { x: 900, z: 900 })).toBe(false);
    window.dispatchEvent(new CustomEvent('lc:sound', { detail: false }));
    expect(d.play('cannon', null)).toBe(false);
    window.dispatchEvent(new CustomEvent('lc:sound', { detail: true }));
    expect(d.play('cannon', null)).toBe(true);
    d.dispose();
  });
});
