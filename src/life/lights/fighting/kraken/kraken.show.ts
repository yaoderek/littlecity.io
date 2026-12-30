// The kraken as it is seen (Fighting, orders 14, 18, 23 and 28), drawn from its rules (./kraken.rules.ts) and nothing else.
//
//   its body     (Fighting 28) one creature, alive: ./kraken.body.ts (its arms, roots, mantle, face, wounds and death).
//   its signs    what it is about to strike, on the water: ./kraken.signs.ts.
//   the water    churning foam and bubbles round it, spray, drips, ink clouds that spread and fade.
//   words        the helm's caption "Kraken!" as it rises; the first time, Free build's tutorial hand over the arm
//                nearest her until her first hit; a ship held; its ink; its head up; driven off; "New: Kraken hide";
//                given up. Its health bar at the helm (./kraken.bar.ts), and a Missions row while it is up.
//
//   (F 23)       home waters: "It won't follow you into the harbour" as it gives up at the line, its arms sinking and its
//                head turning away from her before it goes under; "Open sea", "Safe waters" and, once, "Bigger fleets draw
//                krakens in open water" at the helm. The kraken spear: said by her own bar ("F Kraken spear (2)"); thrown, a
//                harpoon flies from her bow on its line in a low arc to its head (or where its head lies under), strikes
//                with a burst of spray and ink, and the kraken goes down at once, the line taut after it, then let go.
//                The first kraken with none aboard: "A kraken spear from the Shop drives one off at once".
//
// The balls her guns and her fleet fire at it are theirs to draw; a hit on it is drawn by its body (./flesh.ts keeps their
// splinters off flesh, and tells her aim where a ray meets it).

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { Fx, splashAt, splintersAt } from '@/life/lights/sea/acts/gun.show';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { appView } from '@/life/lights/view';
import { clamp01, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { addFoeBar } from '../bar/bar';
import { barOfKraken, krakenBar } from './kraken.bar';
import { stagedKraken } from './acting';
import { claimFlesh, type FleshHit } from './flesh';
import lines from './kraken.lines';
import { Body, type Doings } from './kraken.body';
import { bubbleMesh, dropMesh, headForm, inkMesh, spearMesh } from './kraken.meshes';
import { KrakenSigns } from './kraken.signs';
import { soundAt } from '../../sound/hooks';
import { ropeMesh } from '../duel/duel.show';
import kraken, { armStands, footOf, headUp, KRAKEN, type Arm, type Kraken, type KrakenNow, type KrakenTold } from './kraken.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** (Fighting 23) The key a spear is thrown with at the helm. */
const SPEAR_KEY = 'F';
/** Seconds the caption stands; puffs of ink at most. */
const SAY = 4;
const INKS = 18;

// ── state ──

interface State {
  stage: LifeStage;
  fx: Fx;
  m: number[];
  m2: number[];
  m3: number[];
  body: Body;
  signs: KrakenSigns;
  /** The churn's middle (between her and its head). */
  middle: { x: number; z: number; set: boolean };
  seenTold: WeakSet<KrakenTold>;
  bubble: number;
  bubbles: number;
  /** Seconds since a puff of ink last rose by itself. */
  inkIn: number;
  hand: { root: HTMLElement; hand: HTMLElement; say: HTMLElement } | null;
  hit: boolean;
  untodo: (() => void) | null;
  later: { in: number; text: string; ui: string; life: number }[];
  inks: { h: InstanceHandle; x: number; z: number; r: number; life: number; age: number; drift: number }[];
  idleInks: InstanceHandle[];
  /** The one health bar's source, taken back. */
  unbar: (() => void) | null;
  /** The helm's aim circle (hidden under its ink). */
  aimEl: HTMLElement | null;
  inked: boolean;
  kr: Kraken | null;
  /** Everything put away (nothing to draw till it is up again). */
  hidden: boolean;
  /** Its head is modelled already; seconds at the helm with none up. */
  ready: boolean;
  quiet: number;
  /** Scratch: a foot's footprint, a ray's hit. */
  foot: { dir: number; long: number };
  ray: FleshHit;
  /** (Fighting 23) The spear thrown and its line (made at the first throw), where it struck and when (signal seconds). */
  spear: SpearView | null;
}

interface SpearView {
  h: InstanceHandle;
  rope: InstanceHandle[];
  /** Where it was last drawn, the way it flew (for where it sticks), whether it struck, and seconds since. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  struck: boolean;
  since: number;
  /** Where it sticks in its head (its offset from the head's frame origin), and the head's last place. */
  off: { x: number; y: number; z: number };
  shown: boolean;
}

const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};

