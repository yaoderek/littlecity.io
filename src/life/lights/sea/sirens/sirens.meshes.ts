// The Sirens' drawings (Sea 55), in the game's own manner: smooth turned shapes in flat colours, one ink line round each, colour
// doing the rest. Women to the throat, sea birds below it: a robe of old sailcloth and weed over feathers from collar to foot, a crown of
// coral, great wings. Fair of face from afar; their eyes are lamps and their mouths too wide, as is seen once near.
//
//   low    the deep voice: broad and heavy, an owl's round wings in plum and ink, dark weed hair, red fan coral
//   mid    the middle one: a swan's sweep in coral and rose, long copper hair, a branching crown
//   high   the high one: tall and narrow, a tern's long wings, white to sea green, pale gold hair, a crown of white spines
//
// A Siren stands on y = 0 and faces +Z, about 6 high. Her head, her arms and her wings (each in two lengths) are apart, so she can breathe,
// beckon, throw her head back and beat her wings (./sirens.draw.ts). `ROCK`s stand on the sea bed, their foot under y = 0.

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall, smoothLathe } from '@/gen/soft';
import { fin, mix, type Rgb } from '@/life/lights/sea/life/sealife.meshes';
import { tube } from '@/parts/ground/kit';
import { cached, lyingSoft } from '@/parts/lights/art';
import type { Rock, Voice } from './place';

const NONE = airborne(PATTERN.none);
/** What of her is lit by night (each part's own param a says how much): crown, eyes, face, hands, her paler feathers. */
const LIT = airborne(PATTERN.glow);
const TAU = Math.PI * 2;
const hash = (a: number, b: number, c = 0): number => {
  const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return x - Math.floor(x);
};

export interface SirenLook {
  /** Her feathers from the root out, her robe, its weed, her hair, her coral, her face. */
  down: string;
  feather: string;
  tip: string;
  robe: string;
  hem: string;
  weed: string;
  hair: string;
  hairLight: string;
  coral: string;
  skin: string;
  /** Her light: of her eyes, her rings of sound and her notes. */
  glow: string;
  /** How broad and how tall she is. */
  wide: number;
  tall: number;
  /** Her wing's two lengths and its longest feather; how round its feathers end. */
  wing: readonly [inner: number, outer: number, feather: number, round: number];
}
export const LOOKS: Readonly<Record<Voice, SirenLook>> = {
  low: { down: '#6d6799', feather: '#4a4778', tip: '#2f2d52', robe: '#9aa0b4', hem: '#6f7690', weed: '#3f6f5c', hair: '#23404a', hairLight: '#3b6a68', coral: '#d2453f', skin: '#d6dccb', glow: '#b79bff', wide: 1.16, tall: 0.94, wing: [2.2, 2.0, 2.7, 1] },
  mid: { down: '#ffd3b4', feather: '#ec8a72', tip: '#b64a4c', robe: '#f0e2c4', hem: '#cdb690', weed: '#5f8f5c', hair: '#8c3a30', hairLight: '#c8643f', coral: '#ff9f8a', skin: '#f3dcc2', glow: '#ffb36b', wide: 1, tall: 1, wing: [2.1, 2.7, 2.5, 0.6] },
  high: { down: '#f6f7ee', feather: '#bfe0d6', tip: '#4f9a98', robe: '#cbdcdc', hem: '#93b3b8', weed: '#4f8a78', hair: '#e2c777', hairLight: '#f7e7ae', coral: '#fff6e6', skin: '#e9eee0', glow: '#8ff0e0', wide: 0.86, tall: 1.08, wing: [2.0, 3.5, 2.0, 0.2] },
};

/** Where her parts are joined on (her own frame): her neck, her shoulders, her wings' roots. */
export const JOINT = { neck: [0, 4.42, 0.06], arm: [0.62, 3.78, 0.1], wing: [0.42, 3.6, -0.42] } as const;

