// What the treasure maps lead to, as she wears it (Sea 42): each a thing of its own on the ship she steers. Owner: Sea.
// In half beams of her hull: +Z toward her bow, +Y up, its foot at the origin, as every piece of her dress is
// (../../ships/dress.ts, which stands them on her: `WORN_AT` says where). Her two cloths are in her own sails' drawing
// (../meshes.ts, src/parts/actors/ships/empire/cloth.ts): here is only a length of each to hold up as it is found.
//
//   colours    the old captain's colours: a great swallowtail flag, blue with a gold sun, on a staff at her stern
//   fireflies  a big glass jar of fireflies hung from a crook on her quarter: it glows by night
//   parrot     a parrot, scarlet, blue and yellow, on a perch at her side
//   goldgun    a small golden cannon on a red carriage in her bows
//   goldhead   a golden mermaid's kin: a leaping dolphin, gilt, for her figurehead
//   fishbowl   a round bowl from the Upside-Down City, its water at the top, its one orange fish swimming upside down
//   kite       a star kite with a long tail, flown from her stern, up off her quarter

import { compose, rotationX, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { fly } from '@/life/motion/pose';
import { lump, tube } from '@/parts/ground/kit';
import { GHOST_CLOTH, STRIPE_CLOTH } from '@/parts/actors/ships/empire/canvas';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { fin } from '../life/sealife.meshes';
import { GOLD, GOLD_DEEP } from './inks';
import { isCloth, type Keepsake } from './maps';

/** Where each stands on her: its station (0 stern, 1 bow), its side (+1 starboard) or how far off her middle, on her deck or her rail, its size. */
export const WORN_AT: Readonly<Partial<Record<Keepsake, { t: number; side: number; size: number; deck?: boolean; dx?: number }>>> = {
  colours: { t: 0.02, side: 0, size: 1.15 },
  fireflies: { t: 0.16, side: -1, size: 0.95 },
  parrot: { t: 0.24, side: 1, size: 1 },
  goldgun: { t: 0.84, side: 0, size: 1, deck: true },
  goldhead: { t: 1, side: 0, size: 0.95 },
  fishbowl: { t: 0.3, side: 0, size: 0.8, deck: true, dx: -0.36 },
  kite: { t: 0.06, side: 0, size: 1, dx: 0.3 },
};

const WOOD = RAMPS.wood[5]!, DARK = '#4a423b', NAVY = '#4d7bd0', SCARLET = '#dd4436';

/** A cloth sheet hung along −Z from a staff: `edge(u)` its top and foot at u (0 the staff, 1 the fly), both faces, swaying more toward the fly. */
function flown(b: MeshBuilder, n: number, long: number, edge: (u: number) => [number, number], wave: (u: number) => number, from = 0): void {
  for (let i = 0; i < n; i++) {
    const u0 = from + ((1 - from) * i) / n, u1 = from + ((1 - from) * (i + 1)) / n;
    const [t0, f0] = edge(u0), [t1, f1] = edge(u1);
    const p: Vec3[] = [[wave(u0), t0, -u0 * long], [wave(u0), f0, -u0 * long], [wave(u1), f1, -u1 * long], [wave(u1), t1, -u1 * long]];
    b.quad(p[0]!, p[1]!, p[2]!, p[3]!);
    b.quad(p[3]!, p[2]!, p[1]!, p[0]!);
  }
}

function colours(b: MeshBuilder): void {
  b.setPattern(PATTERN.none).setColor(WOOD).setInk('staff');
  // The staff raked aft off her taffrail, a gold ball at its head.
  b.at(rotationX(-0.16), () => {
    tube(b, [[0, -0.2, 0], [0, 3, 0]], [0.07, 0.05], { seg: 7, capEnd: true });
    b.setColor(GOLD).setInk('ball');
    lump(b, 0, 3.08, 0, 0.12, 0.12, 0.12, { seg: 10, rings: 6 });
    const wave = (u: number): number => 0.16 * Math.sin(u * 5.2) * (0.3 + u), long = 2.5;
    const sway = (_x: number, _y: number, z: number): number => 0.35 * Math.min(1, -z / long);
    // (It hangs out over the water to one side, so from the helm's high eye its face is seen and not its edge.)
    const out = 0.75;
    b.at([1, 0, 0, 0, -out, 1, 0, 0, 0, 0, 1, 0, 2.9 * out, 0, 0, 1], () => b.with({ sway, pattern: airborne(PATTERN.none) }, () => {
      b.setColor(NAVY).setInk('flag');
      flown(b, 8, long * 0.66, (u) => [2.88 - 0.1 * u, 1.38 + 0.02 * u], (u) => wave(u * 0.66));
      // The swallowtail: two points past the body.
      for (const [t, f, tip] of [[2.78, 2.09, 2.5], [2.09, 1.4, 1.72]] as const) {
        const z0 = -long * 0.66, w0 = wave(0.66), w1 = wave(1);
        const a: Vec3 = [w0, t, z0], c: Vec3 = [w0, f, z0], d: Vec3 = [w1, tip, -long];
        b.tri(a, c, d);
        b.tri(d, c, a);
      }
      // A cream edge along its head and foot, and the gold sun in its middle, on both faces.
      b.setColor('#f3ead6').setInk('edge');
      for (const s of [1, -1]) {
        flown(b, 8, long * 0.66, (u) => [2.9 - 0.1 * u, 2.76 - 0.1 * u], (u) => wave(u * 0.66) + s * 0.012);
        flown(b, 8, long * 0.66, (u) => [1.5 + 0.02 * u, 1.36 + 0.02 * u], (u) => wave(u * 0.66) + s * 0.012);
      }
      b.setColor(GOLD).setInk('sun');
      const cz = -0.82, cy = 2.12;
      for (const s of [1, -1]) {
        const at = (r: number, a: number): Vec3 => {
          const z = cz + Math.cos(a) * r;
          return [wave(-z / long) + s * 0.03, cy + Math.sin(a) * r, z];
        };
        const star: Vec3[] = [];
        for (let i = 0; i < 24; i++) star.push(at(i % 2 ? 0.3 : 0.5, (i / 24) * Math.PI * 2));
        for (let i = 0; i < 24; i++) {
          const c = at(0, 0), p = star[i]!, q = star[(i + 1) % 24]!;
          if (s > 0) b.tri(c, q, p);
          else b.tri(c, p, q);
        }
      }
    }));
  });
}

function fireflies(b: MeshBuilder): void {
  // The crook: up off her rail and out over the water.
  b.setPattern(PATTERN.none).setColor(DARK).setInk('crook');
  tube(b, [[0, -0.3, 0], [0, 1.25, 0], [-0.1, 1.62, 0], [-0.36, 1.78, 0], [-0.62, 1.66, 0], [-0.66, 1.48, 0]], [0.06, 0.055, 0.05, 0.045, 0.04, 0.03], { seg: 7, capEnd: true });
  b.at(translation(-0.66, 0.66, 0), () => {
    b.setColor(DARK).setInk('cap');
    b.lathe([[0, 0.8], [0.08, 0.79], [0.1, 0.72], [0.24, 0.68], [0.24, 0.58]], { segments: 14 });
    b.setPattern(PATTERN.glow).setColor('#d8f58a').setInk('jar');
    b.lathe([[0.2, 0], [0.32, 0.08], [0.36, 0.3], [0.32, 0.5], [0.22, 0.6]], { segments: 16, capBottom: true, capTop: true });
    // The fireflies themselves, brighter, standing proud of the glass.
    b.setColor('#fffbd0').setInk('flies');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, y = 0.12 + 0.4 * ((i * 0.37) % 1);
      lump(b, Math.cos(a) * 0.35, y, Math.sin(a) * 0.35, 0.045, 0.045, 0.045, { seg: 7, rings: 4 });
    }
    b.setPattern(PATTERN.none).setColor(DARK).setInk('foot');
    b.lathe([[0.22, -0.06], [0.22, 0.02]], { segments: 14, capBottom: true });
  });
}

