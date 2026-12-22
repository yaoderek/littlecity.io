// The Empire's music (Look 05): what is played, where each score is from, and how it is played.
//
// Sources. Every composition is in the public domain (its composer dead over a hundred years); every score file in
// ./scores is Mutopia's MIDI of a typesetting its maker gave to the public domain ("Public Domain" on its page and in
// its .ly file), read bar by bar against the music. The piano is the game's own (../piano.mjs, CC0); the low drum is a
// bass tom recorded by Joseph Sardin (BigSoundBank 2338, 2339, CC0). `deep`, every closing phrase and the drum and low
// octaves of the second layers are the game's own.
//
//   night       R. Schumann, Träumerei, Kinderszenen op. 15 no. 7 (1838)          mutopia SchumannOp15No07
//   sail-1      F. Mendelssohn, Venetianisches Gondellied, op. 30 no. 6 (1835)     mutopia LiederOhneWorte_-_Op30_No6
//   sail-2      C. Debussy, Première Arabesque (1888–91), its first part           mutopia debussy_Arabesque_1
//   deep        the game's own
//   fight-1     J. S. Bach, Prelude in C minor, BWV 847 (1722), bars 1–27          mutopia bwv847a
//   fight-2     L. van Beethoven, Sonata op. 2 no. 1, finale (1795), its first part  mutopia LVB_Sonate_02no1_4
//   boss        F. Schubert, Erlkönig, D 328 (1815), bars 1–32: the piano's part; the singer's line, in octaves, is
//               the second layer                                                   mutopia Erlkoenig

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { midi } from '../piano.mjs';
import { readScore } from './perform.mjs';

const SCORES = fileURLToPath(new URL('./scores/', import.meta.url));
const score = (name) => readScore(path.join(SCORES, `${name}.mid`));
const cut = (notes, from, to, shift = -from) => notes.filter((n) => n.at >= from - 1e-6 && n.at < to - 1e-6).map((n) => ({ ...n, at: n.at + shift, len: Math.min(n.len, to - n.at) }));
/** Notes written by hand: [beat, 'C4' or ['C4', …], beats held]. */
const written = (list, from = 0) => list.flatMap(([at, names, len]) => [names].flat().map((n) => ({ at: from + at, len, m: midi(n) })));

// ───────────────────────────────────────────────────────────────── calm ──

function night() {
  const [, up, down] = score('traumerei');
  return {
    id: 'night', title: 'Träumerei', by: 'R. Schumann', place: 'night', key: 'F', bpm: 63, seed: 7,
    right: up, left: down, end: 97, ring: 7,
    phrase: 16, phraseFrom: 1, rubato: 0.09,
    tempo: [[0, 0.9], [1, 1], [29, 1], [33, 0.72], [33.5, 1], [61, 1], [65, 0.75], [65.5, 0.98], [84, 1], [89, 0.8], [92, 0.72], [96, 0.5]],
    loud: [[0, 36], [5, 44], [9, 38], [17, 38], [22, 47], [28, 38], [33, 36], [38, 43], [42, 38], [50, 47], [56, 42], [65, 35], [70, 43], [76, 38], [86, 50], [90, 38], [97, 28]],
    voicing: { top: 9, inner: -6, bass: -1, left: -6 }, bassBelow: 53, pedal: [[0, 1]],
  };
}

function gondola() {
  const [, one, two] = score('gondola');
  // The typesetting begins half a beat (an eighth) before the first bar.
  const E = 0.5;
  const bar = (n) => E + (n - 1) * 3;
  return {
    id: 'sail-1', title: 'Venetian Gondola Song', by: 'F. Mendelssohn', place: 'sail', key: 'f#', bpm: 80, seed: 30,
    right: one, left: two, end: bar(56), ring: 6,
    phrase: 12, phraseFrom: bar(3), rubato: 0.05,
    tempo: [[0, 0.95], [bar(2), 1], [bar(30), 1], [bar(32), 0.9], [bar(34), 0.88], [bar(36), 0.85], [bar(37), 1], [bar(50), 0.96], [bar(53), 0.9], [bar(55), 0.72], [bar(56), 0.6]],
    loud: [[0, 40], [bar(3), 50], [bar(5), 40], [bar(9), 48], [bar(12), 48], [bar(13), 58], [bar(14), 44], [bar(18), 50], [bar(21), 42], [bar(24), 48], [bar(27), 60], [bar(29), 66], [bar(31), 56], [bar(32), 38], [bar(33), 46], [bar(35), 56], [bar(37), 44], [bar(40), 48], [bar(43), 42], [bar(45), 52], [bar(47), 42], [bar(49), 52], [bar(51), 46], [bar(53), 38], [bar(56), 28]],
    voicing: { top: 12, inner: 2, bass: -3, left: -11 }, bassBelow: 48, pedal: [[0, E], [E, 1.5]],
    // The trills, marked only: C sharp with D (bars 32 to 34), E sharp with F sharp (45, 46 and 49, 50).
    trills: [
      { at: bar(32) + 2.5, m: midi('C#6'), up: midi('D6'), len: 5.5, every: 1 / 6 },
      { at: bar(45) + 2.5, m: midi('F5'), up: midi('F#5'), len: 3.17, every: 1 / 6 },
      { at: bar(49) + 2.5, m: midi('F5'), up: midi('F#5'), len: 3.17, every: 1 / 6 },
    ],
  };
}