/** Her body's girth at a height. */
const GIRTH: readonly (readonly [r: number, y: number])[] = [[1.12, 0.02], [1.0, 0.5], [0.82, 1.2], [0.62, 1.9], [0.46, 2.45], [0.52, 2.95], [0.62, 3.4], [0.58, 3.75], [0.38, 4.05], [0.24, 4.28], [0.21, 4.5]];
const girthAt = (y: number): number => {
  for (let i = 1; i < GIRTH.length; i++) {
    const [r1, y1] = GIRTH[i]!, [r0, y0] = GIRTH[i - 1]!;
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return 0.21;
};

/** One feather lying in a plane: from its root along (dx, dy), its end more or less round. */
function feather(b: MeshBuilder, x: number, y: number, z: number, a: number, long: number, wide: number, round: number, front: Rgb | string, back: Rgb | string): void {
  const dx = Math.sin(a), dy = -Math.cos(a), nx = dy, ny = -dx;
  const p = (along: number, off: number): Vec3 => [x + dx * along * long + nx * off * wide, y + dy * along * long + ny * off * wide, z];
  const w = 0.62 + 0.38 * round;
  fin(b, [p(0, 0.28), p(0.35, 0.46), p(0.72, 0.5), p(0.9, 0.5 * w * (0.45 + 0.4 * round)), p(1, 0), p(0.9, -0.5 * w * (0.45 + 0.4 * round)), p(0.72, -0.5), p(0.35, -0.46), p(0, -0.28)].map((q) => [q[0], q[1], q[2]] as Vec3), front, back);
}

/** Rows of rounded feathers laid on her body like tiles, from the lowest up. */
function plumage(b: MeshBuilder, y0: number, y1: number, rows: number, across: number, colour: (row: number, i: number) => Rgb, ink: string, lift = 0.05): void {
  for (let r = 0; r < rows; r++) {
    const y = y0 + ((y1 - y0) * r) / Math.max(1, rows - 1), long = ((y1 - y0) / Math.max(1, rows - 1)) * 2.1, half = (r % 2) * 0.5;
    b.setInk(`${ink}${r % 3}`);
    for (let i = 0; i < across; i++) {
      const a = ((i + half) / across) * TAU, w = (Math.PI / across) * 1.12, c = colour(r, i), deep = mix(c, '#241c30', 0.24);
      const at = (q: number, down: number, up: number): Vec3 => {
        const yy = y + long * 0.3 - down * long, g = girthAt(yy) * (1 + 0.03 * up) + lift * (0.3 + down) + 0.012 * up;
        return [Math.sin(a + q * w) * g, yy, Math.cos(a + q * w) * g];
      };
      const n = (q: number): Vec3 => [Math.sin(a + q * w), 0.12, Math.cos(a + q * w)];
      const rim: readonly (readonly [number, number])[] = [[-1, 0], [-1, 0.55], [-0.72, 0.82], [0, 1], [0.72, 0.82], [1, 0.55], [1, 0]];
      for (let k = 0; k + 1 < rim.length; k++) {
        const [q0, d0] = rim[k]!, [q1, d1] = rim[k + 1]!;
        const m = at(0, 0, 0), e = at(q0, d0, 0), f = at(q1, d1, 0);
        b.tri(m, e, f, { normals: [n(0), n(q0), n(q1)], colors: [c, d0 > 0.6 ? deep : c, d1 > 0.6 ? deep : c] });
      }
    }
  }
}

/** Her body from her talons to her throat, or (`skirt`) what hangs from her girdle: apart, for the wind to move. */
export function bodyMesh(v: Voice, skirt = false): MeshData {
  return cached(`siren-body-${v}-${skirt ? 1 : 0}`, () => {
    const L = LOOKS[v], b = new MeshBuilder({ ink: `siren-${v}` });
    b.setPattern(NONE);
    if (skirt) {
    b.setPattern(NONE);
    // Her robe: sailcloth, in folds, its hem torn into tails; weed grown through it.
    b.setInk('robe').setColor(L.robe);
    smoothLathe(b, GIRTH.map(([r, y]): [number, number] => [r, y]).filter(([, y]) => y > 0.4 && y < 2.6), { segments: 22 });
    const tails = 15;
    for (let i = 0; i < tails; i++) {
      const a = (i / tails) * TAU + 0.1, l = 0.55 + 0.75 * hash(i, 3, v.length), w = (Math.PI / tails) * 1.15;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.42) continue;
      b.setPattern(i % 3 === 0 ? LIT : NONE).setInk(`hem${i % 2}`);
      const p = (q: number, y: number, out: number): Vec3 => [Math.sin(a + q * w) * (girthAt(Math.max(0.1, y)) + out), y, Math.cos(a + q * w) * (girthAt(Math.max(0.1, y)) + out)];
      fin(b, [p(-1, 1.0, 0.03), p(-1.05, 0.55, 0.07), p(-0.5, 0.75 - l, 0.16), p(0.35, 0.68 - l * 0.8, 0.17), p(1.05, 0.55, 0.07), p(1, 1.0, 0.03)], i % 3 ? L.robe : L.hem, L.hem);
    }
    b.setPattern(NONE).setInk('fold').setColor(L.hem);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.35, s = Math.sin(a), c = Math.cos(a);
      tube(b, [0.55, 1.1, 1.7, 2.3].map((y): Vec3 => [s * girthAt(y) * 0.985, y, c * girthAt(y) * 0.985]), [0.07, 0.055, 0.035, 0.01], { seg: 5 });
    }
    b.setInk('weed').setColor(L.weed);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.93 + 0.7, y = 2.35 - 0.16 * (i % 3), l = 1.1 + 0.8 * hash(i, 9);
      tube(b, [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1].map((k): Vec3 => [Math.sin(a + 0.16 * Math.sin(k * 5)) * (girthAt(y - k * l) + 0.05), y - k * l, Math.cos(a + 0.16 * Math.sin(k * 5)) * (girthAt(y - k * l) + 0.05)]), [0.05, 0.08, 0.085, 0.08, 0.065, 0.045, 0.012], { seg: 5 });
    }
      return b.build();
    }
    // Her tail behind and under her, over the rock's edge.
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4;
      b.setInk(`tail${i % 2}`);
      b.at([1, 0, 0, 0, 0, Math.cos(0.75), Math.sin(0.75), 0, 0, -Math.sin(0.75), Math.cos(0.75), 0, 0, 1.15, -0.62, 1], () =>
        feather(b, u * 0.34, 0, -0.03 * Math.abs(i - 4), u * 0.55, 2.9 - 0.5 * Math.abs(u), 0.62, L.wing[3], mix(L.feather, L.tip, 0.35 + 0.4 * Math.abs(u)), L.tip));
    }
    // Her talons, dark gold, hooked over the rock.
    b.setInk('talon').setColor('#c79a4c');
    for (const s of [-1, 1]) {
      tube(b, [[0.36 * s, 0.85, 0.3], [0.38 * s, 0.2, 0.62]], [0.2, 0.15], { seg: 8 });
      for (const [q, l] of [[-0.42, 0.62], [0.02, 0.78], [0.45, 0.62]] as const) {
        const dx = Math.sin(q), dz = Math.cos(q);
        b.setInk('talon').setColor('#c79a4c');
        tube(b, [[0.38 * s, 0.17, 0.62], [0.38 * s + dx * l * 0.6, 0.2, 0.62 + dz * l * 0.6], [0.38 * s + dx * l, 0.02, 0.62 + dz * l]], [0.14, 0.12, 0.09], { seg: 7 });
        b.setInk('claw').setColor('#3a2c33');
        tube(b, [[0.38 * s + dx * l * 0.96, 0.05, 0.62 + dz * l * 0.96], [0.38 * s + dx * (l + 0.2), -0.1, 0.62 + dz * (l + 0.2)], [0.38 * s + dx * (l + 0.24), -0.34, 0.62 + dz * (l + 0.24)]], [0.1, 0.07, 0.01], { seg: 6 });
      }
    }
    b.setPattern(NONE);
    // A girdle of rope, a shell at its knot.
    b.setInk('rope').setColor('#c9a877');
    smoothLathe(b, [[0.5, 2.36], [0.58, 2.4], [0.58, 2.5], [0.5, 2.55]], { segments: 20 });
    b.setInk('shell').setColor('#ffe9cf');
    smoothBall(b, 0.05, 2.42, 0.58, 0.16, 0.14, 0.08, 9, 5);
    // Her feathers, from her waist to a high collar.
    b.setPattern(LIT);
    plumage(b, 2.72, 4.02, 6, 12, (r, i) => mix(mix(L.feather, L.down, r / 5), L.tip, 0.12 * hash(r, i)), 'plume');
    b.setInk('under').setColor(L.feather);
    smoothLathe(b, GIRTH.filter(([, y]) => y > 2.4 && y < 4.2).map(([q, y]): [number, number] => [q - 0.03, y]), { segments: 22 });
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU + 0.2, s = Math.sin(a), c = Math.cos(a), up = c < -0.1 ? 0.78 : 0.42;
      b.setInk(`collar${i % 2}`);
      const w: Vec3 = [c * 0.17, 0, -s * 0.17];
      const q = (o: number, y: number, k: number): Vec3 => [s * o + w[0] * k, y, c * o + w[2] * k];
      fin(b, [q(0.3, 3.95, -1), q(0.42, 3.95 + up * 0.6, -1), q(0.58, 3.95 + up, 0), q(0.42, 3.95 + up * 0.6, 1), q(0.3, 3.95, 1)], L.down, L.feather);
    }
    b.setInk('neck').setColor(L.skin);
    smoothLathe(b, [[0.24, 4.0], [0.2, 4.2], [0.19, 4.55]], { segments: 12 });
    return b.build();
  });
}