function parrot(b: MeshBuilder): void {
  b.setPattern(PATTERN.none).setColor(WOOD).setInk('perch');
  tube(b, [[0, -0.25, 0], [0, 0.72, 0]], 0.06, { seg: 7 });
  tube(b, [[0, 0.72, -0.34], [0, 0.72, 0.34]], 0.055, { seg: 7, capStart: true, capEnd: true });
  // Sitting along the perch looking ahead, its long tail hanging behind.
  b.at(compose(translation(0, 0.8, 0), rotationX(-0.32)), () => {
    b.setColor(SCARLET).setInk('body');
    lump(b, 0, 0.36, 0, 0.23, 0.36, 0.25, { seg: 14, rings: 9 });
    lump(b, 0, 0.8, 0.07, 0.21, 0.21, 0.22, { seg: 14, rings: 9 });
    b.setColor('#fdf3df').setInk('cheek');
    for (const s of [1, -1]) lump(b, s * 0.125, 0.8, 0.17, 0.09, 0.1, 0.09, { seg: 10, rings: 6 });
    b.setColor(PALETTE.ink).setInk('eye');
    for (const s of [1, -1]) lump(b, s * 0.195, 0.83, 0.19, 0.032, 0.036, 0.032, { seg: 7, rings: 4 });
    // The hooked bill.
    b.setColor('#4a423b').setInk('bill');
    tube(b, [[0, 0.84, 0.24], [0, 0.83, 0.38], [0, 0.72, 0.43], [0, 0.65, 0.39]], [0.09, 0.085, 0.05, 0.015], { seg: 9 });
    // Wings folded: yellow shoulders, blue flights to the tail.
    for (const s of [1, -1]) {
      b.setColor('#ffc93f').setInk(`shoulder-${s}`);
      lump(b, s * 0.2, 0.46, -0.02, 0.09, 0.17, 0.18, { seg: 10, rings: 6 });
      b.setColor('#2f6fc9').setInk(`flights-${s}`);
      lump(b, s * 0.17, 0.2, -0.12, 0.08, 0.3, 0.15, { seg: 10, rings: 6 });
    }
    b.setInk('tail');
    for (const [x, l, c] of [[0, 1.05, SCARLET], [0.07, 0.86, '#2f6fc9'], [-0.07, 0.86, '#2f6fc9']] as const) {
      b.setColor(c);
      tube(b, [[x, 0.12, -0.14], [x * 1.3, -l * 0.45, -0.22], [x * 1.5, -l * 0.85, -0.2]], [0.06, 0.055, 0.02], { seg: 6 });
    }
  });
}