function arabesque() {
  const [, up, low] = score('arabesque');
  const end = 152;
  return {
    id: 'sail-2', title: 'Première Arabesque', by: 'C. Debussy', place: 'sail', key: 'E', bpm: 92, seed: 66,
    right: cut(up, 0, end), left: cut(low, 0, end), end, ring: 6,
    phrase: 8, rubato: 0.06,
    tempo: [[0, 0.88], [8, 0.95], [17, 0.96], [20, 0.78], [20.5, 1], [47, 1], [52, 1.12], [60, 1.1], [64, 0.82], [64.5, 1], [86, 0.95], [88, 0.8], [89, 1], [95, 0.82], [96, 1], [112, 0.95], [117, 1.06], [136, 1.06], [144, 0.98], [148, 0.74], [152, 0.5]],
    loud: [[0, 44], [8, 40], [14, 46], [18, 54], [20, 42], [24, 44], [40, 46], [52, 56], [62, 64], [64, 52], [72, 48], [80, 54], [88, 44], [96, 48], [100, 44], [104, 42], [116, 44], [124, 56], [132, 56], [136, 50], [143, 64], [147, 48], [148, 40], [152, 34]],
    voicing: { top: 7, inner: -7, bass: -2, left: -9 }, bassBelow: 52, pedal: [[0, 2], [148, 99]],
  };
}

/**
 * The deep and hostile sea: D minor with its low second and its raised fourth, very slow. Open fifths far down, left
 * to die away; over them a half step that sighs and never settles; one high note, far off. Nothing hurries.
 */
function deep() {
  const LOW = [
    ['D2', 'A2'], null, ['D2', 'A2'], null, ['Bb1', 'F2'], null, ['G1', 'D2'], ['A1', 'E2'],
    ['D2', 'A2'], null, ['Eb2', 'Bb2'], null, ['D1', 'D2'], null, ['Bb1', 'F2'], null,
    ['G1', 'D2'], null, ['Eb2', 'Bb2'], ['A1', 'E2'], ['D1', 'A1', 'D2'], null, ['D1', 'D2'], null,
  ];
  const HIGH = [
    [], [[2, 'F3', 1.8], [3.5, 'E3', 3]], [[1, 'A4', 3]], [[2, 'Bb3', 1.4], [3.2, 'A3', 3]],
    [[1, 'D4', 2.6], [3, 'E4', 1]], [[0, 'F4', 2.4], [2, 'E4', 2]], [[1, 'Bb3', 3]], [[1, 'C#4', 2], [3, 'A3', 1]],
    [[0.5, 'A4', 2], [2, 'G#4', 2]], [[1, 'A4', 3]], [[0.5, 'G4', 2.2], [2.5, 'F4', 1.5]], [[1, 'D4', 3], [3, 'A5', 1]],
    [[2, 'F4', 1.8], [3.5, 'E4', 1.5]], [[1, 'D4', 3]], [[1, 'D5', 2], [3, 'A4', 1]], [[0.5, 'G#4', 1.4], [1.8, 'A4', 2.2]],
    [[1, 'Bb4', 2], [3, 'A4', 1]], [[0.5, 'G4', 2], [2.2, 'F4', 1.8]], [[1, 'G4', 2], [3, 'D4', 1]], [[1, 'C#4', 2], [2.6, 'Bb3', 1.4]],
    [[1, 'A3', 2], [2.8, 'F3', 1.2]], [[1.5, 'E3', 2.5]], [[2, 'F3', 1.5], [3.5, 'E3', 2]], [[2, 'A4', 2]],
  ];
  const left = LOW.flatMap((c, b) => (c ? written([[0, c, LOW[b + 1] === null ? 8 : 4]], b * 4) : []));
  return {
    id: 'deep', title: 'Under the Keel', by: 'Little City', place: 'deep', key: 'd', bpm: 46, seed: 13,
    right: HIGH.flatMap((bar, b) => written(bar, b * 4)), left, end: 96, ring: 9,
    phrase: 16, rubato: 0.05,
    loud: [[0, 42], [24, 50], [32, 44], [44, 54], [52, 44], [60, 56], [72, 52], [84, 40], [96, 32]],
    voicing: { top: 3, inner: 0, bass: 4, left: -4 }, bassBelow: 60, pedal: LOW.flatMap((c, b) => (c ? [[b * 4, 99]] : [])), clean: true,
  };
}

