// The missile heard (Fighting 36): the ignition, a roar that deepens with the boost, the wind over it, and a tone that climbs
// toward the hit; a whoosh as it slips past something. Made with the Web Audio API as the rest is (@/life/sound). Owner: Sea.

import { holdAudio, releaseAudio } from '@/life/sound/context';
import { noiseBuffer } from '@/life/sound/synth';
import { readVolume, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY, soundOn } from '@/life/sound/volume';

export interface MissileSound {
  /** Each frame: speed 0 to 1.5 of cruising, how near the hit (0 to 1), fuel's share, the boost. */
  step(o: { speed: number; near: number; fuel: number; boost: boolean }): void;
  whoosh(side: number): void;
  /** The sonic boom: a crack and the deep thump under it. */
  boom(): void;
  /** The clock's beep; the last one is higher. */
  beep(last: boolean): void;
  end(): void;
}

export function missileSound(): MissileSound | null {
  if (typeof window === 'undefined' || typeof AudioContext !== 'function' || !soundOn()) return null;
  const ac = holdAudio(), t0 = ac.currentTime, noise = noiseBuffer(ac, 0x36);
  const out = ac.createGain();
  out.gain.value = readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  out.connect(ac.destination);
  const layer = (type: BiquadFilterType, f: number, rate: number, q = 0.7) => {
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = rate;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(filter).connect(g).connect(out);
    src.start(t0, Math.random() * 1.5);
    return { src, filter, g };
  };
  const roar = layer('lowpass', 420, 1), wind = layer('bandpass', 1300, 1.6, 0.9);
  const tone = ac.createOscillator(), tg = ac.createGain(), tf = ac.createBiquadFilter();
  tone.type = 'sawtooth';
  tone.frequency.value = 80;
  tf.type = 'lowpass';
  tf.frequency.value = 700;
  tg.gain.value = 0;
  tone.connect(tf).connect(tg).connect(out);
  tone.start(t0);
  // The ignition: a crack that opens into the roar.
  const burst = (f0: number, f1: number, gain: number, len: number, when = ac.currentTime, pan = 0): void => {
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
    src.buffer = noise;
    src.loop = true;
    f.type = 'bandpass';
    f.frequency.setValueAtTime(f0, when);
    f.frequency.exponentialRampToValueAtTime(f1, when + len);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + len * 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    p.pan.value = pan;
    src.connect(f).connect(g).connect(p).connect(out);
    src.start(when, Math.random());
    src.stop(when + len + 0.05);
  };
  /** A deep thump, falling. */
  const thump = (f0: number, f1: number, gain: number, len: number, when = ac.currentTime): void => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(f0, when);
    o.frequency.exponentialRampToValueAtTime(f1, when + len * 0.7);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    o.connect(g).connect(out);
    o.start(when);
    o.stop(when + len + 0.05);
  };
  burst(260, 1700, 1.3, 0.75);
  burst(900, 160, 0.9, 0.9);
  thump(95, 34, 0.8, 0.6);
  let ended = false;
  return {
    step({ speed, near, fuel, boost }) {
      const t = ac.currentTime, live = fuel > 0 ? Math.min(1, 0.35 + fuel * 2.2) : 0.08;
      roar.g.gain.setTargetAtTime((boost ? 0.62 : 0.42) * live, t, 0.08);
      roar.filter.frequency.setTargetAtTime((boost ? 780 : 460) + near * 500, t, 0.1);
      wind.g.gain.setTargetAtTime(0.16 * speed * speed, t, 0.12);
      wind.filter.frequency.setTargetAtTime(800 + 900 * speed + 900 * near, t, 0.12);
      tg.gain.setTargetAtTime(0.03 + 0.09 * near, t, 0.06);
      tone.frequency.setTargetAtTime(76 * speed + 40 + 420 * near * near, t, 0.05);
    },
    whoosh: (side) => burst(500, 2200, 0.7, 0.38, ac.currentTime, Math.max(-1, Math.min(1, side))),
    boom() {
      const t = ac.currentTime;
      burst(3200, 240, 1.3, 0.3, t);
      burst(420, 90, 1.2, 0.9, t + 0.03);
      thump(120, 26, 1, 0.85, t);
    },
    beep(last) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, len = last ? 0.4 : 0.11;
      o.type = 'square';
      o.frequency.value = last ? 1480 : 990;
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + len + 0.02);
    },
    end() {
      if (ended) return;
      ended = true;
      const t = ac.currentTime;
      for (const g of [roar.g, wind.g, tg]) g.gain.setTargetAtTime(0, t, 0.02);
      window.setTimeout(() => {
        for (const n of [roar.src, wind.src, tone]) n.stop();
        out.disconnect();
        releaseAudio();
      }, 900);
    },
  };
}
