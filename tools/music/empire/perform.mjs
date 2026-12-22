// A written score (a MIDI file as typeset, every note equally loud and to the metronome) becomes a piece as played.
//
// What a player adds and the file does not have, said per piece (./pieces.mjs):
//   tempo    [[beat, share of the bpm], …], straight lines between; `phrase`: beats to a phrase, its middle a little
//            on and its end a little back (rubato: how much)
//   loud     [[beat, velocity], …], straight lines between: the hairpins
//   voicing  what the top of the right hand is over it, the other notes of it, the left hand's bass and its rest
//   pedal    beats between changes ([[from beat, every], …]) or 'bass': a change with every new bass note
//   trills   notes the typesetting only marks as trilled, written out
// Chords are spread by a few ms, the touch differs by a point or two: seeded, the same every time.

import fs from 'node:fs';

/** The notes of a MIDI file by track: [{ at, len, m }] in beats, sorted. */
export function readScore(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'MThd') throw new Error(`${file}: not a MIDI file`);
  const div = b.readUInt16BE(12);
  const tracks = [];
  let o = 14;
  for (let n = b.readUInt16BE(10); n > 0; n--) {
    const end = o + 8 + b.readUInt32BE(o + 4);
    let i = o + 8;
    const vlq = () => {
      let v = 0, c;
      do v = (v << 7) | ((c = b[i++]) & 127);
      while (c & 128);
      return v;
    };
    let t = 0, status = 0;
    const notes = [];
    const on = new Map();
    while (i < end) {
      t += vlq();
      if (b[i] & 128) status = b[i++];
      if (status === 0xff) {
        i++;
        const len = vlq();
        i += len;
      } else if (status === 0xf0 || status === 0xf7) {
        const len = vlq();
        i += len;
      } else {
        const kind = status >> 4;
        const m = b[i++];
        const v = kind === 12 || kind === 13 ? 0 : b[i++];
        if (kind === 9 && v > 0) on.set(m, t);
        else if ((kind === 8 || kind === 9) && on.has(m)) {
          const at = on.get(m);
          on.delete(m);
          notes.push({ at: at / div, len: (t - at) / div, m });
        }
      }
    }
    tracks.push(notes.sort((x, y) => x.at - y.at || x.m - y.m));
    o = end;
  }
  return tracks;
}

/** A straight line through [[x, y], …] at x. */
export function along(points, x) {
  if (typeof points === 'number') return points;
  let [px, py] = points[0];
  if (x <= px) return py;
  for (const [qx, qy] of points) {
    if (x < qx) return py + ((qy - py) * (x - px)) / (qx - px);
    [px, py] = [qx, qy];
  }
  return py;
}

export const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Seconds at each beat: a function, from the piece's bpm, its tempo line and its phrases. */
export function clockOf(piece, beats) {
  const STEP = 1 / 48;
  const n = Math.ceil((beats + 8) / STEP);
  const at = new Float64Array(n + 1);
  for (let k = 0; k < n; k++) {
    const beat = k * STEP;
    let share = piece.tempo ? along(piece.tempo, beat) : 1;
    if (piece.phrase) {
      const u = (((beat - (piece.phraseFrom ?? 0)) % piece.phrase) + piece.phrase) % piece.phrase / piece.phrase;
      share *= 1 + (piece.rubato ?? 0.05) * (Math.sin(Math.PI * u) * 0.8 - 0.35 - (u > 0.85 ? (u - 0.85) * 3 : 0));
    }
    at[k + 1] = at[k] + (STEP * 60) / (piece.bpm * share);
  }
  return (beat) => {
    const x = Math.max(0, beat) / STEP;
    const k = Math.min(n - 1, Math.floor(x));
    return at[k] + (at[k + 1] - at[k]) * (x - k);
  };
}

const trilled = (notes, trills) => {
  const out = [];
  for (const n of notes) {
    const tr = trills?.find((x) => Math.abs(x.at - n.at) < 0.02 && x.m === n.m);
    if (!tr) {
      out.push(n);
      continue;
    }
    const every = tr.every;
    const count = Math.max(2, Math.floor(tr.len / every));
    for (let k = 0; k < count; k++) out.push({ at: n.at + k * every, len: every * 1.05, m: k % 2 ? tr.up : n.m, trill: Math.sin((Math.PI * k) / count) });
  }
  return out;
};

/**
 * Plays `piece.right` and `piece.left` ({ at, len, m }, beats) as said: { notes, pedal, seconds, clock, start } for
 * renderPiano. `piece.end`: the beat after the last bar.
 */