function goldgun(b: MeshBuilder): void {
  // The carriage: red cheeks, four small wheels.
  b.setPattern(PATTERN.none).setColor('#b43f35').setInk('carriage');
  for (const s of [1, -1]) {
    b.boxAt([s * 0.21, 0.1, 0], [0.09, 0.3, 0.86]);
    b.boxAt([s * 0.21, 0.4, 0.14], [0.09, 0.14, 0.42]);
  }
  b.boxAt([0, 0.12, 0], [0.36, 0.12, 0.7]);
  b.setColor(GOLD_DEEP).setInk('wheels');
  for (const s of [1, -1]) for (const z of [0.3, -0.3]) b.at(compose(translation(s * 0.26, 0.13, z), rotationZ(-s * (Math.PI / 2))), () => b.lathe([[0.13, 0], [0.13, 0.08]], { segments: 12, capTop: true, capBottom: true }));
  // The barrel, cocked up: all gold, its rings a shade deeper.
  b.at(compose(translation(0, 0.6, -0.36), rotationX(Math.PI / 2 - 0.24)), () => {
    b.setColor(GOLD).setInk('barrel');
    b.lathe([[0, -0.14], [0.07, -0.1], [0.06, -0.03], [0.19, 0], [0.21, 0.1], [0.17, 0.5], [0.135, 1.05], [0.18, 1.14], [0.18, 1.26], [0.1, 1.26]], { segments: 16 });
    b.setColor(PALETTE.ink).setInk('bore');
    b.lathe([[0.1, 1.262], [0, 1.262]], { segments: 14 });
    b.setColor(GOLD_DEEP).setInk('rings');
    for (const [y, r] of [[0.1, 0.225], [0.5, 0.19], [0.86, 0.165]] as const) b.lathe([[r - 0.03, y - 0.03], [r, y - 0.02], [r, y + 0.02], [r - 0.03, y + 0.03]], { segments: 16 });
  });
}

