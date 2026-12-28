// The Sirens' voices as they are seen on the water (Sea 55): sound that bends the sea and the air over it, in the game's pen, each in
// its singer's own colour. What strikes is a bent wave with a veil of light over it; where she may sail, the pen draws her a way.
//
//   wave   one length of a ring: the sea bent up under it, and over it the four lines of a stave, leaning the way it runs; on some a
//          note. 1 long (x), running toward +z
//   veil   the air between those lines: a see-through sheet, strong at the water and nothing at its top (MIST)
//   post   a stave's end, at a gap: a thin bar and a thick one with a lamp on it. The gap lies between two
//   pen    one stroke of a line on the water, 1 long: the singer's own (`cry`), or the way through (`way`)
//   fan    the wedge her shriek will fill: 1 far, half as wide as acts.ts's cone (MIST)

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { mix } from '@/life/lights/sea/life/sealife.meshes';
import { tube } from '@/parts/ground/kit';
import { cached, lyingSoft } from '@/parts/lights/art';
import type { Voice } from './place';
import { LOOKS } from './sirens.meshes';

const NONE = airborne(PATTERN.none), LIT = airborne(PATTERN.glow);
const INK = '#2b2440';

const both = (b: MeshBuilder, a: Vec3, c: Vec3, d: Vec3, e: Vec3, n: readonly Vec3[], edge?: readonly number[]): void => {
  b.quad(a, c, d, e, { normals: n as Vec3[], ...(edge ? { edge } : {}) });
};

/** How the air leans over it: z and y of the sheet and of its lines, `u` up it (0 to 1). */
const lean = (u: number): readonly [number, number] => [0.15 + 1.25 * u ** 1.7, 0.3 + 2.6 * u];
/** The staves' lines: four, thinner toward the top. */
const LINES = [0.14, 0.4, 0.66, 0.92] as const;