export type Face = 'calm' | 'shriek';
/** Her head, her neck at the origin: its hair (`hairMesh`) and, calm, its mouth (`mouthMesh`) are apart. */
export function headMesh(v: Voice, f: Face): MeshData {
  return cached(`siren-head-${v}-${f}`, () => {
    const L = LOOKS[v], b = new MeshBuilder({ ink: `siren-${v}` }), Y = 0.62, R = 0.5;
    const wild = f === 'shriek';
    b.setPattern(LIT).setInk('head').setColor(L.skin);
    smoothBall(b, 0, Y - 0.04, 0.02, R * 0.84, R * 1.12, R * 0.92, 20, 14);
    if (wild) smoothBall(b, 0, Y - 0.42, 0.13, 0.27, 0.34, 0.27, 12, 8);
    // Her hair: over her crown and down her back, in long locks that lift when she shrieks.
    b.setPattern(NONE).setInk('hair').setColor(L.hair);
    smoothBall(b, 0, Y + 0.13, -0.1, R * 1.06, R * 1.0, R * 0.98, 18, 11);
    b.setPattern(LIT);
    crown(b, v, Y);
    // Her face.
    const front = 0.46, dark = '#3a2331';
    for (const s of [-1, 1]) {
      if (wild) {
        b.setInk('socket').setColor('#2a1626');
        smoothBall(b, s * 0.175, Y + 0.05, front - 0.065, 0.135, 0.165, 0.07, 12, 7);
        b.setInk('eye').setColor('#fff3b0');
        smoothBall(b, s * 0.175, Y + 0.05, front - 0.035, 0.1, 0.135, 0.05, 12, 7);
        b.setInk('brow').setColor(dark);
        tube(b, [[s * 0.06, Y + 0.15, front + 0.005], [s * 0.2, Y + 0.26, front - 0.03], [s * 0.33, Y + 0.33, front - 0.14]], [0.018, 0.024, 0.01], { seg: 5 });
        continue;
      }
      // Half closed, looking down at her ship: under a heavy lid a line of light, long lashes, brows drawn up in the middle as if she wept.
      b.setInk('eye').setColor(mix(L.glow, dark, 0.3));
      smoothBall(b, s * 0.18, Y + 0.018, front - 0.048, 0.105, 0.05, 0.055, 12, 7);
      b.setInk('head').setColor(mix(L.skin, L.feather, 0.3));
      smoothBall(b, s * 0.18, Y + 0.085, front - 0.058, 0.128, 0.078, 0.075, 12, 7);
      b.setInk('lash').setColor(dark);
      tube(b, [[s * 0.065, Y + 0.05, front + 0.004], [s * 0.13, Y + 0.022, front + 0.02], [s * 0.21, Y + 0.018, front + 0.012], [s * 0.29, Y + 0.04, front - 0.045], [s * 0.35, Y + 0.035, front - 0.115]], [0.007, 0.014, 0.018, 0.014, 0.003], { seg: 5 });
      b.setInk('brow').setColor(L.hair);
      tube(b, [[s * 0.07, Y + 0.255, front - 0.03], [s * 0.18, Y + 0.232, front - 0.05], [s * 0.31, Y + 0.155, front - 0.12]], [0.012, 0.018, 0.006], { seg: 5 });
    }
    b.setInk('head').setColor(mix(L.skin, '#c98a7a', 0.2));
    smoothBall(b, 0, Y - 0.075, front - 0.002, 0.03, 0.075, 0.035, 8, 6);
    if (wild) {
      // Too wide a mouth, and what is in it.
      const h = 0.27, w = 0.19, y = Y - 0.41;
      b.setInk('lip').setColor('#b0434e');
      smoothBall(b, 0, y, front - 0.075, w + 0.035, h + 0.035, 0.06, 12, 8);
      b.setInk('maw').setColor('#4a1428');
      smoothBall(b, 0, y, front - 0.05, w, h, 0.06, 12, 8);
      b.setInk('teeth').setColor('#fff7e4');
      for (const up of [1, -1]) for (let i = -2; i <= 2; i++) {
        const x = i * 0.062, yy = y + up * (h * Math.sqrt(1 - (x / w) ** 2) - 0.01);
        b.tri([x - 0.03, yy, front + 0.004], [x + 0.03, yy, front + 0.004], [x, yy - up * 0.1, front + 0.022]);
        b.tri([x + 0.03, yy, front + 0.004], [x - 0.03, yy, front + 0.004], [x, yy - up * 0.1, front + 0.022]);
      }
    }
    return b.build();
  });
}

