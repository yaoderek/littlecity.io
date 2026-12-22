// The Drowned Cathedral's own things (Fighting 25), in the game's manner: a bronze bell gone green, in its frame of old
// oak; the drowned choir, teal robes under white surplices, weed for hair; a ghost's rowing boat. Owner: Fighting.
// All stand on y = 0 and face +Z, but the bell, which hangs from the origin.

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall, smoothLathe } from '@/gen/soft';
import { dinghyMesh } from '@/life/lights/sea/meshes';
import { lying, mix } from '@/life/lights/sea/life/sealife.meshes';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

const NONE = airborne(PATTERN.none);
const BRONZE = '#d8a548', GREEN = '#7fae93', OAK = '#7d5b41', OAK_DARK = '#5f4532', IRON = '#4d4a4a';
const ROBE = '#5a96a0', ROBE_DARK = '#417783', WHITE = '#eef6ee', SKIN = '#cfe6d8', WEED = '#5d8b5c', BOOK = '#a8504a';
const GHOST = '#cfeee6', GHOST_DARK = '#6fa7a6';

/** Its pivot's height over its frame's foot. */
export const HANGS = 3.35;

/** A bell, its crown at the origin, 1.75 high and 1.9 wide at its lip. */
export function choirBellMesh(): MeshData {
  return cached('choir-bell', () => {
    const b = new MeshBuilder({ ink: 'choir-bell' });
    b.setPattern(NONE).setInk('bell').setColor(BRONZE);
    smoothLathe(b, [[0.8, -1.72], [0.95, -1.78], [0.97, -1.68], [0.84, -1.42], [0.7, -1.1]], { segments: 22 });
    b.setColor(mix(BRONZE, GREEN, 0.75));
    smoothLathe(b, [[0.7, -1.1], [0.62, -0.78], [0.57, -0.5], [0.46, -0.3], [0.26, -0.2], [0, -0.17]], { segments: 22 });
    b.setInk('band').setColor(BRONZE);
    for (const [r, y] of [[0.725, -1.08], [0.6, -0.56]] as const) smoothLathe(b, [[r - 0.02, y - 0.05], [r + 0.045, y - 0.03], [r + 0.045, y + 0.03], [r - 0.03, y + 0.05]], { segments: 22 });
    b.setInk('in').setColor(OAK_DARK);
    b.lathe([[0, -1.6], [0.86, -1.7]], { segments: 22 });
    b.setInk('tongue').setColor(IRON);
    tube(b, [[0, -1.2, 0], [0, -1.86, 0]], 0.05, { seg: 6 });
    smoothBall(b, 0, -1.92, 0, 0.17, 0.16, 0.17, 10, 6);
    b.setInk('crown').setColor(IRON);
    for (const s of [-1, 1]) tube(b, [[0.2 * s, -0.22, 0], [0.22 * s, 0, 0], [0.06 * s, 0.1, 0]], 0.055, { seg: 6 });
    return b.build();
  });
}
/** The frame it hangs in: two legs a side, a beam across, braces; 2.6 wide. */
export function frameMesh(): MeshData {
  return cached('choir-frame', () => {
    const b = new MeshBuilder({ ink: 'choir-frame' });
    b.setPattern(NONE).setInk('oak').setColor(OAK);
    const top = HANGS + 0.12;
    for (const s of [-1, 1]) {
      b.boxAt([1.18 * s, top / 2, 0], [0.24, top, 0.28]);
      b.boxAt([1.18 * s, 0.1, 0], [0.34, 0.2, 0.86]);
    }
    b.setInk('beam').setColor(OAK_DARK);
    b.boxAt([0, top + 0.12, 0], [2.86, 0.28, 0.34]);
    b.setInk('brace').setColor(OAK);
    for (const s of [-1, 1]) tube(b, [[1.1 * s, top - 0.72, 0], [0.5 * s, top, 0]], 0.08, { seg: 6 });
    b.setInk('iron').setColor(IRON);
    b.boxAt([0, top + 0.12, 0], [0.5, 0.34, 0.4]);
    // Weed hung on it.
    b.setInk('weed').setColor(WEED);
    for (const [x, l] of [[-0.95, 0.5], [-0.7, 0.32], [0.86, 0.42]] as const) tube(b, [[x, top, 0.18], [x + 0.03, top - l * 0.6, 0.22], [x - 0.02, top - l, 0.2]], [0.05, 0.06, 0.012], { seg: 5 });
    return b.build();
  });
}

