// Her three planes (Fighting 48), each drawn by its parts, so that one hit in the air comes apart by them. Meshes only.
// Owner: Fighting.
//
//   glider    a slim wooden pod on one wheel, a long cream wing on struts over the flyer's head, red bands, blue tips
//   biplane   red, two cream wings with a gold sun, a brass engine with its cylinders showing, two guns on her nose
//   blimp     a great ribbed envelope in cream and teal with a red belt, red fins, a wooden boat slung under it, its lamps lit
//
// Frame: +Z her nose, the origin where she turns about; `stands` is how far her wheels lie under it.

import { rotationZ, scaling, compose, translation, rotationY, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { face } from '@/parts/actors/boats/hull';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { ball } from '@/parts/monuments/kit';
import { body, bomb, fin, flyer, LIVERY as L, onWing, propeller, wheel, wing, type Ring, type Wing } from './kit';

export type PlaneKind = 'glider' | 'biplane' | 'blimp';
export const PLANE_KINDS: readonly PlaneKind[] = ['glider', 'biplane', 'blimp'];

export interface PlanePart {
  id: string;
  /** Where it is thrown from when she comes apart, and how big it is. */
  mid: Vec3;
  size: number;
  draw(b: MeshBuilder): void;
}
export interface PlaneDrawing {
  /** Her wheels (or keel) lie this far under the origin; half her span, her nose and tail along her, her top. */
  stands: number;
  half: number;
  nose: number;
  tail: number;
  top: number;
  parts: readonly PlanePart[];
  /** Her propellers: where, how long, how many blades. */
  props: readonly { at: Vec3; r: number; blades: number }[];
  /** Where her bombs hang, in the order they go, and their size. */
  bombs: readonly Vec3[];
  bombSize: number;
  /** Her guns' muzzles. */
  guns: readonly Vec3[];
}
const lit = (b: MeshBuilder, fn: () => void): void => void b.with({ pattern: airborne(PATTERN.glow) }, fn);
/** Her canvas: it takes the day's light and the night's; only her lamps burn. */
const cloth = (fn: () => void): void => fn();
/** The canvas a lamp stands behind: the bay of a wing next to her body, her belly's cream. It glows by night, so she reads on dark sea. */
const lamplit = (b: MeshBuilder, on: boolean): void => void b.setPattern(airborne(on ? PATTERN.glow : PATTERN.none));
/** Small lamps along a wing's front edge, and one at its tip. */
const wingLamps = (b: MeshBuilder, w: Wing, s: 1 | -1, at: readonly number[]): void => lit(b, () => {
  b.setInk('knob').setColor(L.lamp);
  for (const u of at) { const c = onWing(w, s, u, 0.03, 0); ball(b, c[0], c[1], c[2] + 0.01, 0.036, 0.036, 7); }
  const t = onWing(w, s, 1, 0.45, 0);
  ball(b, t[0], t[1], t[2], 0.062, 0.062, 8);
});

// ── the glider ───────────────────────────────────────────────────────────
const G_WING: Wing = { half: 1.62, chord: 0.56, thick: 0.075, y: 0.6, z: 0.24, rise: 0.1, sweep: 0.05, round: 0.8 };
const G_BANDS = [L.cream, L.red, L.cream, L.cream, L.red, L.blue];
const gliderWing = (s: 1 | -1): PlanePart => ({
  id: s > 0 ? 'wing-r' : 'wing-l',
  mid: [s * 0.85, 0.62, 0],
  size: 1.6,
  draw(b) {
    cloth(() => wing(b, G_WING, s, 6, (i) => { lamplit(b, i === 0 || i === 3); b.setInk(`bay${i}`).setColor(G_BANDS[i]!); }));
    lamplit(b, false);
    b.setInk('strut').setColor(L.wood);
    for (const v of [0.12, 0.66]) tube(b, [[s * 0.13, -0.06, 0.2 - v * 0.42], onWing(G_WING, s, 0.52, v, -1)], 0.022, { seg: 5 });
    wingLamps(b, G_WING, s, [0.3, 0.55, 0.8]);
  },
});
const glider: PlaneDrawing = {
  stands: 0.37, half: 1.66, nose: 0.98, tail: -1.5, top: 0.78, props: [], guns: [], bombSize: 0.75,
  bombs: [[0, -0.2, -0.22], [0.2, -0.13, -0.12], [-0.2, -0.13, -0.12]],
  parts: [
    {
      id: 'pod', mid: [0, 0, 0.3], size: 1.2,
      draw(b) {
        const rings: Ring[] = [
          { z: -0.62, y: 0.06, w: 0.06, h: 0.07 }, { z: -0.4, y: 0.03, w: 0.12, h: 0.13 }, { z: -0.12, y: 0, w: 0.19, h: 0.19, square: 2.5 }, { z: 0.12, y: -0.01, w: 0.215, h: 0.2, square: 2.6 },
          { z: 0.42, y: -0.015, w: 0.21, h: 0.19, square: 2.5 }, { z: 0.68, y: -0.04, w: 0.16, h: 0.15 }, { z: 0.88, y: -0.07, w: 0.09, h: 0.085 }, { z: 0.96, y: -0.08, w: 0.01, h: 0.01 },
        ];
        body(b, rings, 14, (i, k) => {
          const nose = i >= 5, belly = k >= 8 && k <= 12;
          lamplit(b, belly && !nose);
          b.setInk(nose ? 'nose' : belly ? 'belly' : 'pod').setColor(nose ? L.red : belly ? L.cream : L.wood);
        }, (i, k) => (i === 3) && k >= 2 && k <= 4);
        lamplit(b, false);
        // Her cockpit's rim, its dark, the flyer in it.
        b.setInk('rim').setColor(L.dark);
        tube(b, [[-0.16, 0.12, 0.13], [0, 0.18, 0.1], [0.16, 0.12, 0.13], [0.17, 0.115, 0.4], [0, 0.17, 0.44], [-0.17, 0.115, 0.4], [-0.16, 0.12, 0.13]], 0.024, { seg: 5 });
        b.setInk('well').setColor(L.iron);
        face(b, [[-0.15, 0.06, 0.13], [0.15, 0.06, 0.13], [0.15, 0.06, 0.41], [-0.15, 0.06, 0.41]], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
        flyer(b, 0, 0.08, 0.25, 0.92);
        // The post her wing stands on.
        b.setInk('post').setColor(L.wood);
        for (const s of [1, -1]) tube(b, [[s * 0.1, 0.14, -0.06], [s * 0.06, 0.62, -0.1]], 0.026, { seg: 5 });
        // One wheel, a skid before it.
        wheel(b, 0, -0.24, 0.02, 0.13, 0.05, L.gold, 'wheel');
        b.setInk('skid').setColor(L.dark);
        tube(b, [[0, -0.2, 0.16], [0, -0.27, 0.34], [0, -0.25, 0.6], [0, -0.17, 0.78]], 0.026, { seg: 5 });
      },
    },
    gliderWing(1),
    gliderWing(-1),
    {
      id: 'tail', mid: [0, 0.15, -1.2], size: 0.9,
      draw(b) {
        b.setInk('boom').setColor(L.wood);
        tube(b, [[0, 0.06, -0.5], [0, 0.1, -1.36]], [0.055, 0.035], { seg: 7 });
        const w: Wing = { half: 0.56, chord: 0.32, thick: 0.03, y: 0.12, z: -1.08, round: 0.55 };
        for (const s of [1, -1] as const) cloth(() => wing(b, w, s, 2, (i) => void b.setInk(`plane${i}`).setColor(i ? L.red : L.cream)));
        cloth(() => {
          b.setInk('fin').setColor(L.red);
          fin(b, [[-1.06, 0.11], [-1.2, 0.42], [-1.33, 0.53], [-1.47, 0.5], [-1.52, 0.3], [-1.46, 0.06]], 0.018);
          b.setInk('fin-star').setColor(L.gold);
          for (const s of [1, -1]) b.at(compose(translation(s * 0.022, 0.3, -1.34), rotationZ((s * -Math.PI) / 2)), () => b.lathe([[0.075, 0], [0, 0.008]], { segments: 12 }));
        });
        lit(b, () => ball(b.setInk('lantern').setColor('#ff9a5c'), 0, 0.28, -1.54, 0.05, 0.055, 8));
      },
    },
  ],
};

// ── the biplane ──────────────────────────────────────────────────────────
const TOP: Wing = { half: 1.42, chord: 0.56, thick: 0.075, y: 0.56, z: 0.5, rise: 0.05, round: 0.74 };
const LOW: Wing = { half: 1.24, chord: 0.5, thick: 0.065, y: -0.13, z: 0.26, rise: 0.09, round: 0.74, from: 0.14 };
const TOP_BANDS = [L.cream, L.cream, L.cream, L.cream, L.red], LOW_BANDS = [L.cream, L.cream, L.cream, L.red];
/** A sun on her wing's top: a gold round, eight rays. */
const sunOn = (b: MeshBuilder, w: Wing, s: 1 | -1, u: number): void => {
  const c = onWing(w, s, u, 0.46, 1);
  b.at(translation(c[0], c[1] + 0.012, c[2]), () => {
    b.setInk('sun').setColor(L.gold);
    b.lathe([[0.105, 0], [0, 0.004]], { segments: 14 });
    for (let i = 0; i < 8; i++) b.at(rotationY((i / 8) * Math.PI * 2), () => face(b, [[-0.03, 0, 0.125], [0.03, 0, 0.125], [0, 0, 0.19]], [[0, 1, 0], [0, 1, 0], [0, 1, 0]]));
  });
};
const biWings = (s: 1 | -1): PlanePart => ({
  id: s > 0 ? 'wings-r' : 'wings-l',
  mid: [s * 0.8, 0.2, 0.15],
  size: 1.5,
  draw(b) {
    cloth(() => {
      wing(b, TOP, s, 5, (i) => { lamplit(b, i <= 1); b.setInk(`top${i}`).setColor(TOP_BANDS[i]!); });
      wing(b, LOW, s, 4, (i) => { lamplit(b, i <= 1); b.setInk(`low${i}`).setColor(LOW_BANDS[i]!); });
      lamplit(b, false);
      sunOn(b, TOP, s, 0.6);
    });
    wingLamps(b, TOP, s, [0.3, 0.55, 0.8]);
    b.setInk('strut').setColor(L.wood);
    for (const v of [0.14, 0.74]) tube(b, [onWing(LOW, s, 0.7, v, 1), onWing(TOP, s, 0.7, v, -1)], 0.026, { seg: 5 });
    for (const v of [0.14, 0.74]) tube(b, [[s * 0.15, 0.17, 0.34 - v * 0.45], onWing(TOP, s, 0.2, v, -1)], 0.022, { seg: 5 });
    b.setInk('wire').setColor(L.dark);
    tube(b, [onWing(LOW, s, 0.02, 0.4, 1), onWing(TOP, s, 0.69, 0.4, -1)], 0.008, { seg: 4 });
    tube(b, [onWing(TOP, s, 0.2, 0.4, -1), onWing(LOW, s, 0.69, 0.4, 1)], 0.008, { seg: 4 });
  },
});
const biplane: PlaneDrawing = {
  stands: 0.5, half: 1.44, nose: 0.98, tail: -1.42, top: 0.6, bombSize: 0.8,
  props: [{ at: [0, 0.02, 0.92], r: 0.46, blades: 2 }],
  bombs: [[0.42, -0.24, 0.02], [-0.42, -0.24, 0.02], [0.7, -0.22, 0.02], [-0.7, -0.22, 0.02]],
  guns: [[0.09, 0.27, 0.78], [-0.09, 0.27, 0.78]],
  parts: [
    {
      id: 'engine', mid: [0, 0.02, 0.72], size: 0.7,
      draw(b) {
        body(b, [{ z: 0.5, y: 0.02, w: 0.245, h: 0.245 }, { z: 0.56, y: 0.02, w: 0.285, h: 0.285 }, { z: 0.74, y: 0.02, w: 0.29, h: 0.29 }, { z: 0.82, y: 0.02, w: 0.25, h: 0.25 }], 18, () => void b.setInk('cowl').setColor(L.brass));
        b.setInk('mouth').setColor(L.iron);
        b.at(compose(translation(0, 0.02, 0.825), scaling(1, 1, 1)), () => {
          const n = 18, p = (k: number): Vec3 => [Math.cos((k / n) * Math.PI * 2) * 0.21, Math.sin((k / n) * Math.PI * 2) * 0.21, 0];
          for (let k = 0; k < n; k++) face(b, [[0, 0, 0], p(k), p(k + 1)], [[0, 0, 1], [0, 0, 1], [0, 0, 1]]);
        });
        b.setInk('cylinder').setColor(L.cream);
        for (let i = 0; i < 7; i++) b.at(compose(translation(0, 0.02, 0.84), rotationZ((i / 7) * Math.PI * 2)), () => tube(b, [[0, 0.07, 0], [0, 0.18, 0]], 0.03, { seg: 6, capEnd: true }));
        b.setInk('shaft').setColor(L.iron);
        tube(b, [[0, 0.02, 0.8], [0, 0.02, 0.94]], 0.03, { seg: 6 });
        b.setInk('pipe').setColor(L.dark);
        for (const s of [1, -1]) tube(b, [[s * 0.24, -0.09, 0.56], [s * 0.27, -0.12, 0.36], [s * 0.25, -0.12, 0.1]], 0.032, { seg: 6, capEnd: true });
      },
    },
    {
      id: 'body', mid: [0, 0, 0], size: 1.1,
      draw(b) {
        const rings: Ring[] = [
          { z: -0.72, y: 0.04, w: 0.12, h: 0.13, square: 2.6 }, { z: -0.42, y: 0.03, w: 0.17, h: 0.18, square: 2.8 }, { z: -0.2, y: 0.02, w: 0.2, h: 0.215, square: 2.8 }, { z: 0.08, y: 0.02, w: 0.22, h: 0.23, square: 2.8 },
          { z: 0.3, y: 0.02, w: 0.235, h: 0.24, square: 2.4 }, { z: 0.52, y: 0.02, w: 0.245, h: 0.245 },
        ];
        body(b, rings, 16, (i, k) => {
          const belly = k >= 10 && k <= 13;
          lamplit(b, belly || i === 0);
          b.setInk(belly ? 'belly' : i === 0 ? 'band' : 'body').setColor(belly || i === 0 ? L.cream : L.red);
        }, (i, k) => i === 2 && k >= 2 && k <= 5);
        lamplit(b, false);
        b.setInk('rim').setColor(L.dark);
        tube(b, [[-0.15, 0.19, -0.19], [0, 0.235, -0.22], [0.15, 0.19, -0.19], [0.17, 0.19, 0.07], [0, 0.25, 0.1], [-0.17, 0.19, 0.07], [-0.15, 0.19, -0.19]], 0.026, { seg: 5 });
        b.setInk('well').setColor(L.iron);
        face(b, [[-0.16, 0.12, -0.19], [0.16, 0.12, -0.19], [0.16, 0.12, 0.08], [-0.16, 0.12, 0.08]], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
        flyer(b, 0, 0.13, -0.08, 0.98, L.gold);
        // A pane of glass before the flyer, two guns over the engine.
        b.setInk('pane').setColor('#dcecf0');
        for (const n of [1, -1]) face(b, [[-0.13, 0.24, 0.13], [0.13, 0.24, 0.13], [0.1, 0.38, 0.08], [-0.1, 0.38, 0.08]], [[0, 0.3, n], [0, 0.3, n], [0, 0.3, n], [0, 0.3, n]]);
        b.setInk('guns').setColor(L.iron);
        for (const s of [1, -1]) {
          tube(b, [[s * 0.09, 0.27, 0.2], [s * 0.09, 0.27, 0.5]], 0.036, { seg: 6, capStart: true, capEnd: true });
          tube(b, [[s * 0.09, 0.27, 0.5], [s * 0.09, 0.27, 0.78]], 0.021, { seg: 6, capEnd: true });
        }
        // Her wheels on their struts.
        b.setInk('gear').setColor(L.wood);
        for (const s of [1, -1]) for (const z of [0.42, 0.14]) tube(b, [[s * 0.16, -0.16, z], [s * 0.29, -0.35, 0.3]], 0.026, { seg: 5 });
        tube(b, [[-0.36, -0.35, 0.3], [0.36, -0.35, 0.3]], 0.022, { seg: 5 });
        for (const s of [1, -1]) wheel(b, s * 0.36, -0.35, 0.3, 0.15, 0.05, L.gold, 'wheel');
      },
    },
    biWings(1),
    biWings(-1),
    {
      id: 'tail', mid: [0, 0.12, -1.1], size: 0.9,
      draw(b) {
        body(b, [{ z: -1.36, y: 0.08, w: 0.025, h: 0.05 }, { z: -1.05, y: 0.06, w: 0.07, h: 0.085 }, { z: -0.72, y: 0.04, w: 0.12, h: 0.13, square: 2.6 }], 12, () => void b.setInk('cone').setColor(L.red));
        const w: Wing = { half: 0.56, chord: 0.36, thick: 0.03, y: 0.1, z: -1.0, round: 0.5 };
        cloth(() => {
          for (const s of [1, -1] as const) wing(b, w, s, 2, (i) => void b.setInk(`plane${i}`).setColor(i ? L.red : L.cream));
          b.setInk('fin').setColor(L.cream);
          fin(b, [[-1.0, 0.11], [-1.14, 0.38], [-1.24, 0.44], [-1.24, 0.09]], 0.02);
          b.setInk('rudder').setColor(L.blue);
          fin(b, [[-1.24, 0.44], [-1.36, 0.45], [-1.46, 0.34], [-1.46, 0.12], [-1.38, 0.02], [-1.24, 0.04]], 0.022);
        });
        lit(b, () => ball(b.setInk('lantern').setColor('#ff9a5c'), 0, 0.2, -1.49, 0.05, 0.055, 8));
        b.setInk('skid').setColor(L.wood);
        tube(b, [[0, 0.0, -1.18], [0, -0.13, -1.34]], 0.024, { seg: 5, capEnd: true });
      },
    },
  ],
};

// ── the blimp ────────────────────────────────────────────────────────────
const UP = 1.42, LONG = 2.35, WIDE = 0.92;
/** Her envelope's breadth at `t`, tail (0) to nose (1). */
const round = (t: number): number => WIDE * Math.max(0, 1 - Math.abs((t - 0.56) / (t > 0.56 ? 0.44 : 0.56)) ** (t > 0.56 ? 2.1 : 2.25)) ** 0.56;
const bags: readonly number[] = [0, 0.02, 0.06, 0.13, 0.22, 0.32, 0.43, 0.53, 0.63, 0.73, 0.82, 0.9, 0.955, 0.985, 1];
const SEG = 24;
const envelope = (from: number, to: number, id: string): PlanePart => ({
  id, mid: [0, UP, LONG * ((bags[from]! + bags[to]!) - 1)], size: 1.9,
  draw(b) {
    const rings = bags.slice(from, to + 1).map((t): Ring => ({ z: LONG * (t * 2 - 1), y: UP, w: round(t) + 0.004, h: round(t) * 0.96 + 0.004 }));
    cloth(() =>
      body(b, rings, SEG, (i, k) => {
        const n = from + i, gore = Math.floor(((k + 1) % SEG) / 3) % 2, belt = n === 6 || n === 7;
        const nose = n >= 12, end = n <= 1;
        b.setInk(nose ? 'nose' : end ? 'end' : belt ? 'belt' : `gore${Math.floor(((k + 1) % SEG) / 3)}`).setColor(nose ? L.gold : end ? L.red : belt ? L.red : gore ? L.cream : L.teal).setPattern(airborne(nose || (gore && !belt && !end) ? PATTERN.glow : PATTERN.none));
      }),
    );
  },
});
const blimpFin = (i: number): PlanePart => {
  const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
  return {
    id: `fin${i}`, mid: [-Math.sin(a) * 0.9, UP + Math.cos(a) * 0.9, -LONG * 0.8], size: 0.9,
    draw(b) {
      b.at(compose(translation(0, UP, 0), rotationZ(a)), () => cloth(() => {
        b.setInk(`fin${i}`).setColor(L.red);
        fin(b, [[-1.12, 0.62], [-1.66, 1.12], [-1.92, 1.2], [-2.08, 1.12], [-2.08, 0.42], [-1.9, 0.36]], 0.03);
        b.setInk(`rudder${i}`).setColor(L.cream);
        fin(b, [[-2.08, 1.12], [-2.28, 1.04], [-2.36, 0.86], [-2.3, 0.44], [-2.08, 0.42]], 0.032);
      }));
    },
  };
};
const blimp: PlaneDrawing = {
  stands: 0.42, half: 0.96, nose: LONG, tail: -LONG, top: UP + WIDE, bombSize: 1, guns: [],
  props: [{ at: [0.62, 0.02, -0.42], r: 0.32, blades: 3 }, { at: [-0.62, 0.02, -0.42], r: 0.32, blades: 3 }],
  bombs: [0.42, 0.16, -0.1, -0.36].flatMap((z): Vec3[] => [[0.13, -0.4, z], [-0.13, -0.4, z]]),
  parts: [
    envelope(0, 5, 'bag-aft'),
    envelope(5, 9, 'bag'),
    envelope(9, bags.length - 1, 'bag-fore'),
    ...[0, 1, 2, 3].map(blimpFin),
    {
      id: 'boat', mid: [0, 0, 0.1], size: 1.4,
      draw(b) {
        // The boat slung under her: a wooden hull, a cabin of lit windows, a red roof.
        body(b, [{ z: -0.84, y: -0.05, w: 0.14, h: 0.13, square: 3 }, { z: -0.6, y: -0.09, w: 0.25, h: 0.2, square: 3 }, { z: 0, y: -0.11, w: 0.3, h: 0.23, square: 3 }, { z: 0.55, y: -0.1, w: 0.27, h: 0.21, square: 2.8 }, { z: 0.85, y: -0.05, w: 0.15, h: 0.14 }, { z: 0.98, y: -0.01, w: 0.02, h: 0.05 }], 14, (_, k) => {
          const top = k >= 1 && k <= 5;
          b.setInk(top ? 'deck' : 'hull').setColor(top ? '#dcb079' : L.wood);
        });
        b.setInk('wale').setColor(L.gold);
        for (const s of [1, -1]) tube(b, [[s * 0.15, 0.02, -0.84], [s * 0.265, 0.0, -0.58], [s * 0.315, -0.01, 0], [s * 0.285, 0.0, 0.55], [s * 0.15, 0.05, 0.86], [0, 0.06, 1]], 0.026, { seg: 5 });
        b.setInk('cabin').setColor(L.cream);
        b.box([-0.2, 0.05, -0.5], [0.2, 0.36, 0.34], { skip: ['bottom'] });
        lit(b, () => {
          b.setInk('window').setColor(L.lamp);
          for (const s of [1, -1]) for (const z of [-0.33, -0.08, 0.17]) b.boxAt([s * 0.202, 0.14, z], [0.012, 0.14, 0.15]);
          b.boxAt([0, 0.14, 0.342], [0.28, 0.14, 0.012]);
        });
        b.setInk('roof').setColor(L.red);
        b.box([-0.24, 0.36, -0.55], [0.24, 0.41, 0.42]);
        flyer(b, 0, 0.12, 0.58, 0.88);
        // The rails her bombs hang on, two iron runners to stand on.
        b.setInk('rail').setColor(L.iron);
        for (const s of [1, -1]) {
          tube(b, [[s * 0.13, -0.31, -0.48], [s * 0.13, -0.31, 0.54]], 0.02, { seg: 5 });
          tube(b, [[s * 0.27, -0.24, -0.45], [s * 0.3, -0.4, -0.5], [s * 0.3, -0.4, 0.5], [s * 0.27, -0.24, 0.45]], 0.022, { seg: 5 });
        }
        // An engine out on either side.
        for (const s of [1, -1]) {
          b.setInk('arm').setColor(L.wood);
          tube(b, [[s * 0.2, 0.2, -0.22], [s * 0.62, 0.02, -0.24]], 0.03, { seg: 5 });
          tube(b, [[s * 0.28, -0.08, -0.22], [s * 0.62, 0.02, -0.24]], 0.024, { seg: 5 });
          b.at(translation(s * 0.62, 0.02, 0), () => body(b, [{ z: -0.42, y: 0, w: 0.05, h: 0.05 }, { z: -0.36, y: 0, w: 0.1, h: 0.1 }, { z: -0.12, y: 0, w: 0.115, h: 0.115 }, { z: 0, y: 0, w: 0.04, h: 0.04 }], 10, () => void b.setInk('motor').setColor(L.brass)));
        }
        // The lines she hangs by.
        b.setInk('line').setColor(L.dark);
        for (const s of [1, -1]) for (const [z, to] of [[0.78, 1.15], [0.36, 0.6], [-0.1, -0.1], [-0.5, -0.8], [-0.78, -1.25]] as const) {
          const t = (to / LONG + 1) / 2, r = round(t);
          tube(b, [[s * 0.26, 0, z], [s * r * 0.62, UP - r * 0.96 * 0.76, to]], 0.011, { seg: 4 });
        }
        lit(b, () => {
          b.setInk('lantern').setColor('#ff9a5c');
          for (const z of [1.02, -0.9]) ball(b, 0, -0.09, z, 0.075, 0.085, 9);
        });
      },
    },
  ],
};

export const PLANES: Readonly<Record<PlaneKind, PlaneDrawing>> = { glider, biplane, blimp };

const build = (kind: PlaneKind, name: string, draw: (b: MeshBuilder) => void): MeshData => cached(`plane-${kind}-${name}`, () => {
  const b = new MeshBuilder({ ink: `plane-${kind}` });
  b.setPattern(airborne(PATTERN.none));
  draw(b);
  return b.build();
});
/** All of her but what moves: her propellers and her bombs. */
export const planeMesh = (kind: PlaneKind): MeshData => build(kind, 'whole', (b) => {
  for (const p of PLANES[kind].parts) p.draw(b);
});
/** One part of her, about its own middle. */
export const partMesh = (kind: PlaneKind, i: number): MeshData => build(kind, `part${i}`, (b) => {
  const p = PLANES[kind].parts[i]!;
  b.at(translation(-p.mid[0], -p.mid[1], -p.mid[2]), () => p.draw(b));
});
export const propMesh = (kind: PlaneKind): MeshData => build(kind, 'prop', (b) => {
  const p = PLANES[kind].props[0];
  if (p) propeller(b, p.r, p.blades);
});
export const planeBombMesh = (): MeshData => build('biplane', 'bomb', (b) => bomb(b, 0, 0, 0, 1));