/** Her long hair, its root at her neck's joint as her head's is: `wild`: flung up about her. */
export function hairMesh(v: Voice, wild: boolean): MeshData {
  return cached(`siren-hair-${v}-${wild ? 1 : 0}`, () => {
    const L = LOOKS[v], b = new MeshBuilder({ ink: `siren-${v}` }), Y = 0.62;
    b.setPattern(NONE);
    const locks = v === 'high' ? 9 : 11, long = v === 'low' ? 1.7 : v === 'mid' ? 2.7 : 2.1;
    for (let i = 0; i < locks; i++) {
      const u = (i / (locks - 1)) * 2 - 1, a = Math.PI + u * 1.9, s = Math.sin(a), c = Math.cos(a), l = long * (0.78 + 0.22 * hash(i, 5)) * (1 - 0.3 * Math.abs(u));
      const lift = wild ? 0.9 : 0, sw = 0.13 * Math.sin(i * 2.1);
      b.setInk(i % 2 ? 'lock' : 'hair').setColor(i % 2 ? L.hairLight : L.hair);
      tube(b, [[s * 0.4, Y + 0.2, c * 0.4], [s * (0.56 + lift * 0.3), Y - l * 0.25 + lift * 0.5, c * (0.56 + lift * 0.35)], [s * (0.6 + lift * 0.7) + sw, Y - l * 0.62 + lift * 1.1, c * (0.62 + lift * 0.8)], [s * (0.5 + lift * 1.1) - sw, Y - l + lift * 1.9, c * (0.56 + lift * 1.2)]], [0.17, 0.19, 0.14, 0.02], { seg: 7 });
    }
    if (wild) return b.build();
    // Two locks before her ears.
    for (const s of [-1, 1]) {
      b.setInk('lock').setColor(L.hairLight);
      tube(b, [[s * 0.36, Y + 0.28, 0.24], [s * 0.47, Y - 0.1, 0.24], [s * 0.42, Y - 0.62, 0.3], [s * 0.36, Y - (v === 'mid' ? 1.3 : 0.95), 0.36]], [0.11, 0.1, 0.075, 0.015], { seg: 6 });
    }
    return b.build();
  });
}

