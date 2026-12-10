// The jobs' sounds, synthesized like the rest of the game's (src/life/sound): no files. Soft, short,
// and mostly felt: the swish of a cast, the plop of the float, the tick of the reel, the line singing
// higher as it strains, a splash, the swish of a scythe; the axe's chock, the tree's creak and its crash. Off when the player turned sound off; at
// their volume.

import { holdAudio, releaseAudio } from '@/life/sound/context';
import { noiseBuffer, strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';

export interface JobSound {
  /** A breathy whoosh (a cast, a scythe's stroke): `pitch` 0 low to 1 high, `gain` 0 to 1. */
  swish(pitch: number, gain: number, seconds?: number): void;
  /** The float or something small into the water. */
  plop(gain: number): void;
  /** A splash: something big breaking the water. */
  splash(gain: number): void;
  /** One click of the reel's ratchet. */
  tick(gain: number): void;
  /** The line under strain: 0 silent, 1 singing high. Held until set again. */
  sing(strain: number): void;
  /** A note of the bell timbre (a catch landed, a clean stroke): `step` up a pentatonic scale. */
  note(step: number, gain: number): void;
  /** A lark's trill. */
  trill(gain: number): void;
  /** A soft thump (a hare's feet, a stook set down). */
  thump(gain: number): void;
  /** The line breaks. */
  snap(): void;
  /** The axe biting wood: `deep` 0 (a glancing tick off the bark) to 1 (a deep, solid chock). */
  chop(deep: number): void;
  /** Wood under strain: a slow creak (`groan` 0) or the long groan of a tree about to go (1). */
  creak(gain: number, groan?: number): void;
  /** The hinge wood giving: a sharp crack. */
  crack(): void;
  /** A tree hitting the ground: the thud and the rush of leaves. */
  crash(): void;
  dispose(): void;
}

const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];