function hideAll(st: State): void {
  if (st.hidden) return;
  st.hidden = true;
  st.body.hide();
  st.signs.draw(null);
  st.middle.set = false;
}

/** A splash of the shared kind, a little smaller (its arms make many). */
const splash = (st: State, x: number, z: number, size: number): void => splashAt(st.fx, st.stage, x, z, size * 0.7);

/** A spray off its skin where a ball strikes: dark drops of its ink and pale water thrown out and falling into the sea. */
function spray(st: State, x: number, y: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + x, sp = 0.9 + (i % 3) * 0.5, up = 1.9 + (i % 2) * 1.1, r = 0.08 + (i % 3) * 0.035;
    const ink = i % 2 === 0;
    st.fx.play(ink ? 'kraken-drop' : 'bubble', ink ? dropMesh : bubbleMesh, 0.95, (t, m) => {
      const s = t * 0.95;
      place(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.2, y + up * s - 4.9 * s * s), z + Math.sin(a) * sp * s, 0, r, r, r, m);
    });
  }
}

/** A puff of ink spreading on the water and fading (a soft wash: its opacity is its handle's). */
function inkPuff(st: State, x: number, z: number, r: number, life: number, drift = 0.3): void {
  if (st.inks.length >= INKS) return;
  const h = st.idleInks.pop() ?? st.stage.spawnMesh(inkMesh(), HIDDEN);
  st.inks.push({ h, x, z, r, life, age: 0, drift });
}

/** What its body does to the sea, drawn by the show. */
function doings(st: State): Doings {
  return {
    splash: (x, z, size) => splash(st, x, z, size),
    ring: (x, z, r, grow, life) => void wakeRing(st.stage, x, z, r, grow, life),
    spray: (x, y, z, n) => spray(st, x, y, z, n),
    ink: (x, z, r, life, drift) => inkPuff(st, x, z, r, life, drift),
    drip: (x, y, z) =>
      st.fx.play('bubble', bubbleMesh, 0.7, (t, m) => {
        const s = t * 0.7, r = 0.06;
        place(x, Math.max(SEA_Y - 0.2, y - 6 * s * s), z, 0, r, r * 1.7, r, m);
      }),
    blow: (x, z) => soundAt(st.stage, 'kraken-blow', { x, z }),
    call: (x, z) => soundAt(st.stage, 'kraken-call', { x, z }),
  };
}

function drawInks(st: State, dt: number): void {
  let kept = 0;
  for (const p of st.inks) {
    p.age += dt;
    if (p.age >= p.life) {
      p.h.setMatrix(HIDDEN);
      st.idleInks.push(p.h);
      continue;
    }
    st.inks[kept++] = p;
    const t = p.age / p.life;
    const k = p.r * 0.75 * (0.35 + easeOut(t) * (1 + p.drift));
    p.h.setMatrix(place(p.x, SEA_Y + 0.04, p.z, p.x + t * p.drift, k, k * 0.3, k * (0.9 + 0.1 * Math.sin(p.x)), st.m));
    p.h.setParams(0.24 * Math.min(1, t * 6) * (1 - t) ** 1.6);
  }
  st.inks.length = kept;
}