function goldhead(b: MeshBuilder): void {
  // A scroll of gilt waves at her stem, and out of it the dolphin leaping up and ahead.
  b.setPattern(PATTERN.none).setColor(GOLD_DEEP).setInk('scroll');
  for (const s of [1, -1]) {
    tube(b, [[s * 0.1, -0.28, 0.12], [s * 0.36, -0.22, -0.2], [s * 0.58, -0.14, -0.62], [s * 0.7, 0.02, -0.95]], [0.12, 0.1, 0.08, 0.04], { seg: 8 });
    lump(b, s * 0.71, 0.04, -0.98, 0.1, 0.1, 0.1, { seg: 10, rings: 6 });
    lump(b, s * 0.2, -0.12, 0.2, 0.2, 0.15, 0.24, { seg: 10, rings: 6 });
  }
  b.setColor(GOLD).setInk('dolphin');
  const spine: Vec3[] = [[0, -0.2, 0.05], [0, 0.18, 0.02], [0, 0.6, 0.14], [0, 1.0, 0.42], [0, 1.24, 0.82], [0, 1.27, 1.12], [0, 1.2, 1.32]];
  tube(b, spine, [0.1, 0.17, 0.27, 0.33, 0.28, 0.17, 0.09], { seg: 14, capEnd: true });
  lump(b, 0, 1.17, 1.44, 0.08, 0.055, 0.2, { seg: 10, rings: 6 });
  b.setColor(GOLD_DEEP).setInk('fins');
  fin(b, [[0, 1.02, 0.12], [0, 1.42, -0.12], [0, 1.28, 0.34]], GOLD_DEEP);
  for (const s of [1, -1]) fin(b, [[s * 0.24, 0.98, 0.66], [s * 0.72, 0.76, 0.42], [s * 0.26, 0.82, 0.44]], GOLD_DEEP);
  b.setColor(PALETTE.ink).setInk('eye');
  for (const s of [1, -1]) lump(b, s * 0.165, 1.3, 1.1, 0.034, 0.034, 0.034, { seg: 7, rings: 4 });
}

function fishbowl(b: MeshBuilder): void {
  b.setPattern(PATTERN.none).setColor(WOOD).setInk('stand');
  b.lathe([[0.4, 0], [0.42, 0.06], [0.24, 0.14], [0.24, 0.2], [0.36, 0.26]], { segments: 14, capBottom: true });
  // The water, hanging in the top of the bowl; clear air under it.
  b.setColor('#dff0f7').setInk('air');
  b.at(translation(0, 0.84, 0), () => {
    const R = 0.62, cut = -0.06;
    const prof = (a0: number, a1: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [Math.cos(a0 + ((a1 - a0) * i) / n) * R, Math.sin(a0 + ((a1 - a0) * i) / n) * R]);
    b.lathe(prof(-1.35, cut, 6), { segments: 20 });
    b.setColor('#6fb9e6').setInk('water');
    b.lathe([...prof(cut, 1.1, 7), [0, R * 0.9]], { segments: 20 });
    b.setColor('#f4fbff').setInk('rim');
    b.lathe([[0.62, -0.075], [0.65, -0.05], [0.62, -0.025]], { segments: 20 });
    // The fish, on its back, against the glass on both sides of her.
    for (const s of [1, -1])
      b.at(fly(s * 0.58, 0.16, 0, 0, 0, 0, 1), () => {
        b.setColor('#ff8a2b').setInk('fish');
        lump(b, 0, 0, 0.03, 0.07, 0.13, 0.21, { seg: 10, rings: 7 });
        fin(b, [[s * 0.02, 0, -0.12], [s * 0.02, 0.16, -0.33], [s * 0.02, -0.14, -0.32]], '#ff8a2b');
        fin(b, [[s * 0.03, -0.1, 0.08], [s * 0.03, -0.22, -0.04], [s * 0.03, -0.09, -0.07]], '#ffb057');
        b.setColor(PALETTE.ink).setInk('eye');
        lump(b, s * 0.06, -0.03, 0.14, 0.02, 0.026, 0.026, { seg: 6, rings: 4 });
      });
  });
}