/** Where her mouth is from her neck's joint; the mouth itself: soft lips a little parted, their middle at the origin. She sings by how far it opens (its height). */
export const MOUTH: Vec3 = [0, 0.355, 0.42];
export function mouthMesh(v: Voice): MeshData {
  return cached(`siren-mouth-${v}`, () => {
    const b = new MeshBuilder({ ink: `siren-${v}` }), lip = mix(v === 'low' ? '#a8485a' : v === 'mid' ? '#c9564f' : '#c0707a', LOOKS[v].skin, 0.12);
    b.setPattern(LIT).setInk('mouth').setColor('#5a1c30');
    smoothBall(b, 0, 0, -0.012, 0.07, 0.05, 0.03, 12, 7);
    b.setInk('mouth').setColor(lip);
    tube(b, [[-0.095, 0.004, -0.018], [-0.04, 0.05, 0.012], [0, 0.04, 0.02], [0.04, 0.05, 0.012], [0.095, 0.004, -0.018]], [0.007, 0.019, 0.016, 0.019, 0.007], { seg: 6 });
    tube(b, [[-0.092, 0, -0.018], [-0.045, -0.046, 0.01], [0, -0.056, 0.018], [0.045, -0.046, 0.01], [0.092, 0, -0.018]], [0.007, 0.02, 0.026, 0.02, 0.007], { seg: 6 });
    return b.build();
  });
}

function crown(b: MeshBuilder, v: Voice, Y: number): void {
  const L = LOOKS[v];
  b.setInk('coral').setColor(L.coral);
  const n = v === 'low' ? 7 : v === 'mid' ? 7 : 9;
  smoothLathe(b, [[0.38, Y + 0.3], [0.46, Y + 0.34], [0.45, Y + 0.42], [0.36, Y + 0.46]], { segments: 18 });
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1, a = u * 1.65, s = Math.sin(a), c = Math.cos(a), mid = 1 - Math.abs(u);
    const x = s * 0.4, z = c * 0.4 - 0.02, y = Y + 0.4;
    if (v === 'high') tube(b, [[x, y, z], [s * 0.52, y + 0.42 + 0.5 * mid, c * 0.5], [s * 0.6, y + 0.62 + 0.95 * mid, c * 0.56]], [0.095, 0.075, 0.02], { seg: 7 });
    else if (v === 'mid') {
      const h = 0.45 + 0.5 * mid, tip: Vec3 = [s * 0.58, y + h, c * 0.52];
      tube(b, [[x, y, z], [s * 0.5, y + h * 0.55, c * 0.48], tip], [0.075, 0.06, 0.045], { seg: 7 });
      for (const q of [-1, 1]) tube(b, [[s * 0.5, y + h * 0.55, c * 0.48], [s * 0.54 + q * 0.13 * c, y + h * 0.85, c * 0.5 - q * 0.13 * s]], [0.05, 0.035], { seg: 6 });
      smoothBall(b, tip[0], tip[1], tip[2], 0.06, 0.06, 0.06, 7, 5);
    } else {
      // (Red coral: stout, crooked, forking twice, no two alike.)
      const h = 0.5 + 0.5 * mid, q = i % 2 ? 1 : -1, w = (k: number, yy: number, o: number): Vec3 => [s * o + c * k, y + yy, c * o - s * k];
      tube(b, [w(0, -0.02, 0.4), w(0.07 * q, h * 0.35, 0.47), w(-0.05 * q, h * 0.68, 0.53), w(0.06 * q, h, 0.6)], [0.1, 0.085, 0.07, 0.045], { seg: 7 });
      tube(b, [w(0.07 * q, h * 0.35, 0.47), w(0.24 * q, h * 0.52, 0.52), w(0.23 * q, h * 0.76, 0.56)], [0.065, 0.055, 0.035], { seg: 6 });
      tube(b, [w(-0.05 * q, h * 0.66, 0.53), w(-0.2 * q, h * 0.8, 0.57), w(-0.19 * q, h * 0.98, 0.6)], [0.055, 0.045, 0.03], { seg: 6 });
      b.setColor(L.coral);
    }
  }
}