/** The churn round the fight: bubbles and rings of foam, thick as it rises, steady after; puffs of its ink by themselves. */
function drawChurn(st: State, k: KrakenNow, her: { x: number; z: number }, dt: number): void {
  const ending = k.ending !== null;
  const mx = k.head.x * 0.5 + her.x * 0.5, mz = k.head.z * 0.5 + her.z * 0.5;
  const mid = st.middle;
  if (!mid.set) {
    [mid.x, mid.z, mid.set] = [mx, mz, true];
    for (let i = 0; i < 4; i++) inkPuff(st, her.x + Math.cos(i * 1.7 + k.n) * 3.5, her.z + Math.sin(i * 1.7 + k.n) * 3.5, 1.4, 3, 0.6);
  }
  mid.x += (mx - mid.x) * Math.min(1, dt * 0.8);
  mid.z += (mz - mid.z) * Math.min(1, dt * 0.8);
  // (Fighting 48) From nothing: it boils up and spreads.
  const grown = ending ? 1 : Math.min(1, 0.15 + k.t / 2.6), r = 7 * grown;
  st.bubble += dt;
  const every = k.t < KRAKEN.churn + 1 + (k.omen ?? 0) ? 0.05 / grown : ending ? 0.6 : 0.22;
  while (st.bubble > every) {
    st.bubble -= every;
    const n = st.bubbles++;
    const ang = n * 2.39996, rr = r * Math.sqrt((n * 0.618034) % 1);
    const x = mid.x + Math.cos(ang) * rr, z = mid.z + Math.sin(ang) * rr;
    const size = (0.08 + ((n * 7) % 5) * 0.025) * (0.4 + 0.6 * grown);
    st.fx.play('bubble', bubbleMesh, 0.9, (t, m) => {
      const s = t < 0.75 ? easeOut(t / 0.75) : 1 - (t - 0.75) / 0.25;
      place(x, SEA_Y - 0.02 + t * 0.12, z, 0, size * s, size * s * 0.85, size * s, m);
    });
    if (n % 4 === 0) wakeRing(st.stage, x, z, 0.3, 2.6, 1.4);
  }
  // Its ink rising by itself now and then, by one of its arms or its head.
  st.inkIn -= dt;
  if (st.inkIn <= 0 && !ending) {
    st.inkIn = 2.2 + hash(st.bubbles, k.n) * 2;
    const live = k.arms.filter((a) => armStands(a));
    const a = live[st.bubbles % Math.max(1, live.length)];
    const [x, z] = a ? [a.x, a.z] : [k.head.x, k.head.z];
    inkPuff(st, x + (hash(x, z) - 0.5) * 2, z + (hash(z, x) - 0.5) * 2, 1.3, 3.4, 0.8);
  }
}

/** Free build's tutorial hand over the arm nearest her, with its few words, the first time until her first hit. */
function drawHand(st: State, k: KrakenNow, kr: Kraken, her: { x: number; z: number }): void {
  const want = kr.won === 0 && !st.hit && k.ending === null;
  const view = appView();
  let near: Arm | null = null, nd = Infinity;
  if (want)
    for (const a of k.arms) {
      if (!armStands(a) || a.phase === 'rise') continue;
      const d = Math.hypot(a.x - her.x, a.z - her.z);
      if (d < nd) [near, nd] = [a, d];
    }
  if (!near || !view?.worldToScreen || typeof document === 'undefined') {
    if (st.hand) st.hand.root.hidden = true;
    return;
  }
  if (!st.hand) {
    // (The guide's own hand, Free build's tutorial glove: its drawing taken from the page, never drawn anew.)
    const glove = document.querySelector<HTMLElement>('[data-ui="tutor-hand"]')?.innerHTML;
    if (!glove) return;
    const layer = document.querySelector<HTMLElement>('[data-ui="sea"]') ?? document.body;
    const root = document.createElement('div');
    root.className = 'lc-tutor';
    root.dataset.ui = 'kraken-hand';
    const hand = document.createElement('div');
    hand.className = 'lc-tutor-hand';
    hand.innerHTML = glove;
    const say = document.createElement('div');
    say.className = 'lc-tutor-say';
    say.textContent = lines.line('kraken.hint');
    root.append(say, hand);
    layer.appendChild(root);
    st.hand = { root, hand, say };
  }
  st.hand.root.hidden = false;
  // (Its fingertip on the arm a little over its foot, where her circle goes: the hand bounces there.)
  const [sx, sy] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [near.x, SEA_Y + 0.8, near.z]);
  const size = 56;
  const host = st.hand.root.getBoundingClientRect();
  const x = sx - (host.left || 0), y = sy - (host.top || 0);
  st.hand.hand.style.transform = `translate(${Math.round(x - size * 0.475)}px, ${Math.round(y - size * 0.95)}px)`;
  const w = st.hand.say.offsetWidth || 120;
  // (Never off the side of a narrow screen.)
  const left = Math.max(8, Math.min((host.width || Infinity) - w - 8, x - w / 2));
  st.hand.say.style.transform = `translate(${Math.round(left)}px, ${Math.round(y - size - 34)}px)`;
}

