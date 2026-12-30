// The traders' own goods as they stand on a ship of hers (Sea 54): the racing pennant at her masthead, the admiral's flag at her
// stern, the dragon's head on her stem. Owner: Towns. In half beams of her hull, as every piece of her dress: +Z toward her bow,
// +Y up, the foot at the origin (../../ships/dress.ts says where each stands).

import type { Vec3 } from '@/core/mat4';
import { compose, rotationX, rotationY, translation } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { lump, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { RAMPS } from '@/style/palette';

const WOOD = RAMPS.wood[5]!, GOLD = '#f2c04a', DEEP = '#cf8f32', RED = '#e2553f', CREAM = '#fdf3df', BLUE = '#34559c', DARK = '#33303a';
const GREEN = '#4fae86', GREEN_DEEP = '#3f8f72', BELLY = '#f3dca0';
export type OwnWorn = 'pennant' | 'champion' | 'dragonhead' | 'admiral';

/** A cloth streaming from a staff along `dir` (+1 or −1 on Z): its top and foot at each step along it, both faces. */
function cloth(b: MeshBuilder, n: number, at: (u: number) => readonly [top: Vec3, foot: Vec3]): void {
  for (let i = 0; i < n; i++) {
    const [a, c] = at(i / n), [d, e] = at((i + 1) / n);
    b.quad(a, c, e, d);
    b.quad(d, e, c, a);
  }
}

function pennant(b: MeshBuilder, field = RED, stripe = CREAM): void {
  b.with({ color: WOOD, pattern: PATTERN.none, ink: 'staff' }, () => tube(b, [[0, 0, 0], [0, 1.02, 0]], [0.045, 0.03], { seg: 7, capEnd: true }));
  b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'truck' }, () => ball(b, 0, 1.06, 0, 0.075, 0.075, 0.075, 8, 6));
  // Long and narrow, streaming aft in two waves; a cream stripe down its middle, its end a swallowtail.
  const long = 2.1, wave = (u: number): number => 0.17 * Math.sin(u * 7.2) * u, sag = (u: number): number => 0.72 - 0.16 * u * u;
  const strip = (from: number, to: number, off: number, end: number) => (u: number): readonly [Vec3, Vec3] => {
    const v = u * end, half = 0.26 * (1 - 0.45 * v), y = sag(v);
    return [[wave(v) + off, y + half * from, -v * long], [wave(v) + off, y + half * to, -v * long]];
  };
  b.with({ color: field, pattern: PATTERN.none, ink: 'cloth' }, () => {
    cloth(b, 9, strip(1, -1, 0, 0.8));
    // The two tails.
    for (const s of [1, -1]) {
      const h0 = 0.26 * (1 - 0.45 * 0.8), y0 = sag(0.8), tip: Vec3 = [wave(1), sag(1) + s * 0.2, -long * 1.03];
      const p: Vec3[] = [[wave(0.8), y0 + s * h0, -0.8 * long], [wave(0.8), y0, -0.8 * long], tip];
      b.tri(p[0]!, p[1]!, p[2]!);
      b.tri(p[2]!, p[1]!, p[0]!);
    }
  });
  b.with({ color: stripe, pattern: PATTERN.none, ink: 'stripe' }, () => {
    for (const off of [0.012, -0.012]) cloth(b, 9, strip(0.32, -0.32, off, 0.78));
  });
}