export function play(piece) {
  const rnd = dice(piece.seed ?? 1);
  const start = piece.start ?? 0.4;
  const clock0 = clockOf(piece, piece.end);
  const clock = (beat) => start + clock0(beat);
  const v = { top: 9, inner: -9, bass: -2, left: -12, ...piece.voicing };
  const notes = [];
  for (const [hand, list] of [['R', trilled(piece.right, piece.trills)], ['L', piece.left]]) {
    const chords = new Map();
    for (const n of list) {
      const key = Math.round(n.at * 96);
      if (!chords.has(key)) chords.set(key, []);
      chords.get(key).push(n);
    }
    for (const chord of chords.values()) {
      chord.sort((a, b) => a.m - b.m);
      const top = chord[chord.length - 1];
      chord.forEach((n, i) => {
        const base = along(piece.loud, n.at) + (piece.accent ? piece.accent(n.at, n.m, hand) : 0);
        const part = hand === 'R' ? (n === top && n.m >= (piece.melodyFrom ?? 0) ? v.top : v.inner) : n === chord[0] && n.m < (piece.bassBelow ?? 50) ? v.bass : v.left;
        const spread = piece.strict ? i * 0.003 : i * (chord.length > 3 ? 0.012 : 0.007);
        // The tune a hair before what is under it, as a singing hand does.
        const lead = piece.strict ? 0 : hand === 'R' && n === top ? 0 : 0.008;
        const jitter = (rnd() - 0.5) * (piece.strict ? 0.005 : 0.012);
        const t = clock(n.at) + spread + lead + jitter;
        const until = clock(n.at + n.len) + (piece.strict ? 0 : 0.03);
        notes.push({
          t: Math.max(0, t),
          len: Math.max(0.05, until - t - (piece.strict ? 0.01 : 0)),
          m: n.m,
          v: Math.max(12, Math.min(piece.loudest ?? 92, Math.round(base + part + (n.trill !== undefined ? -14 + 6 * n.trill : 0) + (rnd() - 0.5) * 5))),
          hand,
          at: n.at,
        });
      });
    }
  }
  notes.sort((a, b) => a.t - b.t);
  // The pedal: down just after each change, up as the next harmony is struck.
  const changes = [];
  if (piece.pedal === 'bass') {
    let last = -9, was = -1;
    for (const n of [...piece.left].sort((a, b) => a.at - b.at || a.m - b.m)) {
      if (n.m >= (piece.bassBelow ?? 50) || n.at - last < (piece.pedalGap ?? 1) - 0.01 || n.m === was) continue;
      changes.push(n.at);
      last = n.at;
      was = n.m;
    }
  } else if (piece.pedal) {
    for (let k = 0; k < piece.pedal.length; k++) {
      const [from, every] = piece.pedal[k];
      const to = piece.pedal[k + 1]?.[0] ?? piece.end;
      if (every) for (let b = from; b < to - 0.01; b += every) changes.push(b);
      else changes.push(-from);
    }
  }
  // And wherever a new note would rub, a half step off, against one only the pedal still holds: a player lifts it there.
  if (piece.pedal && piece.clean !== false) {
    const beats = [...piece.right, ...piece.left].sort((a, b) => a.at - b.at);
    changes.sort((a, b) => Math.abs(a) - Math.abs(b));
    for (const n of beats) {
      const since = changes.filter((c) => Math.abs(c) <= n.at + 1e-6).at(-1);
      if (since === undefined || since < 0 || Math.abs(since - n.at) < 1e-6) continue;
      if (beats.some((o) => Math.abs(o.m - n.m) === 1 && Math.min(o.m, n.m) < 72 && o.at + o.len >= since - 1e-6 && o.at + o.len <= n.at + 0.02 && o.at < n.at)) {
        changes.push(n.at);
        changes.sort((a, b) => Math.abs(a) - Math.abs(b));
      }
    }
  }
  const seconds = clock(piece.end) + (piece.ring ?? 5);
  const pedal = [];
  let down = false;
  for (const c of [...new Set(changes)]) {
    const beat = Math.abs(c);
    const t = clock(beat);
    if (down) pedal.push({ t: Math.max(0, t - 0.005), on: false });
    down = !(c < 0);
    if (down) pedal.push({ t: t + (piece.strict ? 0.04 : 0.09), on: true });
  }
  if (down) pedal.push({ t: seconds - 0.4, on: false });
  return { notes, pedal, seconds, clock, start };
}
