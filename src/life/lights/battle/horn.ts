// The horn when their ships are sighted (CONTRACTS Stage 5a). Owner: Battle. The raid's own great ox horn
// (src/life/raid/sound.system.ts `horn`), once, only with the sound on.

import { holdAudio } from '@/life/sound/context';
import { noiseBuffer } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import { horn } from '@/life/raid/sound.system';

let audio: { ac: AudioContext; master: GainNode; noise: AudioBuffer } | null = null;

export function hornNow(): void {
  if (typeof window === 'undefined' || typeof (window as { AudioContext?: unknown }).AudioContext !== 'function' || !soundOn()) return;
  if (!audio) {
    const ac = holdAudio();
    const master = ac.createGain();
    master.connect(ac.destination);
    audio = { ac, master, noise: noiseBuffer(ac, 0x5a1) };
  }
  audio.master.gain.value = 0.5 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  void audio.ac.resume();
  horn(audio, true);
}