// ──────────────────────────────────────────────────────────────── fights ──

/** Every beat of `list` in each of `bars` bars. */
const everyBar = (bars, list, beats = 4) => Array.from({ length: bars }, (_, b) => list.map(([at, v, low]) => ({ at: b * beats + at, v, low }))).flat();
const octaves = (list) => list.flatMap(([at, name, len]) => [midi(name), midi(name) - 12].map((m) => ({ at, len, m })));

function bach() {
  const [, one, two] = score('bach');
  const BARS = 27;
  // The lowest note of each half bar, an octave and two under it: the second layer.
  const bass = [];
  for (let h = 0; h < BARS * 2; h++) {
    // (Bars 25 to 27 stand on G, held.)
    const lows = two.filter((n) => n.at >= h * 2 - 0.01 && n.at < h * 2 + 0.3).map((n) => n.m);
    let m = lows.length ? Math.min(...lows) : midi('G2');
    while (m > 43) m -= 12;
    bass.push({ at: h * 2, len: h % 2 ? 1.4 : 1.9, m }, ...(m - 12 >= 24 ? [{ at: h * 2, len: h % 2 ? 1.4 : 1.9, m: m - 12 }] : []));
  }
  return {
    id: 'fight-1', title: 'Prelude in C minor', by: 'J. S. Bach', place: 'fight', key: 'c', bpm: 116, seed: 847, strict: true, bars: BARS, beats: 4,
    right: cut(one, 0, BARS * 4), left: cut(two, 0, BARS * 4), end: BARS * 4,
    loud: [[0, 62], [16, 66], [20, 72], [32, 66], [52, 72], [68, 66], [80, 74], [92, 76], [100, 78], [107, 70]],
    accent: (at, _m, hand) => (at % 2 < 0.01 ? 11 : at % 1 < 0.01 ? 4 : 0) + (hand === 'L' ? 2 : 0),
    voicing: { top: 2, inner: 0, bass: 0, left: 0 }, bassBelow: 60, pedal: null,
    second: {
      left: bass, right: [], loud: [[0, 70], [92, 80], [107, 74]], voicing: { bass: 6, left: 2 }, pedal: [[0, 2]],
      drum: everyBar(BARS, [[0, 1, true], [1.5, 0.45], [2, 0.75, true], [3, 0.4], [3.5, 0.5]]),
    },
    // The figure once more on G, and home to C, major: the light held.
    close: {
      bars: 2,
      right: [...written(['G4', 'F4', 'Eb4', 'F4', 'D4', 'F4', 'Eb4', 'F4'].map((n, i) => [i / 4, n, 0.25])), ...written([[2, ['E4', 'G4', 'C5'], 5]])],
      left: [...written(['G2', 'D3', 'B2', 'D3', 'G2', 'D3', 'B2', 'D3'].map((n, i) => [i / 4, n, 0.25])), ...written([[2, ['C2', 'G2', 'C3'], 5]])],
      loud: [[0, 74], [1.9, 82], [2, 70]], drum: [{ at: 0, v: 0.7, low: true }, { at: 1.5, v: 0.5 }, { at: 2, v: 1, low: true }],
    },
  };
}

