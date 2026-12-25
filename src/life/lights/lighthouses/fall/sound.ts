// A tower coming down, heard (Fighting 38): the crack, the groan of it leaning, a rumble that grows, the crashes and the sea.
// Made with the Web Audio API as the rest is (@/life/sound). Owner: Lighthouses.

import { holdAudio, releaseAudio } from '@/life/sound/context';
import { noiseBuffer } from '@/life/sound/synth';
import { readVolume, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY, soundOn } from '@/life/sound/volume';

export interface FallSound {
  /** How much is moving (0 to 1), each frame. */
  rumble(much: number): void;
  crash(big: number, wet: boolean): void;
  end(): void;
}

export function fallSound(near: number): FallSound | null {
  if (typeof window === 'undefined' || typeof AudioContext !== 'function' || !soundOn()) return null;
  const ac = holdAudio(), noise = noiseBuffer(ac, 0x38), out = ac.createGain();
  out.gain.value = readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT) * near;
  out.connect(ac.destination);
  const src = ac.createBufferSource(), low = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noise;
  src.loop = true;
  src.playbackRate.value = 0.5;
  low.type = 'lowpass';
  low.frequency.value = 130;
  g.gain.value = 0;
  src.connect(low).connect(g).connect(out);
  src.start();
  const burst = (type: BiquadFilterType, f0: number, f1: number, gain: number, len: number, rate = 1): void => {
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    s.playbackRate.value = rate;
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + len);
    v.gain.setValueAtTime(gain, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(v).connect(out);
    s.start(t, Math.random());
    s.stop(t + len + 0.05);
  };
  burst('bandpass', 1900, 300, 0.9, 0.5);
  // The groan.
  const o = ac.createOscillator(), of = ac.createBiquadFilter(), og = ac.createGain(), t0 = ac.currentTime;
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(62, t0 + 0.4);
  o.frequency.linearRampToValueAtTime(38, t0 + 3.6);
  of.type = 'lowpass';
  of.frequency.value = 210;
  og.gain.setValueAtTime(0.0001, t0);
  og.gain.linearRampToValueAtTime(0.16, t0 + 1.6);
  og.gain.linearRampToValueAtTime(0.0001, t0 + 3.8);
  o.connect(of).connect(og).connect(out);
  o.start(t0);
  o.stop(t0 + 4);
  let last = -1, ended = false;
  return {
    rumble(much) {
      g.gain.setTargetAtTime(0.9 * much, ac.currentTime, 0.18);
      low.frequency.setTargetAtTime(110 + 170 * much, ac.currentTime, 0.2);
    },
    crash(big, wet) {
      if (ac.currentTime - last < 0.09) return;
      last = ac.currentTime;
      if (wet) burst('bandpass', 900, 380, 0.5 * big, 1.1, 0.9);
      else {
        burst('lowpass', 240, 50, 1.1 * big, 0.7, 0.6);
        burst('bandpass', 1300, 420, 0.35 * big, 0.28);
      }
    },
    end() {
      if (ended) return;
      ended = true;
      g.gain.setTargetAtTime(0, ac.currentTime, 0.5);
      window.setTimeout(() => {
        src.stop();
        out.disconnect();
        releaseAudio();
      }, 2500);
    },
  };
}
