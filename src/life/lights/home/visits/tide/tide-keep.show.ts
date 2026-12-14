// What the tide gave back, kept where the two who carried it up set it down (./tide.keep.ts), drawn from the
// save's `given` (rules: tide.rules.ts). Each seen, and each doing what it is for:
//
//   the ship's bell   hangs from a little gallows post by the fire, and rings (the game's own struck bell,
//                     src/life/sound/synth.ts) each time one of her boats comes in: lies at a pier, comes home to
//                     a lit shore, is towed in afloat again. It swings as it rings.
//   the figurehead    stands on a block by the fire, looking out, painted.
//   the stern lantern on its post on the shore by the home pier, lit from dusk to dawn.
//   the rest          barrel, nails, chest (the chart rolled on its lid) and cask, a small pile behind the fire.
//
// A piece being carried up now (./tide.show.ts `tideCarried`) is not drawn here until it is set down. Nothing is
// saved here.

import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import type { Voyage } from '@/empire/voyage/voyage';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { seaOf } from '@/life/lights/sea/show';
import { fly, place } from '@/life/motion/pose';
import { holdAudio } from '@/life/sound/context';
import { strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { footLanternMesh, lanternGlowMesh } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import tide, { type Piece } from './tide.rules';
import { keptAt, pieceMesh, tideCarried } from './tide.show';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** The bell: where it hangs on its post (up from the ground), how long a ringing lasts, its strokes apart (seconds). */
const BELL = { hang: 0.62, ring: 3.2, stroke: 0.8, swing: 0.55 };
/** The lantern's post scale, and where its light is on it (up from the ground, out along its bracket). */
const LANTERN = { k: 0.75, up: 0.73, out: 0.2 };

/** The bell's gallows post: two uprights and a beam, its top at BELL.hang + 0.06. */
function bellPostMesh(): MeshData {
  return cached('tide-bell-post', () => {
    const b = new MeshBuilder({ ink: 'tide-bell-post' });
    b.with({ color: PALETTE.wood, pattern: PATTERN.bark, ink: 'bell-post' }, () => {
      tube(b, [[-0.17, 0, 0], [-0.17, BELL.hang + 0.08, 0]], [0.03, 0.025], { seg: 6, capEnd: true });
      tube(b, [[0.17, 0, 0], [0.17, BELL.hang + 0.08, 0]], [0.03, 0.025], { seg: 6, capEnd: true });
      tube(b, [[-0.22, BELL.hang + 0.06, 0], [0.22, BELL.hang + 0.06, 0]], [0.028, 0.028], { seg: 6, capStart: true, capEnd: true });
    });
    return b.build();
  });
}

/** The bell as it hangs: its crown at the origin, its mouth 0.2 below. */
function hangingBellMesh(): MeshData {
  return cached('tide-bell-hung', () => {
    const b = new MeshBuilder({ ink: 'tide-bell-hung' });
    b.with({ color: '#c9a04a', pattern: PATTERN.none, ink: 'bell' }, () => {
      tube(b, [[0, 0, 0], [0, -0.08, 0], [0, -0.2, 0]], [0.05, 0.08, 0.115], { seg: 10, capStart: true, capEnd: true });
    });
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'bell-clapper' }, () => b.box([-0.015, -0.24, -0.015], [0.015, -0.17, 0.015]));
    return b.build();
  });
}

/** The figurehead stood up: a low block, a carved and painted figure on it leaning forward a little, 0.75 tall. */
function figureheadMesh(): MeshData {
  return cached('tide-figurehead-up', () => {
    const b = new MeshBuilder({ ink: 'tide-figurehead-up' });
    b.with({ color: PALETTE.wood, pattern: PATTERN.bark, ink: 'figure-block' }, () => b.box([-0.13, 0, -0.13], [0.13, 0.1, 0.13]));
    b.with({ color: '#f1e6cf', pattern: PATTERN.none, ink: 'figure-robe' }, () => {
      tube(b, [[0, 0.1, 0], [0, 0.32, 0.02], [0, 0.52, 0.05]], [0.1, 0.085, 0.065], { seg: 8, capEnd: true });
    });
    b.with({ color: '#c9a04a', pattern: PATTERN.none, ink: 'figure-band' }, () => {
      tube(b, [[0, 0.3, 0.018], [0, 0.34, 0.022]], [0.09, 0.088], { seg: 8 });
    });
    b.with({ color: '#d9a982', pattern: PATTERN.none, ink: 'figure-face' }, () => {
      tube(b, [[0, 0.53, 0.05], [0, 0.6, 0.06], [0, 0.67, 0.06]], [0.045, 0.06, 0.035], { seg: 8, capStart: true, capEnd: true });
    });
    b.with({ color: '#3f6f8f', pattern: PATTERN.none, ink: 'figure-hair' }, () => {
      tube(b, [[0, 0.62, 0.02], [0, 0.6, -0.04], [0, 0.48, -0.06]], [0.05, 0.045, 0.03], { seg: 8, capEnd: true });
    });
    return b.build();
  });
}