function beethoven() {
  const [, up, down] = score('beethoven');
  // Bars 1 to 41 and 50 to 56 (42 to 49 say 34 to 41 again); the next bar is bar 1, as the printed repeat has it.
  const join = (list) => [...cut(list, 0, 164), ...cut(list, 196, 224, 164 - 196)];
  const BARS = 48;
  const right = join(up), left = join(down);
  const bass = [];
  for (let b = 0; b < BARS; b++) {
    const here = left.filter((n) => n.at >= b * 4 - 0.01 && n.at < b * 4 + 0.3).concat(right.filter((n) => n.at >= b * 4 - 0.01 && n.at < b * 4 + 0.1));
    if (!here.length) continue;
    let m = Math.min(...here.map((n) => n.m));
    while (m > 43) m -= 12;
    bass.push({ at: b * 4, len: 3.4, m }, ...(m - 12 >= 24 ? [{ at: b * 4, len: 3.4, m: m - 12 }] : []));
  }
  return {
    id: 'fight-2', title: 'Sonata op. 2 no. 1, finale', by: 'L. van Beethoven', place: 'fight', key: 'f', bpm: 172, seed: 21, strict: true, bars: BARS, beats: 4,
    right, left, end: BARS * 4,
    loud: [[0, 62], [4, 70], [8, 62], [16, 70], [18, 56], [32, 62], [44, 66], [48, 70], [76, 78], [80, 74], [85, 60], [100, 66], [116, 72], [132, 66], [134, 68], [160, 72], [164, 76], [186, 74], [191, 64]],
    accent: (at, _m, hand) => (at % 4 < 0.01 ? 7 : at % 2 < 0.01 ? 4 : at % 1 < 0.01 ? 1 : -3) + (hand === 'L' ? -3 : 0),
    voicing: { top: 5, inner: -5, bass: 0, left: -4 }, bassBelow: 50, pedal: null,
    second: {
      left: bass, right: [], loud: [[0, 74], [76, 82], [85, 72], [191, 78]], voicing: { bass: 6, left: 2 }, pedal: [[0, 4]],
      drum: everyBar(BARS, [[0, 1, true], [2, 0.55], [3, 0.7, true]]),
    },
    // Short, short, long, as the piece says it; the last of them F major.
    close: {
      bars: 2,
      right: written([[0, ['E4', 'G4', 'Bb4', 'C5'], 0.6], [1, ['E4', 'G4', 'Bb4', 'C5'], 0.6], [2, ['F4', 'A4', 'C5', 'F5'], 7]]),
      left: written([[0, ['C2', 'C3'], 0.8], [1, ['C2', 'C3'], 0.8], [2, ['F1', 'C2', 'F2'], 7]]),
      loud: [[0, 72], [1, 76], [2, 74]], drum: [{ at: 0, v: 0.6 }, { at: 1, v: 0.7 }, { at: 2, v: 1, low: true }],
    },
  };
}

function erlkoenig() {
  const [, voice, up, down] = score('erlkoenig');
  const BARS = 32;
  const end = BARS * 4;
  const sung = cut(voice, 0, end).flatMap((n) => [n, { ...n, m: n.m + 12 }]);
  return {
    id: 'boss', title: 'Erlkönig', by: 'F. Schubert', place: 'boss', key: 'g', bpm: 146, seed: 328, strict: true, bars: BARS, beats: 4,
    right: cut(up, 0, end), left: cut(down, 0, end), end,
    loud: [[0, 62], [12, 66], [24, 74], [28, 60], [44, 66], [56, 74], [60, 58], [88, 64], [120, 64], [128, 62]],
    // The galloping hand is held under; the left hand's run up and back is the threat.
    accent: (at, _m, hand) => (hand === 'L' ? 14 : (at % 4 < 0.01 ? 6 : at % 1 < 0.01 ? 2 : -5) - 4),
    voicing: { top: 0, inner: -3, bass: 2, left: 2 }, bassBelow: 60, pedal: null,
    second: {
      right: sung, left: octaves(Array.from({ length: 14 }, (_, b) => [[b * 4, ['G2', 'G2', 'G2', 'G2', 'G2', 'C2', 'D2', 'G2', 'G2', 'G2', 'G2', 'G2', 'C2', 'C#2'][b], 3.4]]).flat()),
      loud: [[0, 74], [60, 74], [88, 82], [128, 74]], voicing: { top: 6, inner: 2, bass: 2, left: 0 }, pedal: [[0, 2]],
      drum: everyBar(BARS, [[0, 1, true], [2, 0.6, true], [3, 0.4], [3.333, 0.45], [3.667, 0.55]]),
    },
    // The ride stopped: the song's own last two chords' harmony, turned to G major.
    close: {
      bars: 2,
      right: written([[0, ['F#4', 'A4', 'C5', 'D5'], 1.6], [2, ['G4', 'B4', 'D5', 'G5'], 7]]),
      left: written([[0, ['D2', 'D3'], 1.8], [2, ['G1', 'D2', 'G2'], 7]]),
      loud: [[0, 76], [2, 74]], drum: [{ at: 0, v: 0.8, low: true }, { at: 1.333, v: 0.4 }, { at: 1.667, v: 0.55 }, { at: 2, v: 1, low: true }],
    },
  };
}

export const CALM = [gondola(), arabesque(), deep(), night()];
export const FIGHTS = [bach(), beethoven(), erlkoenig()];