function admiral(b: MeshBuilder): void {
  b.with({ color: WOOD, pattern: PATTERN.none, ink: 'staff' }, () => tube(b, [[0, -0.2, 0], [0, 2.7, 0]], [0.06, 0.04], { seg: 7, capEnd: true }));
  b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'truck' }, () => ball(b, 0, 2.76, 0, 0.1, 0.1, 0.1, 8, 6));
  // (Blown out over her quarter, so that its face is seen from her helm.)
  b.at(compose(translation(0, 1.45, 0), rotationY(0.6)), () => {
    const long = 1.65, tall = 1.12, wave = (x: number): number => 0.1 * Math.sin((x / long) * 6) * (x / long);
    const sheet = (x0: number, x1: number, y0: number, y1: number, off: number) => (u: number): readonly [Vec3, Vec3] => {
      const x = x0 + (x1 - x0) * u;
      return [[x, y1, wave(x) + off], [x, y0, wave(x) + off]];
    };
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'fringe' }, () => cloth(b, 8, sheet(0, long, 0, tall, 0)));
    b.with({ color: BLUE, pattern: PATTERN.none, ink: 'field' }, () => {
      for (const off of [0.014, -0.014]) cloth(b, 8, sheet(0, long - 0.1, 0.1, tall - 0.1, off));
    });
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'anchor' }, () => {
      for (const s of [1, -1]) {
        const at = (x: number, y: number): Vec3 => [x, y, wave(x) + s * 0.05], m = long * 0.46;
        tube(b, [at(m, 0.8), at(m, 0.24)], 0.045, { seg: 6 });
        tube(b, [at(m - 0.2, 0.66), at(m + 0.2, 0.66)], 0.04, { seg: 6 });
        tube(b, [at(m - 0.3, 0.46), at(m - 0.2, 0.28), at(m, 0.22), at(m + 0.2, 0.28), at(m + 0.3, 0.46)], 0.045, { seg: 6 });
        tube(b, Array.from({ length: 9 }, (_, i) => at(m + Math.cos((i / 8) * Math.PI * 2) * 0.075, 0.88 + Math.sin((i / 8) * Math.PI * 2) * 0.075)), 0.03, { seg: 5 });
      }
    });
  });
}

/** The way the dragon's neck stands: from under her rail up and forward (y, z), and its radius there. */
const NECK: readonly (readonly [number, number, number])[] = [[-0.35, 0.0, 0.22], [-0.05, 0.14, 0.33], [0.34, 0.16, 0.3], [0.72, 0.02, 0.27], [1.08, 0.0, 0.25], [1.4, 0.2, 0.24]];