/** One arm, its shoulder at the origin, reaching along +X a little down: a wide sleeve of sailcloth, a long hand. */
export function armMesh(v: Voice): MeshData {
  return cached(`siren-arm-${v}`, () => {
    const L = LOOKS[v], b = new MeshBuilder({ ink: `siren-${v}` });
    b.setPattern(LIT).setInk('hand').setColor(L.skin);
    tube(b, [[0.6, -0.12, 0.02], [1.3, -0.1, 0.12], [1.75, 0, 0.18]], [0.13, 0.1, 0.07], { seg: 8 });
    smoothBall(b, 1.84, 0.02, 0.19, 0.13, 0.055, 0.1, 9, 5);
    for (let i = 0; i < 4; i++) {
      const q = (i - 1.5) * 0.24;
      tube(b, [[1.9, 0.03, 0.19 + q * 0.3], [2.1, 0.06, 0.19 + q * 0.6], [2.3 - 0.05 * Math.abs(i - 1.5), 0.0, 0.19 + q * 0.85]], [0.042, 0.034, 0.006], { seg: 5 });
    }
    b.setPattern(NONE).setInk('sleeve').setColor(L.robe);
    tube(b, [[-0.12, 0.02, 0], [0.4, 0, 0.03], [0.95, -0.16, 0.08], [1.25, -0.34, 0.1]], [0.24, 0.24, 0.32, 0.4], { seg: 11 });
    b.setInk('cuff').setColor(L.hem);
    tube(b, [[1.2, -0.31, 0.1], [1.27, -0.35, 0.1]], [0.41, 0.405], { seg: 11 });
    b.setInk('in').setColor(mix(L.hem, '#241c30', 0.4));
    tube(b, [[1.0, -0.2, 0.08], [1.262, -0.345, 0.1]], [0.12, 0.38], { seg: 11 });
    for (let i = 0; i < 5; i++) {
      b.setInk(`plume${i % 2}`);
      feather(b, 0.1 + i * 0.2, 0.12 - i * 0.045, 0.27 + 0.015 * i, 0.25 + 0.12 * i, 0.62, 0.34, L.wing[3], mix(L.feather, L.down, 0.4), L.feather);
    }
    return b.build();
  });
}

/** A length of her wing in its own plane: +X out along the arm, its feathers down −Y, its front to +Z. `outer`: from the wrist to the tip. */
export function wingMesh(v: Voice, outer: boolean): MeshData {
  return cached(`siren-wing-${v}-${outer ? 1 : 0}`, () => {
    const L = LOOKS[v], b = new MeshBuilder({ ink: `siren-${v}` }), [inner, out, long, rnd] = L.wing;
    b.setPattern(NONE);
    const span = outer ? out : inner;
    const back = (c: Rgb | string): Rgb => mix(c, '#241c30', 0.18);
    if (outer) {
      // Her great feathers: a hand opened, from straight down at the wrist to nearly straight out at the tip.
      const n = v === 'low' ? 8 : 9;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), a = 0.1 + (v === 'high' ? 1.34 : 1.2) * u ** 0.9, l = long * (0.92 + 0.12 * Math.sin(u * Math.PI)) + (out - 0.55 * out * u) * u * (v === 'high' ? 1.05 : 0.75);
        b.setInk(`great${i % 2}`);
        feather(b, span * 0.62 * u, 0.02, -0.02 * i, a, l, 0.62 - 0.16 * u, rnd, mix(L.feather, L.tip, 0.35 + 0.65 * u), back(L.tip));
      }
      for (let i = 0; i < 7; i++) {
        const u = i / 6;
        b.setPattern(LIT).setInk(`cover${i % 2}`);
        feather(b, span * 0.66 * u, 0.06, 0.05 + 0.008 * i, 0.05 + 1.1 * u, long * (0.56 - 0.12 * u), 0.5 - 0.08 * u, 0.9, mix(L.feather, L.down, 0.25 + 0.2 * (i % 2)), back(L.feather));
      }
    } else {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        b.setInk(`great${i % 2}`);
        feather(b, 0.1 + (span - 0.1) * u, 0.02 + 0.1 * u, -0.05 - 0.012 * i, -0.1 + 0.18 * u, long * (0.7 + 0.24 * u), 0.56, Math.max(rnd, 0.5), mix(L.feather, L.tip, 0.25 + 0.15 * u), back(L.tip));
      }
      for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++) {
        const u = (i + (row ? 0.5 : 0)) / 6.6;
        b.setPattern(LIT).setInk(`cover${(i + row) % 2}${row}`);
        feather(b, 0.05 + span * u, 0.1 + 0.06 * row, 0.045 + 0.055 * row + 0.006 * i, 0.04, long * (row ? 0.3 : 0.52), 0.5, 1, mix(L.feather, L.down, row ? 0.75 : 0.35), back(L.feather));
      }
    }
    // The arm of it, feathered soft and pale.
    b.setPattern(LIT).setInk('bone').setColor(L.down);
    if (outer) tube(b, [[-0.05, 0.05, 0.03], [span * 0.35, 0.11, 0.03], [span * 0.72, 0.02, 0.02]], [0.23, 0.17, 0.05], { seg: 9 });
    else tube(b, [[-0.1, -0.02, 0.02], [span * 0.4, 0.12, 0.05], [span, 0.05, 0.03]], [0.25, 0.27, 0.23], { seg: 9 });
    return b.build();
  });
}