/** One of the drowned choir, 2.7 high, risen from the knee: `sings`: its arms wide, its head back, its mouth open. */
export function singerMesh(sings: boolean): MeshData {
  return cached(`choir-singer-${sings ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: 'choir-singer' });
    b.setPattern(NONE).setInk('robe').setColor(ROBE);
    // Its robe, in folds where it meets the sea.
    smoothLathe(b, [[0.86, -0.7], [0.8, 0], [0.66, 0.5], [0.52, 1], [0.44, 1.35]], { segments: 18 });
    b.setInk('fold').setColor(ROBE_DARK);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2, s = Math.sin(a), c = Math.cos(a);
      tube(b, [[s * 0.82, -0.3, c * 0.82], [s * 0.71, 0.4, c * 0.71], [s * 0.6, 0.78, c * 0.6]], [0.07, 0.045, 0.01], { seg: 5 });
    }
    b.setInk('surplice').setColor(WHITE);
    const hem: [number, number][] = [[0.7, 0.86], [0.73, 0.82], [0.6, 1.25], [0.47, 1.66], [0.3, 1.86], [0.16, 1.92]];
    smoothLathe(b, hem, { segments: 18 });
    b.setInk('ruff').setColor(WHITE);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      smoothBall(b, Math.sin(a) * 0.27, 1.93, Math.cos(a) * 0.27, 0.12, 0.07, 0.12, 7, 4);
    }
    const back = sings ? 0.1 : 0, hx = 0, hy = 2.26, hz = 0.03 - back;
    b.setInk('head').setColor(SKIN);
    smoothBall(b, hx, hy, hz, 0.33, 0.37, 0.33, 14, 9);
    // Weed for hair.
    b.setInk('hair').setColor(WEED);
    smoothBall(b, hx, hy + 0.12, hz - 0.09, 0.36, 0.31, 0.32, 14, 8);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.62 + (0.76 * i) / 6), s = Math.sin(a), c = Math.cos(a);
      const l = 0.75 + 0.22 * Math.sin(i * 2.3);
      tube(b, [[hx + s * 0.31, hy + 0.08, hz + c * 0.31], [hx + s * 0.42, hy - l * 0.5, hz + c * 0.42], [hx + s * 0.46, hy - l, hz + c * 0.5]], [0.09, 0.075, 0.015], { seg: 5 });
    }
    b.setInk('face').setColor('#2f4a52');
    const y = hy + (sings ? 0.05 : 0), front = hz + 0.31;
    for (const s of [-1, 1]) smoothBall(b, 0.12 * s, y + 0.02, front - 0.02, 0.05, sings ? 0.022 : 0.055, 0.03, 8, 5);
    if (sings) smoothBall(b, 0, y - 0.17, front - 0.03, 0.095, 0.125, 0.05, 10, 6);
    else smoothBall(b, 0, y - 0.17, front - 0.02, 0.055, 0.02, 0.03, 8, 4);
    // Wide sleeves, and hands: folded over its book, or thrown wide.
    for (const s of [-1, 1]) {
      const sh: Vec3 = [0.36 * s, 1.66, 0], el: Vec3 = sings ? [0.86 * s, 1.72, 0.2] : [0.6 * s, 1.24, 0.24], ha: Vec3 = sings ? [1.24 * s, 2.12, 0.36] : [0.18 * s, 1.34, 0.62];
      b.setInk('sleeve').setColor(WHITE);
      tube(b, [sh, el, [el[0] + (ha[0] - el[0]) * 0.75, el[1] + (ha[1] - el[1]) * 0.75, el[2] + (ha[2] - el[2]) * 0.75]], [0.17, 0.21, 0.27], { seg: 9, capEnd: true });
      b.setInk('hand').setColor(SKIN);
      smoothBall(b, ha[0], ha[1], ha[2], 0.115, 0.13, 0.1, 8, 5);
    }
    if (!sings) {
      b.setInk('book').setColor(BOOK);
      b.boxAt([0, 1.42, 0.7], [0.56, 0.42, 0.09]);
    }
    return b.build();
  });
}

/** A ghost's rowing boat, 2.6 long, all of a pale sea light: its hull and who sits in it. Its oars and its lantern are apart. */
export function ghostBoatMesh(): MeshData {
  return cached('choir-ghost-boat', () => {
    const from = dinghyMesh(), b = new MeshBuilder({ ink: 'choir-ghost' });
    const S = 2.3;
    b.setPattern(NONE).setInk('robe').setColor(GHOST);
    smoothLathe(b, [[0.34, 0.12], [0.36, 0.3], [0.27, 0.7], [0.2, 0.95], [0.1, 1.05]], { segments: 14 });
    smoothBall(b, 0, 1.12, 0.02, 0.24, 0.27, 0.25, 12, 8);
    b.setInk('dark').setColor('#3f6a70');
    smoothBall(b, 0, 1.1, 0.17, 0.15, 0.18, 0.12, 10, 6);
    b.setInk('sleeve').setColor(mix(GHOST_DARK, GHOST, 0.6));
    for (const s of [-1, 1]) tube(b, [[0.2 * s, 0.85, 0.02], [0.34 * s, 0.6, 0.2], [0.42 * s, 0.52, 0.36]], [0.09, 0.09, 0.1], { seg: 7, capEnd: true });
    const m = b.build();
    // (Bled of its colour, as the ghost ship is.)
    const n = from.position.length / 3, position = new Float32Array(from.position), color = new Uint8Array(from.color);
    for (let i = 0; i < n * 3; i++) position[i] = position[i]! * S;
    const dark = mix(GHOST_DARK, GHOST, 0.1), pale = mix(GHOST, GHOST, 1);
    for (let i = 0; i < color.length; i += 3) {
      const l = Math.sqrt(Math.min(1, (0.3 * from.color[i]! + 0.55 * from.color[i + 1]! + 0.15 * from.color[i + 2]!) / 190));
      for (let q = 0; q < 3; q++) color[i + q] = Math.round(dark[q]! + (pale[q]! - dark[q]!) * l);
    }
    return joined({ ...from, position, color, pattern: new Uint8Array(from.pattern.length).fill(NONE) }, m);
  });
}
/** Two drawings as one. */
function joined(a: MeshData, b: MeshData): MeshData {
  const out: Record<string, unknown> = { ...a }, n = a.position.length / 3;
  for (const [k, v] of Object.entries(a)) {
    const w = (b as unknown as Record<string, unknown>)[k];
    if (!ArrayBuffer.isView(v) || !ArrayBuffer.isView(w)) continue;
    const p = v as Float32Array, q = w as Float32Array, all = new (p.constructor as Float32ArrayConstructor)(p.length + q.length);
    all.set(p);
    all.set(k === 'index' ? q.map((i) => i + n) : q, p.length);
    out[k] = all;
  }
  return out as unknown as MeshData;
}
/** One oar, its rowlock at the origin, its blade out along +X. */
export function oarMesh(): MeshData {
  return cached('choir-oar', () => {
    const b = new MeshBuilder({ ink: 'choir-oar' });
    b.setPattern(NONE).setInk('oar').setColor(GHOST);
    tube(b, [[-0.4, 0.1, 0], [1.25, -0.28, 0]], 0.035, { seg: 6 });
    b.boxAt([1.45, -0.33, 0], [0.5, 0.05, 0.17]);
    return b.build();
  });
}

/** Warm light round a bell: 1 in radius (MIST). */
export function goldMesh(): MeshData {
  return cached('choir-gold', () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' });
    b.setPattern(MIST).setInk('halo').setColor('#ffe08a');
    smoothBall(b, 0, 0, 0, 1, 1, 1, 14, 9);
    return b.build();
  });
}
/** A round of warm light lying on the water: 1 in radius (MIST). */
export function poolMesh(): MeshData {
  return cached('choir-pool', () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' });
    b.setPattern(MIST).setInk('halo').setColor('#ffe08a');
    for (const [r, y] of [[1, 0], [0.7, 0.004]] as const) lying(b, Array.from({ length: 26 }, (_, i) => [Math.sin((i / 26) * Math.PI * 2) * r, Math.cos((i / 26) * Math.PI * 2) * r] as [number, number]), y);
    return b.build();
  });
}
/** The ring on the water by a bell: broken strokes of foam, 1 in radius. */
export function markMesh(): MeshData {
  return cached('choir-mark', () => {
    // (The sea's own ink: a wavelet has no pen line round it.)
    const b = new MeshBuilder({ ink: 'terrain' });
    b.setPattern(PATTERN.none).setInk('sea').setColor(PALETTE.white);
    const n = 12, up: Vec3 = [0, 1, 0];
    const p = (a: number, r: number): Vec3 => [Math.sin(a) * r, 0, Math.cos(a) * r];
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const at = (q: number): number => ((i + (q / 4) * 0.7) / n) * Math.PI * 2, thin = (q: number): number => 0.012 + 0.03 * Math.sin((q / 4) * Math.PI);
      b.quad(p(at(k), 1 - thin(k)), p(at(k), 1 + thin(k)), p(at(k + 1), 1 + thin(k + 1)), p(at(k + 1), 1 - thin(k + 1)), { normals: [up, up, up, up] });
    }
    return b.build();
  });
}