export function createJobSound(seed: number): JobSound {
  let ac: AudioContext | null = null;
  let out: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let singer: { osc: OscillatorNode; gain: GainNode } | null = null;
  const ready = (): boolean => {
    if (!soundOn() || typeof AudioContext === 'undefined') return false;
    if (!ac) {
      ac = holdAudio();
      out = ac.createGain();
      out.gain.value = 0.6 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
      out.connect(ac.destination);
      noise = noiseBuffer(ac, seed);
    }
    if (ac.state === 'suspended') void ac.resume();
    return true;
  };
  const burst = (freq: number, q: number, gain: number, seconds: number, attack = 0.01, type: BiquadFilterType = 'bandpass', sweepTo?: number): void => {
    if (!ready()) return;
    const t = ac!.currentTime;
    const src = ac!.createBufferSource();
    src.buffer = noise;
    const f = ac!.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo !== undefined) f.frequency.exponentialRampToValueAtTime(sweepTo, t + seconds);
    f.Q.value = q;
    const g = ac!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(f).connect(g).connect(out!);
    src.start(t, (t * 7.3) % 1.5, seconds + 0.05);
  };
  const blip = (from: number, to: number, gain: number, seconds: number, type: OscillatorType = 'sine'): void => {
    if (!ready()) return;
    const t = ac!.currentTime;
    const o = ac!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + seconds);
    const g = ac!.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(out!);
    o.start(t);
    o.stop(t + seconds + 0.02);
  };
  return {
    swish(pitch, gain, seconds = 0.28) {
      burst(700 + pitch * 1600, 1.4, 0.22 * gain, seconds, seconds * 0.45, 'bandpass', 300 + pitch * 700);
    },
    plop(gain) {
      blip(900, 240, 0.12 * gain, 0.11);
      burst(1400, 2, 0.05 * gain, 0.12);
    },
    splash(gain) {
      burst(900, 0.6, 0.25 * gain, 0.45, 0.01, 'lowpass', 400);
      burst(2600, 1, 0.08 * gain, 0.3);
    },
    tick(gain) {
      blip(2800, 2000, 0.035 * gain, 0.025, 'square');
    },
    sing(strain) {
      if (strain <= 0.02) {
        if (singer && ac) singer.gain.gain.setTargetAtTime(0, ac.currentTime, 0.05);
        return;
      }
      if (!ready()) return;
      if (!singer) {
        const osc = ac!.createOscillator();
        osc.type = 'triangle';
        const gain = ac!.createGain();
        gain.gain.value = 0;
        osc.connect(gain).connect(out!);
        osc.start();
        singer = { osc, gain };
      }
      const t = ac!.currentTime;
      singer.osc.frequency.setTargetAtTime(520 + strain * 900, t, 0.04);
      singer.gain.gain.setTargetAtTime(0.012 + strain * 0.035, t, 0.05);
    },
    note(step, gain) {
      if (!ready()) return;
      strike(ac!, out!, SCALE[Math.max(0, Math.min(SCALE.length - 1, step))]!, 'bell', 0.09 * gain);
    },
    trill(gain) {
      if (!ready()) return;
      const t0 = ac!.currentTime;
      for (let i = 0; i < 5; i++) {
        const o = ac!.createOscillator();
        o.type = 'sine';
        const t = t0 + i * 0.07;
        const f = 2600 + ((i * 37 + seed) % 5) * 180;
        o.frequency.setValueAtTime(f, t);
        o.frequency.linearRampToValueAtTime(f * 1.25, t + 0.05);
        const g = ac!.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.03 * gain, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        o.connect(g).connect(out!);
        o.start(t);
        o.stop(t + 0.08);
      }
    },
    thump(gain) {
      burst(220, 0.8, 0.14 * gain, 0.12, 0.005, 'lowpass');
    },
    snap() {
      blip(1800, 300, 0.08, 0.09, 'triangle');
      burst(3000, 1.5, 0.1, 0.08);
      this.sing(0);
    },
    chop(deep) {
      // The bite: a hollow knock low in the wood, its body deeper the deeper the cut; a glance is a bright tick.
      blip(170 + (1 - deep) * 260, 90 + (1 - deep) * 160, 0.16 * (0.35 + deep * 0.65), 0.09 + deep * 0.07, 'triangle');
      burst(1200 + (1 - deep) * 2400, 1.2, 0.12 * (0.5 + deep * 0.5), 0.06 + deep * 0.05, 0.002);
      burst(260, 0.7, 0.16 * deep, 0.16, 0.003, 'lowpass');
    },
    creak(gain, groan = 0) {
      // A rubbed, slowly bending tone: a sawtooth through a narrow band that sags as it goes.
      if (!ready()) return;
      const t = ac!.currentTime;
      const seconds = 0.35 + groan * 1.1;
      const o = ac!.createOscillator();
      o.type = 'sawtooth';
      const from = 210 - groan * 110 + (seed % 7) * 6;
      o.frequency.setValueAtTime(from, t);
      o.frequency.linearRampToValueAtTime(from * (0.82 - groan * 0.2), t + seconds);
      const f = ac!.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 520 - groan * 180;
      f.Q.value = 6;
      const g = ac!.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05 * gain, t + seconds * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      o.connect(f).connect(g).connect(out!);
      o.start(t);
      o.stop(t + seconds + 0.02);
    },
    crack() {
      burst(2200, 0.9, 0.2, 0.12, 0.002);
      blip(600, 120, 0.12, 0.14, 'square');
    },
    crash() {
      // The trunk's thud, the boughs breaking, and the leaves rushing after.
      burst(120, 0.7, 0.5, 0.7, 0.005, 'lowpass', 60);
      blip(95, 40, 0.3, 0.5);
      burst(1600, 0.5, 0.14, 1.1, 0.05, 'bandpass', 600);
      burst(3400, 0.8, 0.06, 0.9, 0.08);
    },
    dispose() {
      if (!ac) return;
      singer?.osc.stop();
      singer = null;
      out?.disconnect();
      ac = null;
      releaseAudio();
    },
  };
}