const BLACK: readonly string[] = ['#3b3947', '#343240', '#464353', '#2d2b38', '#403d4d'];
/** A jagged black rock, its middle at the origin on the sea's face; `perch`: a ledge on its top to sit on; `cracks`: 0 whole to 2 about to go; `stump`: broken off. */
export function rockMesh(o: Pick<Rock, 'r' | 'h' | 'lean' | 'n'>, how: { perch?: boolean; cracks?: 0 | 1 | 2; stump?: boolean } = {}): MeshData {
  const { perch = false, cracks = 0, stump = false } = how;
  return cached(`siren-rock-${o.n}-${o.r}-${o.h}-${perch ? 1 : 0}${cracks}${stump ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: 'siren-rock' });
    b.setPattern(PATTERN.none);
    const lx = Math.sin(o.lean), lz = Math.cos(o.lean);
    /** One splinter: rings of a few corners, each ring turned and shrunk on the last. */
    const splinter = (cx: number, cz: number, r: number, h: number, tip: number, n: number, lean: number, ledge: boolean): void => {
      const sides = 6 + (n % 2), rows = h > 3 ? 5 : 3, P: Vec3[][] = [];
      for (let k = 0; k <= rows; k++) {
        const u = k / rows, y = -0.9 + (h + 0.9) * (ledge && k === rows ? 1 : u ** 0.92), rr = r * (1 + (tip - 1) * u ** 0.8) * (k === rows ? 1 : 1 + 0.12 * (k % 2 ? 1 : -1));
        P.push(Array.from({ length: sides }, (_, j): Vec3 => {
          const a = (j / sides) * TAU + n + 0.35 * (hash(n, k, 1) - 0.5) * (1 - u), q = rr * (0.78 + 0.42 * hash(n * 7 + j, k + 3));
          const jag = ledge && k === rows ? 0.1 * hash(j, n) : k === rows ? 0.5 * hash(j, n, 5) * Math.min(1, h * 0.3) : 0.3 * (hash(j, k, n) - 0.5);
          return [cx + Math.sin(a) * q + lx * lean * u * u, y + jag, cz + Math.cos(a) * q + lz * lean * u * u];
        }));
      }
      for (let k = 0; k < rows; k++) for (let j = 0; j < sides; j++) {
        const i = (j + 1) % sides, a = P[k]![j]!, c = P[k]![i]!, d = P[k + 1]![i]!, e = P[k + 1]![j]!;
        const low = (a[1] + e[1]) / 2 < 0.35, base = BLACK[(j * 2 + k * 3 + n) % BLACK.length]!;
        b.setInk(`face${(j + k) % 3}`).setColor(low ? mix(base, '#2f5a4a', 0.55) : mix(base, '#6d6880', 0.28 * Math.max(0, k / rows) * hash(j, k, n)));
        if (hash(j, k, n + 9) > 0.5) {
          b.tri(a, c, d);
          b.tri(a, d, e);
        } else {
          b.tri(a, c, e);
          b.tri(c, d, e);
        }
      }
      const top = P[rows]!, m: Vec3 = [top.reduce((s, p) => s + p[0], 0) / sides, top.reduce((s, p) => s + p[1], 0) / sides + (ledge ? 0.03 : 0.12), top.reduce((s, p) => s + p[2], 0) / sides];
      b.setInk('top').setColor(ledge ? '#7b768c' : '#5b566a');
      for (let j = 0; j < sides; j++) b.tri(m, top[j]!, top[(j + 1) % sides]!);
    };
    const h = stump ? o.h * 0.34 : o.h;
    splinter(0, 0, o.r, h, perch && !stump ? 0.5 : stump ? 0.8 : 0.24, o.n, stump ? 0.1 : 0.12 * o.h, perch && !stump);
    // Its lesser splinters, close about it.
    const more = o.h > 4 ? 5 : o.h > 2.5 ? 3 : 2;
    for (let i = 0; i < more; i++) {
      const a = o.n * 1.7 + (i / more) * TAU, d = o.r * (0.72 + 0.2 * hash(i, o.n)), k = 0.28 + 0.36 * hash(i, o.n, 2);
      splinter(Math.sin(a) * d, Math.cos(a) * d, o.r * (0.34 + 0.16 * hash(o.n, i)), Math.max(0.6, h * k), 0.2, o.n * 3 + i, 0.2, false);
    }
    // Cracks with her light in them.
    if (cracks > 0) {
      b.setPattern(PATTERN.glow).setInk('crack').setColor('#ffe2a0');
      for (let i = 0; i < 4 + cracks * 3; i++) {
        const a = i * 2.1 + o.n, y = h * (0.3 + 0.5 * hash(i, 8)), pts: Vec3[] = [];
        for (let q = 0; q < 4; q++) {
          const yy = y + q * 0.34 * cracks * 0.7, u = (yy + 0.9) / (h + 0.9), g = o.r * (1 - 0.5 * u ** 0.8) * 1.03, aa = a + 0.2 * (q % 2 ? 1 : -1);
          pts.push([Math.sin(aa) * g + lx * 0.12 * o.h * u * u, yy, Math.cos(aa) * g + lz * 0.12 * o.h * u * u]);
        }
        tube(b, pts, [0.03, 0.06 * cracks, 0.05 * cracks, 0.01], { seg: 4 });
      }
    }
    return b.build();
  });
}
/** Where a perch's ledge is (from its rock's middle). */
export const ledgeOf = (o: Pick<Rock, 'h' | 'lean'>): Vec3 => [Math.sin(o.lean) * 0.12 * o.h, o.h + 0.04, Math.cos(o.lean) * 0.12 * o.h];

/** Foam round a rock's foot: a ragged ring on the water, 1 across its middle. */
export function footMesh(): MeshData {
  return cached('siren-foot', () => {
    const b = new MeshBuilder({ ink: 'siren-foot' });
    b.setPattern(NONE).setInk('foam').setColor('#f4fbff');
    const n = 26, P = Array.from({ length: n }, (_, i): [Vec3, Vec3] => {
      const a = (i / n) * TAU, r0 = 0.9, r1 = 1.08 + 0.16 * hash(i, 2) + 0.05 * Math.sin(i * 1.7);
      return [[Math.sin(a) * r0, 0, Math.cos(a) * r0], [Math.sin(a) * r1, 0, Math.cos(a) * r1]];
    });
    const up: Vec3 = [0, 1, 0];
    for (let i = 0; i < n; i++) {
      const [a, c] = P[i]!, [d, e] = P[(i + 1) % n]!;
      b.quad(a, c, e, d, { normals: [up, up, up, up] });
    }
    return b.build();
  });
}

/** A thin streak of fog lying over the water, about 2 long and narrow, drawn out to nothing at its ends and sides (MIST). */
export function streakMesh(k: number): MeshData {
  return cached(`siren-streak-${k}`, () => {
    const b = new MeshBuilder({ ink: 'siren-fog' }), n = 16;
    b.setPattern(MIST).setInk('fog').setColor('#fbf7f8');
    const side = (q: number): [number, number][] => Array.from({ length: n }, (_, i) => {
      const u = (i + 0.5) / n;
      return [(u * 2 - 1) * q, 0.05 * Math.sin(u * 7 + k * 2.1) + q * Math.sin(Math.PI * u) ** 0.7 * (0.13 + 0.05 * Math.sin(u * 11 + k * 3 + q))];
    });
    lyingSoft(b, [0, 0.05 * Math.sin(3.5 + k * 2.1)], [...side(1), ...side(-1)], 0.3);
    return b.build();
  });
}

/** A note of the song as it is seen: a drop of light with a tail (MIST), 1 long. */
export function noteMesh(v: Voice): MeshData {
  return cached(`siren-note-${v}`, () => {
    const b = new MeshBuilder({ ink: 'siren-note' }), L = LOOKS[v];
    b.setPattern(MIST).setInk('note').setColor(mix(L.glow, '#ffffff', 0.45));
    smoothBall(b, 0, 0, 0, 0.3, 0.3, 0.3, 10, 7);
    b.setColor(L.glow);
    tube(b, [[0, 0, -0.1], [0, 0.05, -0.6], [0, 0.02, -1.2]], [0.22, 0.12, 0.01], { seg: 7 });
    return b.build();
  });
}
/** One of her feathers, adrift. */
export function featherMesh(v: Voice): MeshData {
  return cached(`siren-feather-${v}`, () => {
    const b = new MeshBuilder({ ink: 'siren-feather' }), L = LOOKS[v];
    b.setPattern(NONE).setInk('vane');
    feather(b, 0, 0.5, 0, 0, 1, 0.34, 0.6, L.feather, mix(L.feather, L.down, 0.5));
    return b.build();
  });
}
/** A lump of the cracked rock, 1 across its half. */
export function lumpMesh(k: number): MeshData {
  return cached(`siren-lump-${k}`, () => {
    const b = new MeshBuilder({ ink: 'siren-lump' }), rows = 4, sides = 6;
    b.setPattern(PATTERN.none);
    const at = (r: number, j: number): Vec3 => {
      const u = (r / rows) * Math.PI, a = ((j % sides) / sides) * TAU + r * 0.4, q = 0.78 + 0.4 * hash(r * 7 + (j % sides), k + 1);
      return r === 0 || r === rows ? [0, Math.cos(u) * 0.8, 0] : [Math.sin(a) * Math.sin(u) * q, Math.cos(u) * 0.8, Math.cos(a) * Math.sin(u) * q];
    };
    for (let r = 0; r < rows; r++) for (let j = 0; j < sides; j++) {
      b.setInk(`f${(j + r) % 3}`).setColor(mix(BLACK[(j * 2 + r + k) % BLACK.length]!, '#8d87a0', 0.3 * hash(r, j, k)));
      const a = at(r, j), c = at(r, j + 1), d = at(r + 1, j + 1), e = at(r + 1, j);
      if (r < rows - 1) b.tri(a, e, d);
      if (r > 0) b.tri(a, d, c);
    }
    return b.build();
  });
}