function dragonhead(b: MeshBuilder): void {
  b.setPattern(airborne(PATTERN.none)).setInk('neck').setColor(GREEN);
  tube(b, NECK.map(([y, z]): Vec3 => [0, y, z]), NECK.map((n) => n[2]), { seg: 14 });
  // Pale plates down its throat, gilt spines down its back.
  b.setInk('throat').setColor(BELLY);
  for (let i = 0; i + 1 < NECK.length; i++) for (const h of [0.2, 0.7]) {
    const [y0, z0, r0] = NECK[i]!, [y1, z1, r1] = NECK[i + 1]!, y = y0 + (y1 - y0) * h, z = z0 + (z1 - z0) * h, r = r0 + (r1 - r0) * h;
    lump(b, 0, y, z + r * 0.42, r * 0.74, 0.13, r * 0.7, { seg: 12, rings: 6 });
  }
  b.setInk('spines').setColor(GOLD);
  for (let i = 1; i < NECK.length; i++) {
    const [y, z, r] = NECK[i]!;
    b.at(compose(translation(0, y, z - r * 0.75), rotationX(-1.9)), () => b.lathe([[0.1, 0], [0.06, 0.16], [0, 0.34]], { segments: 7 }));
  }
  // A gilt collar on her stem.
  b.setInk('collar').setColor(GOLD);
  b.at(translation(0, -0.16, 0.12), () => b.lathe([[0.32, -0.09], [0.43, -0.05], [0.45, 0.02], [0.4, 0.08], [0.32, 0.1]], { segments: 14 }));
  // Its head: a round brow, a long snout with nostrils, the jaw open beneath it, teeth and a red tongue.
  const H = (x: number, y: number, z: number): Vec3 => [x, 1.55 + y, 0.32 + z];
  b.setInk('head').setColor(GREEN);
  lump(b, ...H(0, 0.06, 0), 0.32, 0.28, 0.36, { seg: 14, rings: 9 });
  lump(b, ...H(0, 0.03, 0.44), 0.23, 0.16, 0.42, { seg: 14, rings: 8 });
  for (const s of [1, -1]) {
    lump(b, ...H(s * 0.12, 0.15, 0.72), 0.085, 0.08, 0.1, { seg: 9, rings: 6 });
    // The cheeks' frill, swept back.
    b.setInk('frill').setColor(GREEN_DEEP);
    for (const [k, l] of [[0, 0.5], [1, 0.42], [2, 0.32]] as const) {
      const p: Vec3[] = [H(s * 0.26, 0.1 - k * 0.13, 0.02), H(s * (0.4 + l * 0.35), 0.2 - k * 0.2, -0.12 - l * 0.6), H(s * 0.26, -0.02 - k * 0.12, -0.08)];
      b.tri(p[0]!, p[1]!, p[2]!);
      b.tri(p[2]!, p[1]!, p[0]!);
    }
    b.setInk('head').setColor(GREEN);
  }
  b.setInk('jaw').setColor(GREEN_DEEP);
  b.at(compose(translation(0, 1.42, 0.42), rotationX(0.42)), () => lump(b, 0, -0.02, 0.24, 0.18, 0.085, 0.38, { seg: 12, rings: 7 }));
  b.setInk('mouth').setColor('#8c2f2a');
  lump(b, ...H(0, -0.13, 0.32), 0.15, 0.08, 0.28, { seg: 10, rings: 6 });
  b.setInk('tongue').setColor(RED);
  tube(b, [H(0, -0.2, 0.36), H(0, -0.24, 0.62), H(0, -0.2, 0.84)], [0.07, 0.06, 0.02], { seg: 7, capEnd: true });
  b.setInk('teeth').setColor('#fff8e4');
  for (const s of [1, -1]) for (const [z, l] of [[0.74, 0.15], [0.6, 0.1], [0.46, 0.12], [0.32, 0.08]] as const)
    b.at(compose(translation(...H(s * (0.13 + (0.74 - z) * 0.1), -0.06, z)), rotationX(Math.PI)), () => b.lathe([[0.035, 0], [0, l]], { segments: 6 }));
  // Gilt horns swept back, and two short ones over the brow; its eyes warm, slit dark, under heavy lids.
  for (const s of [1, -1]) {
    b.setInk('horns').setColor(GOLD);
    tube(b, [H(s * 0.17, 0.24, -0.12), H(s * 0.27, 0.46, -0.3), H(s * 0.33, 0.62, -0.58), H(s * 0.31, 0.68, -0.86)], [0.09, 0.075, 0.05, 0.012], { seg: 8, capEnd: true });
    b.setColor(DEEP);
    tube(b, [H(s * 0.2, 0.22, 0.1), H(s * 0.28, 0.38, 0.06), H(s * 0.3, 0.48, -0.04)], [0.05, 0.035, 0.008], { seg: 7, capEnd: true });
    b.setInk('eyes').setColor('#ffe28a');
    lump(b, ...H(s * 0.235, 0.13, 0.2), 0.075, 0.08, 0.09, { seg: 10, rings: 7 });
    b.setInk('slits').setColor(DARK);
    lump(b, ...H(s * 0.285, 0.13, 0.225), 0.03, 0.06, 0.028, { seg: 7, rings: 5 });
    b.setInk('brows').setColor(GREEN_DEEP);
    lump(b, ...H(s * 0.23, 0.225, 0.2), 0.1, 0.035, 0.13, { seg: 9, rings: 5 });
  }
}

export function ownMesh(id: OwnWorn): MeshData {
  return cached(`stall-own:1:${id}`, () => {
    const b = new MeshBuilder({ ink: `own-${id}` });
    if (id === 'pennant') pennant(b);
    else if (id === 'champion') pennant(b, GOLD, RED);
    else if (id === 'admiral') admiral(b);
    else dragonhead(b);
    return b.build();
  });
}