/** The helm's caption (the top line), else the sea's said line. `steer`: a word to the hand at the helm: with nobody there (her crew fight on by themselves, Fighting 32) nothing is said. */
function caption(st: State, text: string, steer = false): void {
  if (steer && !seaOf(st.stage)?.voyage.helm) return;
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'kraken', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
}

function sayTold(st: State, kr: Kraken, k: KrakenNow | null): void {
  for (const tl of kr.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    switch (tl.what) {
      case 'up':
        caption(st, lines.line('kraken.up'));
        break;
      case 'head':
        sayAtSea({ ui: 'kraken', text: lines.line('kraken.head'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'won':
        // (Speared: its own caption says it.)
        if (!k?.speared) caption(st, lines.line('kraken.won'));
        break;
      // ── (Fighting 23) ──
      case 'shore':
        caption(st, lines.line('kraken.shore'));
        wakeRing(st.stage, tl.x, tl.z, 1.4, 3.6, 2.6);
        break;
      case 'narrow':
        caption(st, lines.line('kraken.narrow'));
        break;
      case 'open':
        sayAtSea({ ui: 'kraken-waters', text: lines.line('kraken.open'), x: 0, y: 0, z: 0, life: 3 }, st.stage);
        break;
      case 'safe':
        sayAtSea({ ui: 'kraken-waters', text: lines.line('kraken.safe'), x: 0, y: 0, z: 0, life: 3 }, st.stage);
        break;
      case 'fleet':
        st.later.push({ in: 3.2, text: lines.line('kraken.fleet'), ui: 'kraken-fleet', life: 6 });
        break;
      case 'nospear':
        sayAtSea({ ui: 'kraken-nospear', text: lines.line('kraken.nospear'), x: 0, y: 0, z: 0, life: 6 }, st.stage);
        break;
      case 'speared': {
        // The spear strikes: a burst of spray and its ink, the sea heaving round it; it goes down at once.
        caption(st, lines.line('kraken.speared'));
        const hv = st.body;
        const y = hv.shown ? hv.y + 0.8 * hv.scale : SEA_Y + 0.3;
        spray(st, tl.x, y, tl.z, 14);
        splash(st, tl.x, tl.z, 1.8);
        for (let i = 0; i < 3; i++) inkPuff(st, tl.x + Math.sin(i * 2.1 + 0.4) * 1.6, tl.z + Math.cos(i * 2.1 + 0.4) * 1.6, 2.2, 3.2, 0.7);
        wakeRing(st.stage, tl.x, tl.z, 1.6, 4.6, 3);
        wakeRing(st.stage, tl.x, tl.z, 0.8, 3, 2);
        break;
      }
      case 'hide':
        st.later.push({ in: 1.2, text: lines.line('kraken.hide'), ui: 'kraken-hide', life: 7 });
        break;
      case 'fled':
        sayAtSea({ ui: 'kraken', text: lines.line('kraken.fled'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'hit':
        st.hit = true;
        if (tl.part === -1) inkPuff(st, tl.x, tl.z, 1.7, 2.2, 0.6);
        break;
      case 'grab':
        caption(st, lines.line(tl.helm ? 'kraken.grab' : 'kraken.grabbed'));
        splash(st, tl.x, tl.z, 1.4);
        wakeRing(st.stage, tl.x, tl.z, 1.1, 3, 2);
        break;
      case 'squeeze':
        splintersAt(st.fx, tl.x, tl.z, 5, SEA_Y + 0.7);
        splash(st, tl.x, tl.z, 0.9);
        break;
      case 'loose':
        splash(st, tl.x, tl.z, 1.2);
        break;
      case 'ink': {
        // Spat at her: a jet of its ink from its maw, falling over her as a dark cloud on the water.
        caption(st, lines.line('kraken.ink'), true);
        const hv = st.body;
        const fx = hv.shown ? hv.x : tl.x, fz = hv.shown ? hv.z : tl.z, fy = hv.shown ? hv.y + 0.6 : SEA_Y + 1;
        for (let i = 0; i < 14; i++) {
          const u0 = i / 14, sp = (hash(i, tl.x) - 0.5) * 1.6, sq = (hash(tl.z, i) - 0.5) * 1.6, r = 0.12 + 0.06 * hash(i, 3);
          st.fx.play('kraken-drop', dropMesh, 0.75, (t, m) => {
            const s = clamp01(t * 1.2 - u0 * 0.25);
            const x = fx + (tl.x + sp - fx) * s, z = fz + (tl.z + sq - fz) * s;
            place(x, fy + (SEA_Y + 0.6 - fy) * s + 3.2 * s * (1 - s), z, 0, r, r, r, m);
          });
        }
        for (let i = 0; i < 3; i++) inkPuff(st, tl.x + Math.sin(i * 2.1) * 1.4, tl.z + Math.cos(i * 2.1) * 1.4, 2.6, KRAKEN.inked + 1, 0.5);
        break;
      }
      case 'bite':
        splintersAt(st.fx, tl.x, tl.z, 9, SEA_Y + 0.6);
        splash(st, tl.x, tl.z, 1.6);
        wakeRing(st.stage, tl.x, tl.z, 1.2, 3.4, 2.4);
        break;
      case 'blow': {
        // A ship of hers struck: her splinters fly, and the sea leaps where it fell.
        splash(st, tl.x, tl.z, 1.5);
        splintersAt(st.fx, tl.x, tl.z, 6, SEA_Y + 0.6);
        wakeRing(st.stage, tl.x, tl.z, 1, 3.4, 2.2);
        break;
      }
      case 'miss': {
        // (The arm that lands throws the sea up itself: ./kraken.body.ts.)
        wakeRing(st.stage, tl.x, tl.z, 1.1, 3.6, 2.4);
        break;
      }
      // ── (Fighting 28) its turn ──
      case 'half':
        // It goes under, all of it: the sea is still but for its shadow, going round her.
        soundAt(st.stage, 'kraken-blow', { x: tl.x, z: tl.z });
        splash(st, tl.x, tl.z, 2);
        wakeRing(st.stage, tl.x, tl.z, 2, 5, 3.4);
        break;
      case 'angry':
        caption(st, lines.line('kraken.angry'));
        break;
      case 'swept':
        wakeRing(st.stage, tl.x, tl.z, 1, 3.2, 2);
        break;
      default:
        break;
    }
  }
}

// ── (Fighting 23) the kraken spear ──

/** Its length (columns), its line's lengths, seconds the line stays taut after it strikes and is let go. */
/** (Lobbed high: thrown from her helm straight at it, a flat flight would be seen end on.) Its arc's height: `arc` a column of its flight, and `lift` more. */
const SPEAR_DRAWN = { long: 3.2, lengths: 12, rope: 2.6, taut: 1.1, slack: 0.9, arc: 0.32, lift: 1.6 } as const;

function spearView(st: State): SpearView {
  st.spear ??= {
    h: st.stage.spawnMesh(spearMesh(), HIDDEN),
    rope: Array.from({ length: SPEAR_DRAWN.lengths }, () => st.stage.spawnMesh(ropeMesh(), HIDDEN)),
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, struck: false, since: 0,
    off: { x: 0, y: 0, z: 0 },
    shown: false,
  };
  return st.spear;
}

function hideSpear(st: State): void {
  const v = st.spear;
  if (!v || !v.shown) return;
  v.shown = false;
  v.struck = false;
  v.h.setMatrix(HIDDEN);
  for (const r of v.rope) r.setMatrix(HIDDEN);
}

/** Its line from her bow `a` to its butt `c`, sagging by `sag` (never under the water), as the duel's grapnel lines. */
function drawSpearRope(st: State, v: SpearView, ax: number, ay: number, az: number, cx: number, cy: number, cz: number, sag: number): void {
  const n = SPEAR_DRAWN.lengths;
  let px = ax, py = ay, pz = az;
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n;
    const qx = ax + (cx - ax) * u, qz = az + (cz - az) * u, qy = Math.max(SEA_Y - 0.05, ay + (cy - ay) * u - sag * 4 * u * (1 - u));
    const dx = qx - px, dy = qy - py, dz = qz - pz;
    const flatLen = Math.hypot(dx, dz), len = Math.hypot(flatLen, dy);
    mulInto(st.m3, fly(px, py, pz, Math.atan2(dx, dz), Math.atan2(dy, flatLen || 1e-6), 0, 1, st.m), place(0, 0, 0, 0, SPEAR_DRAWN.rope, SPEAR_DRAWN.rope, Math.max(0.001, len), st.m2));
    v.rope[k]!.setMatrix(st.m3);
    [px, py, pz] = [qx, qy, qz];
  }
}

/**
 * The spear thrown: from her bow in a low arc to its head (or where its head lies under), its line paying out behind;
 * struck, it stays in its head as it goes down, the line taut after it a moment, then let go and sinking.
 */
function drawSpear(st: State, k: KrakenNow, her: { x: number; z: number; heading: number }, dt: number): void {
  const sp = k.spear;
  const [fx, fz] = directionOf(her.heading);
  const bx = her.x + fx * 0.9, by = SEA_Y + 0.85, bz = her.z + fz * 0.9;
  const hv = st.body;
  if (sp) {
    const v = spearView(st);
    v.shown = true;
    v.struck = false;
    const u = clamp01((k.t - sp.at) / Math.max(0.05, sp.lands - sp.at));
    const tx = sp.x1, tz = sp.z1;
    const ty = hv.shown && headUp(k.head) ? hv.y + 0.75 * hv.scale : SEA_Y + 0.15;
    const d = Math.hypot(tx - bx, tz - bz), arc = SPEAR_DRAWN.arc * d + SPEAR_DRAWN.lift;
    // Its point along the arc, and the way it flies (its point leads).
    const px = bx + (tx - bx) * u, pz = bz + (tz - bz) * u, py = by + (ty - by) * u + arc * 4 * u * (1 - u);
    const vy = ty - by + arc * 4 * (1 - 2 * u);
    v.yaw = Math.atan2(tx - bx, tz - bz);
    v.pitch = Math.atan2(vy, d || 1e-6);
    const cp = Math.cos(v.pitch), L = SPEAR_DRAWN.long;
    [v.x, v.y, v.z] = [px - Math.sin(v.yaw) * cp * L, py - Math.sin(v.pitch) * L, pz - Math.cos(v.yaw) * cp * L];
    v.h.setMatrix(fly(v.x, v.y, v.z, v.yaw, v.pitch, u * 2.4, L, st.m));
    drawSpearRope(st, v, bx, by, bz, v.x, v.y, v.z, 0.3 * (1 - u) + 0.08);
    // Where it will stick: its butt's place from the head's frame, as it arrives.
    [v.off.x, v.off.y, v.off.z] = [v.x - hv.x, v.y - hv.y, v.z - hv.z];
    return;
  }
  const v = st.spear;
  if (!v || !v.shown) return;
  if (!k.speared) return hideSpear(st);
  if (!v.struck) {
    v.struck = true;
    v.since = 0;
  }
  v.since += dt;
  // Stuck in its head as it goes down (where its head is drawn); its line taut after it, then let go and sinking.
  if (hv.shown) [v.x, v.y, v.z] = [hv.x + v.off.x, hv.y + v.off.y, hv.z + v.off.z];
  else v.y -= dt * 2.2;
  if (v.y < SEA_Y - SPEAR_DRAWN.long - 0.5 || v.since > SPEAR_DRAWN.taut + SPEAR_DRAWN.slack + 1.5) return hideSpear(st);
  v.h.setMatrix(fly(v.x, v.y, v.z, v.yaw, v.pitch + 0.25 * clamp01(v.since / 0.5), 0, SPEAR_DRAWN.long, st.m));
  const slack = clamp01((v.since - SPEAR_DRAWN.taut) / SPEAR_DRAWN.slack);
  if (slack >= 1) for (const r of v.rope) r.setMatrix(HIDDEN);
  else drawSpearRope(st, v, bx, by - slack * 0.9, bz, v.x, Math.max(SEA_Y - 0.05, v.y), v.z, 0.05 + slack * 1.4);
}

/** Her aim circle hidden under its ink (eased out and back by the page). */
function drawInked(st: State, inked: boolean): void {
  if (inked === st.inked) return;
  st.inked = inked;
  if (typeof document === 'undefined') return;
  if (!st.aimEl || !st.aimEl.isConnected) st.aimEl = document.querySelector<HTMLElement>('[data-ui="sea-aim"]');
  if (!st.aimEl) return;
  st.aimEl.style.transition = 'opacity 0.35s ease';
  st.aimEl.style.opacity = inked ? '0' : '';
}

export default defineSystem<State>({
  id: 'lights.fighting.kraken',
  order: 46,
  create: (ctx) => {
    const st: State = {
      stage: ctx.stage,
      fx: new Fx(ctx.stage),
      m: new Array<number>(16).fill(0),
      m2: new Array<number>(16).fill(0),
      m3: new Array<number>(16).fill(0),
      body: null as unknown as Body,
      signs: new KrakenSigns(ctx.stage),
      middle: { x: 0, z: 0, set: false },
      seenTold: new WeakSet(),
      bubble: 0,
      bubbles: 0,
      inkIn: 2,
      hand: null,
      hit: false,
      untodo: null,
      later: [],
      inks: [],
      idleInks: [],
      unbar: null,
      aimEl: null,
      inked: false,
      kr: null,
      hidden: false,
      ready: false,
      quiet: 0,
      foot: { dir: 0, long: 0 },
      ray: { x: 0, y: 0, z: 0, t: 0 },
      spear: null,
    };
    st.body = new Body(ctx.stage, doings(st));
    // (Fighting 24) The one health bar; by her own, the kraken spear while she may throw one (F, or a tap: Fighting 23).
    const bar = krakenBar();
    st.unbar = addFoeBar(ctx.stage, () => {
      const kr = st.kr;
      return barOfKraken(bar, kr?.now ?? null, lines.line('kraken.card'), lines.line('kraken.head-bar'), kr?.canSpear ? { key: SPEAR_KEY, word: lines.line('kraken.spear', { n: kr.spears }), run: () => void st.kr?.throwSpear() } : null);
    });
    return st;
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const kr = empire ? contentOf(empire, kraken) : null;
    st.kr = kr;
    st.fx.step(dt);
    drawInks(st, dt);
    if (st.later.length) {
      for (const l of st.later) l.in -= dt;
      for (const l of st.later) if (l.in <= 0) sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
      st.later = st.later.filter((x) => x.in > 0);
    }
    if (!kr) {
      hideAll(st);
      drawInked(st, false);
      return;
    }
    // (The page handle, for scripts and tests: `window.__lc.kraken`, its rules' api; `krakenAt(part)`, where an arm's
    // middle (its `i`) or its head (-1) is on the screen now.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.kraken !== kr) {
      lc.kraken = kr;
      lc.krakenAt = (part: number): readonly [number, number] | null => {
        const view = appView();
        if (!view?.worldToScreen) return null;
        const b = st.body, v = part >= 0 ? b.limbs[part] : null;
        const at: [number, number, number] | null = v ? [v.c.p[18]!, v.c.p[19]!, v.c.p[20]!] : part < 0 && b.shown ? [b.x, b.y + 0.7 * b.scale, b.z] : null;
        return at ? seenOnScreen(view as Parameters<typeof seenOnScreen>[0], at) : null;
      };
    }
    // The Missions row while it is up (the logbook's hook).
    st.untodo ??= addTodos(st.stage, () => (kr.now && kr.now.ending === null ? [{ id: 'kraken', text: lines.line('kraken.mission'), picture: 'cannon', at: { x: kr.now.head.x, z: kr.now.head.z }, hint: lines.line('kraken.hint') }] : []));
    // (Slice 06) Its film shows it: the kraken it is told of, and nothing said or aimed at till that is over.
    const film = stagedKraken(st.stage);
    if (film) {
      st.hidden = false;
      if (st.hand) st.hand.root.hidden = true;
      hideSpear(st);
      st.signs.draw(null);
      claimFlesh(st.stage, null);
      drawInked(st, false);
      st.body.step(film.k, film.her, signals.time.seconds, film.dt, film.act);
      film.made = st.body.whole;
      if (film.churns) drawChurn(st, film.k, film.her, film.dt);
      return;
    }
    const k = kr.now;
    sayTold(st, kr, k);
    const voyage = seaOf(st.stage)?.voyage;
    // (Its head is slow to model: made in a quiet moment at sea, long before one rises.)
    if (!k && !st.ready && voyage?.helm && (st.quiet += dt) > 4) {
      st.ready = true;
      headForm();
    }
    if (!k || !voyage) {
      hideAll(st);
      hideSpear(st);
      claimFlesh(st.stage, null);
      drawInked(st, false);
      if (st.hand) st.hand.root.hidden = true;
      st.hit = false;
      return;
    }
    const her = voyage.boat;
    const t = signals.time.seconds;
    st.hidden = false;
    st.body.step(k, her, t, dt);
    st.signs.draw(k);
    drawChurn(st, k, her, dt);
    drawHand(st, k, kr, her);
    drawSpear(st, k, her, dt);
    drawInked(st, kr.inked);
    claimFlesh(st.stage, fleshAt(st), fleshRay(st));
  },
  dispose(st) {
    st.body.release();
    st.signs.release();
    for (const h of [...st.idleInks, ...st.inks.map((p) => p.h)]) h.release();
    st.fx.release();
    if (st.spear) for (const h of [st.spear.h, ...st.spear.rope]) h.release();
    st.spear = null;
    st.hand?.root.remove();
    st.unbar?.();
    drawInked(st, false);
    st.untodo?.();
    claimFlesh(st.stage, null);
  },
});

// ── where a ball or her aim meets it ──

const fleshFns = new WeakMap<State, (x: number, z: number) => boolean>();
/** A ball falling at (x, z) strikes it: on an arm's footprint, or round its head. (Made once a drawing.) */
function fleshAt(st: State): (x: number, z: number) => boolean {
  let f = fleshFns.get(st);
  if (!f) {
    f = (x, z) => {
      const kk = st.kr?.now;
      if (!kk) return false;
      const h = kk.head;
      if (Math.hypot(x - h.x, z - h.z) <= KRAKEN.headR * kk.size + 0.6 && (headUp(h) || h.phase === 'sink' || h.phase === 'duck')) return true;
      for (const a of kk.arms) {
        if (!armStands(a) && a.phase !== 'beaten') continue;
        footOf(a, st.foot, kk.size);
        const fx = Math.sin(st.foot.dir), fz = Math.cos(st.foot.dir);
        const along = (x - a.x) * fx + (z - a.z) * fz, across = Math.abs((x - a.x) * fz - (z - a.z) * fx);
        if (along >= -1 && along <= st.foot.long + 1 && across <= KRAKEN.armR * kk.size + 1) return true;
      }
      return false;
    };
    fleshFns.set(st, f);
  }
  return f;
}

const rayFns = new WeakMap<State, NonNullable<Parameters<typeof claimFlesh>[2]>>();
/** Where a ray from the eye first meets an arm or its head as drawn. (Made once a drawing.) */
function fleshRay(st: State): NonNullable<Parameters<typeof claimFlesh>[2]> {
  let f = rayFns.get(st);
  if (!f) {
    f = (ox, oy, oz, dx, dy, dz, far, out) => {
      const k = st.kr?.now;
      return !!k && !k.ending && st.body.ray(k, ox, oy, oz, dx, dy, dz, far, out);
    };
    rayFns.set(st, f);
  }
  return f;
}