/** Up off her quarter, out over the water to starboard: never before the helm's eye. */
const KITE: Vec3 = [3.1, 5.2, 0.4];
function kite(b: MeshBuilder): void {
  const line = (t: number): Vec3 => [KITE[0] * t, KITE[1] * t ** 1.25, KITE[2] * t];
  const air = airborne(PATTERN.none);
  b.setPattern(PATTERN.none).setColor(WOOD).setInk('reel');
  lump(b, 0, 0.08, 0, 0.12, 0.12, 0.12, { seg: 8, rings: 5 });
  b.with({ pattern: air, color: '#f3ead6', ink: 'string', sway: (_x, y) => 0.1 * Math.max(0, y / KITE[1]) }, () => tube(b, Array.from({ length: 9 }, (_, i) => line(i / 8)), 0.016, { seg: 4 }));
  b.with({ pattern: air, sway: 0.1 }, () => {
    // A five-pointed star of two colours, facing back down its string to her.
    b.at(compose(translation(...KITE), fly(0, 0, 0, Math.PI + 0.5, -0.5, 0, 1)), () => {
      const R = 1.05, r = 0.45;
      const p = (i: number, z = 0): Vec3 => {
        const a = Math.PI / 2 + (i / 10) * Math.PI * 2, q = i % 2 ? r : R;
        return [Math.cos(a) * q, Math.sin(a) * q, z];
      };
      for (let i = 0; i < 10; i++) {
        const mid: Vec3 = [0, 0, 0.14], a = p(i), c = p(i + 1);
        b.setInk('kite').setColor(i % 2 ? '#ffd045' : '#ee5f4e');
        b.tri(mid, a, c);
        b.tri([0, 0, 0.1], c, a);
      }
      b.setInk('heart').setColor('#fdf6dc');
      lump(b, 0, 0, 0.12, 0.17, 0.17, 0.05, { seg: 10, rings: 4 });
      // Its tail: a string of bows.
      const tail: Vec3[] = Array.from({ length: 9 }, (_, i) => [0.22 * Math.sin(i * 0.9), -R * 0.8 - i * 0.3, -0.05 * i]);
      b.setInk('tail').setColor('#f3ead6');
      tube(b, tail, 0.022, { seg: 4 });
      tail.forEach((q, i) => {
        if (i % 2 === 0) return;
        const c = ['#4f8fd9', '#ffd045', '#ee5f4e', '#6fbf8f'][(i >> 1) % 4]!;
        b.setInk(`bow-${i}`);
        for (const s of [1, -1]) fin(b, [[q[0], q[1], q[2]], [q[0] + s * 0.24, q[1] + 0.13, q[2]], [q[0] + s * 0.24, q[1] - 0.13, q[2]]], c);
      });
    });
  });
}

/** A length of her new canvas let fall from a yard, to be held up: 2 across. */
function cloth(b: MeshBuilder, k: 'stripes' | 'ghost'): void {
  const look = k === 'stripes' ? STRIPE_CLOTH : GHOST_CLOTH;
  b.setPattern(airborne(PATTERN.none)).setColor(WOOD).setInk('yard');
  tube(b, [[-1.15, 1.5, 0], [1.15, 1.5, 0]], 0.06, { seg: 8, capStart: true, capEnd: true });
  const n = 7, m = 5;
  const p = (i: number, j: number, s: number): Vec3 => [-1 + (2 * i) / n, 1.46 - (1.5 * j) / m - 0.08 * Math.sin((i / n) * Math.PI) * (j === m ? -1 : 0), 0.26 * Math.sin((i / n) * Math.PI) * Math.sin((j / m) * 2.4) + s * 0.008];
  b.setInk('cloth');
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      b.setColor(i % 2 ? look.emblem : look.cloth);
      b.quad(p(i, j, 1), p(i, j + 1, 1), p(i + 1, j + 1, 1), p(i + 1, j, 1));
      b.quad(p(i + 1, j, -1), p(i + 1, j + 1, -1), p(i, j + 1, -1), p(i, j, -1));
    }
}

/** A thing's drawing (in half beams of the hull that wears it). */
export function keepsakeMesh(k: Keepsake): MeshData {
  return cached(`treasure-${k}`, () => {
    const b = new MeshBuilder({ ink: `treasure-${k}` });
    if (isCloth(k)) cloth(b, k);
    else ({ colours, fireflies, parrot, goldgun, goldhead, fishbowl, kite })[k](b);
    return b.build();
  });
}