export function waveMesh(v: Voice, note: 0 | 1 | 2 | 3 = 0): MeshData {
  return cached(`siren-wave-${v}-${note}`, () => {
    const b = new MeshBuilder({ ink: 'siren-wave' }), g = LOOKS[v].glow, deep = mix(g, INK, 0.55), pale = mix(g, '#ffffff', 0.6);
    const strip = (z0: number, y0: number, z1: number, y1: number, n0: Vec3, n1: Vec3): void => both(b, [-0.5, y0, z0], [-0.5, y1, z1], [0.5, y1, z1], [0.5, y0, z0], [n0, n1, n1, n0]);
    // The sea under it, bent up: the water's own colours, and her light on its lip.
    b.setPattern(NONE).setInk('wave');
    const rows: readonly (readonly [z: number, y: number, c: string | ReturnType<typeof mix>])[] = [[-1.7, -0.6, '#8fb9e4'], [-0.75, 0.0, '#a9cdee'], [-0.15, 0.26, pale], [0.12, 0.32, '#5d92cf'], [0.6, -0.6, '#5d92cf']];
    for (let i = 0; i + 1 < rows.length; i++) {
      const p = rows[i]!, q = rows[i + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Vec3 = [0, (q[0] - p[0]) / l, -(q[1] - p[1]) / l];
      b.setColor(p[2]);
      strip(p[0], p[1], q[0], q[1], n, n);
    }
    // Four lines of a stave over it, her own colour on both sides.
    b.setPattern(LIT);
    LINES.forEach((u, i) => {
      const [z, y] = lean(u), w = 0.085 - 0.012 * i;
      b.setInk(`line${i}`).setColor(i % 2 ? g : mix(g, deep, 0.35));
      strip(z - 0.02, y + w, z, y - w, [0, 0.4, 0.9], [0, 0.4, 0.9]);
      strip(z, y - w, z - 0.02, y + w, [0, 0.4, -0.9], [0, 0.4, -0.9]);
    });
    if (note) {
      const [z, y] = lean(LINES[note - 1]!), up = note < 3 ? 1 : -1;
      b.setInk('note').setColor(pale);
      smoothBall(b, 0, y, z, 0.13, 0.27, 0.22, 9, 6);
      tube(b, [[0.1, y, z], [0.1, y + 0.95 * up, z + 0.35 * up]], 0.055, { seg: 4 });
    }
    return b.build();
  });
}
export function veilMesh(v: Voice): MeshData {
  return cached(`siren-veil-${v}`, () => {
    const b = new MeshBuilder({ ink: 'siren-veil' }), n = 5;
    b.setPattern(MIST).setInk('veil').setColor(mix(LOOKS[v].glow, '#ffffff', 0.2));
    const at = (k: number): readonly [number, number] => lean(k / n);
    for (let k = 0; k < n; k++) {
      const [z0, y0] = at(k), [z1, y1] = at(k + 1), e0 = 1 - k / n, e1 = 1 - (k + 1) / n, f: Vec3 = [0, 0.25, 0.97], r: Vec3 = [0, -0.25, -0.97];
      both(b, [-0.5, y0, z0], [0.5, y0, z0], [0.5, y1, z1], [-0.5, y1, z1], [f, f, f, f], [e0, e0, e1, e1]);
      both(b, [0.5, y0, z0], [-0.5, y0, z0], [-0.5, y1, z1], [0.5, y1, z1], [r, r, r, r], [e0, e0, e1, e1]);
    }
    return b.build();
  });
}
/** (The gap lies on its +x side.) */
export function postMesh(v: Voice): MeshData {
  return cached(`siren-post-${v}`, () => {
    const b = new MeshBuilder({ ink: 'siren-post' }), g = LOOKS[v].glow, at = (x: number, u: number): Vec3 => {
      const [z, y] = lean(u);
      return [x, y, z];
    };
    // (A stave's end: a thin bar and a thick one, and a lamp on top.)
    b.setPattern(LIT).setInk('bar').setColor(mix(g, INK, 0.3));
    tube(b, [[-0.06, 0, 0], at(-0.06, 0), at(-0.06, 0.5), at(-0.06, 1)], 0.15, { seg: 6 });
    b.setInk('thin').setColor(g);
    tube(b, [at(-0.5, 0), at(-0.5, 0.5), at(-0.5, 0.94)], 0.06, { seg: 5 });
    b.setInk('bead').setColor(mix(g, '#ffffff', 0.75));
    const [z, y] = lean(1);
    smoothBall(b, -0.06, y + 0.2, z, 0.34, 0.34, 0.34, 10, 8);
    return b.build();
  });
}
export function penMesh(who: Voice | 'way'): MeshData {
  return cached(`siren-pen-${who}`, () => {
    const b = new MeshBuilder({ ink: 'siren-pen' }), way = who === 'way', up: Vec3 = [0, 1, 0];
    b.setPattern(NONE).setInk('pen');
    for (const [w, y, c] of [[0.13, 0, INK], [way ? 0.075 : 0.08, 0.02, way ? '#fff6d8' : LOOKS[who].glow]] as const) {
      b.setColor(c);
      both(b, [-0.5, y, -w], [-0.5, y, w], [0.5, y, w], [0.5, y, -w], [up, up, up, up]);
    }
    return b.build();
  });
}
export function fanMesh(v: Voice, half: number): MeshData {
  return cached(`siren-fan-${v}-${half}`, () => {
    const b = new MeshBuilder({ ink: 'siren-fan' }), arc = Array.from({ length: 13 }, (_, i): readonly [number, number] => {
      const a = -half + (2 * half * i) / 12;
      return [Math.sin(a), Math.cos(a)];
    });
    b.setPattern(MIST).setInk('fan').setColor(mix(LOOKS[v].glow, '#ffffff', 0.15));
    lyingSoft(b, [0, 0.62], [[0, 0], ...arc], 0.8);
    return b.build();
  });
}
/** A sheet of light on the water where a gap is: the way through (MIST), 1 long (z), 1 wide. */
export function wayMesh(): MeshData {
  return cached('siren-way', () => {
    const b = new MeshBuilder({ ink: 'siren-way' });
    b.setPattern(MIST).setInk('way').setColor('#fff3cf');
    lyingSoft(b, [0, 0], [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 0.55);
    return b.build();
  });
}