// The bell's sound: the game's struck bell (as the fire alarm's), only with the sound on.
let audio: { ac: AudioContext; master: GainNode } | null = null;
function ding(n: number): void {
  if (typeof window === 'undefined' || typeof (window as { AudioContext?: unknown }).AudioContext !== 'function' || !soundOn()) return;
  if (!audio) {
    const ac = holdAudio();
    const master = ac.createGain();
    master.connect(ac.destination);
    audio = { ac, master };
  }
  audio.master.gain.value = 0.5 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  void audio.ac.resume();
  for (let i = 0; i < n; i++) strike(audio.ac, audio.master, 660, 'bell', 0.06, audio.ac.currentTime + i * BELL.stroke);
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  /** What is drawn now (the pieces, by name), and the shape it was drawn for. */
  drawn: string;
  drawnFor: ShapePlan | null;
  things: InstanceHandle[];
  bell: { h: InstanceHandle; x: number; y: number; z: number; yaw: number } | null;
  glow: { h: InstanceHandle; x: number; y: number; z: number } | null;
  /** Seconds left of the bell's ringing. */
  ringing: number;
  voyage: Voyage | null;
  off: (() => void)[];
}

const states = new WeakMap<LifeStage, State>();

/** Ring the bell by the fire (if it is there): a boat of hers came in. Returns false when there is no bell yet. */
export function ringTheBell(stage: LifeStage): boolean {
  const st = states.get(stage);
  if (!st?.bell) return false;
  if (st.ringing <= 0.5) ding(Math.round(BELL.ring / BELL.stroke));
  st.ringing = BELL.ring;
  return true;
}

function clear(st: State): void {
  for (const h of st.things) h.release();
  st.things = [];
  st.bell?.h.release();
  st.bell = null;
  st.glow?.h.release();
  st.glow = null;
}

function draw(st: State, pieces: readonly Piece[], shape: ShapePlan): void {
  clear(st);
  for (const p of pieces) {
    const s = keptAt(st.stage, shape, p);
    if (!s) continue;
    if (p === 'bell') {
      st.things.push(st.stage.spawnMesh(bellPostMesh(), place(s.x, s.y, s.z, s.yaw, 1, 1, 1, M)));
      st.bell = { h: st.stage.spawnMesh(hangingBellMesh(), HIDDEN), x: s.x, y: s.y + BELL.hang, z: s.z, yaw: s.yaw };
    } else if (p === 'figurehead') {
      st.things.push(st.stage.spawnMesh(figureheadMesh(), place(s.x, s.y, s.z, s.yaw, 1, 1, 1, M)));
    } else if (p === 'lantern') {
      const k = LANTERN.k;
      st.things.push(st.stage.spawnMesh(footLanternMesh(), place(s.x, s.y, s.z, s.yaw, k, k, k, M)));
      st.glow = { h: st.stage.spawnMesh(lanternGlowMesh(), HIDDEN), x: s.x + Math.cos(s.yaw) * LANTERN.out * k, y: s.y + LANTERN.up * k, z: s.z - Math.sin(s.yaw) * LANTERN.out * k };
    } else if (p === 'barrel' || p === 'cask') {
      // Stood on end, as they were set down; the cask the smaller.
      const k = p === 'cask' ? 0.8 : 1;
      st.things.push(st.stage.spawnMesh(pieceMesh(p), fly(s.x, s.y + 0.02, s.z, s.yaw, Math.PI / 2, 0, k, M)));
    } else st.things.push(st.stage.spawnMesh(pieceMesh(p), place(s.x, s.y, s.z, s.yaw, 1, 1, 1, M)));
  }
}

/** Her boats coming in, heard: lying at a pier, home to a lit shore, towed in afloat. */
function listen(st: State, voyage: Voyage): void {
  for (const off of st.off) off();
  const ring = (): void => void ringTheBell(st.stage);
  st.off = [
    voyage.on('moored', (m) => {
      if (m.how !== 'beach') ring();
    }),
    voyage.on('alongside', (a) => {
      if (a.ok) ring();
    }),
    voyage.on('home', ring),
    voyage.on('afloat', ring),
  ];
  st.voyage = voyage;
}

export default defineSystem<State>({
  id: 'lights.tide-keep',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, drawn: '', drawnFor: null, things: [], bell: null, glow: null, ringing: 0, voyage: null, off: [] };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage);
    const td = e ? contentOf(e, tide) : null;
    const voyage = seaOf(st.stage)?.voyage ?? null;
    if (voyage && voyage !== st.voyage) listen(st, voyage);
    const carried = tideCarried(st.stage);
    const pieces = (td?.given() ?? []).filter((p) => p !== carried);
    const key = pieces.join(',');
    if (st.shape && (key !== st.drawn || st.shape !== st.drawnFor)) {
      draw(st, pieces, st.shape);
      st.drawn = key;
      st.drawnFor = st.shape;
    }
    const now = signals.time.seconds;
    if (st.bell) {
      // It swings as it rings, easing to still.
      st.ringing = Math.max(0, st.ringing - dt);
      const k = Math.min(1, st.ringing / 1.2);
      const swing = BELL.swing * k * Math.sin((now * Math.PI * 2) / (BELL.stroke * 2));
      st.bell.h.setMatrix(fly(st.bell.x, st.bell.y, st.bell.z, st.bell.yaw, 0, swing, 1, M));
    }
    if (st.glow) {
      // Lit from dusk to dawn, wavering a little.
      const dark = 1 - signals.time.light;
      const lit = Math.min(1, Math.max(0, (dark - 0.2) / 0.35));
      const g = st.glow;
      if (lit < 0.02) g.h.setMatrix(HIDDEN);
      else {
        const k = LANTERN.k * 1.6 * lit * (1 + 0.07 * Math.sin(now * 7) + 0.04 * Math.sin(now * 13.1));
        g.h.setMatrix(place(g.x, g.y, g.z, now * 0.3, k, k, k, M));
        g.h.setParams(1);
      }
    }
  },
  dispose(st) {
    for (const off of st.off) off();
    clear(st);
    states.delete(st.stage);
  },
});
