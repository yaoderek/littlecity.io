// The Sirens' voices as they are seen on the water (Sea 55): sound that bends the sea and the air over it, in the game's pen, each in
// its singer's own colour. What strikes is a bent wave with a veil of light over it; where she may sail, the pen draws her a way.
//
//   wave   one length of a ring: a swell with a bright lip, two thinner lines behind it. 1 long (x), running toward +z
//   veil   the air over it, bent: a leaning see-through sheet, strong at the water and nothing at its top (MIST)
//   post   the end of a ring's line at a gap: the wave curls up and back in a horn of light. The gap lies between two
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

const NONE = airborne(PATTERN.none);
const INK = '#2b2440';

const both = (b: MeshBuilder, a: Vec3, c: Vec3, d: Vec3, e: Vec3, n: readonly Vec3[], edge?: readonly number[]): void => {
  b.quad(a, c, d, e, { normals: n as Vec3[], ...(edge ? { edge } : {}) });
};

export function waveMesh(v: Voice): MeshData {
  return cached(`siren-wave-${v}`, () => {
    const b = new MeshBuilder({ ink: 'siren-wave' }), g = LOOKS[v].glow, deep = mix(g, INK, 0.62), mid = mix(g, INK, 0.25), pale = mix(g, '#ffffff', 0.62);
    b.setPattern(NONE).setInk('wave');
    // (From its back over the lip and down to the water before it.)
    const rows: { z: number; y: number; c: ReturnType<typeof mix> }[] = [{ z: -1.0, y: 0.02, c: deep }, { z: -0.5, y: 0.2, c: mid }, { z: -0.1, y: 0.52, c: pale }, { z: 0.16, y: 0.6, c: pale }, { z: 0.3, y: 0.42, c: mid }, { z: 0.42, y: 0.02, c: deep }];
    const nor = (i: number): Vec3 => {
      const a = rows[Math.max(0, i - 1)]!, c = rows[Math.min(rows.length - 1, i + 1)]!, dz = c.z - a.z, dy = c.y - a.y, l = Math.hypot(dz, dy) || 1;
      return [0, dz / l, -dy / l];
    };
    for (let i = 0; i + 1 < rows.length; i++) {
      const p = rows[i]!, q = rows[i + 1]!;
      b.setColor(i === 2 ? pale : i < 2 ? q.c : p.c === pale ? mid : deep);
      both(b, [-0.5, p.y, p.z], [-0.5, q.y, q.z], [0.5, q.y, q.z], [0.5, p.y, p.z], [nor(i), nor(i + 1), nor(i + 1), nor(i)]);
    }
    const up: Vec3 = [0, 1, 0];
    for (const [z, w, c] of [[-1.75, 0.15, mid], [-2.55, 0.09, deep]] as const) {
      b.setInk(`echo${z}`).setColor(c);
      both(b, [-0.5, 0.05, z - w], [-0.5, 0.05, z + w], [0.5, 0.05, z + w], [0.5, 0.05, z - w], [up, up, up, up]);
    }
    return b.build();
  });
}
export function veilMesh(v: Voice): MeshData {
  return cached(`siren-veil-${v}`, () => {
    const b = new MeshBuilder({ ink: 'siren-veil' }), n = 5;
    b.setPattern(MIST).setInk('veil').setColor(mix(LOOKS[v].glow, '#ffffff', 0.2));
    const at = (k: number): readonly [number, number] => [0.1 + 0.95 * (k / n) ** 1.8, 0.3 + 2.5 * (k / n)];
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
    const b = new MeshBuilder({ ink: 'siren-post' }), g = LOOKS[v].glow;
    b.setPattern(NONE).setInk('horn').setColor(mix(g, INK, 0.2));
    tube(b, [[-0.35, 0.1, 0], [-0.08, 0.7, 0], [0, 1.6, 0], [-0.18, 2.4, 0], [-0.62, 2.85, 0], [-1.0, 2.7, 0], [-1.0, 2.35, 0]], [0.36, 0.3, 0.25, 0.21, 0.17, 0.13, 0.05], { seg: 7 });
    b.setInk('bead').setColor(mix(g, '#ffffff', 0.7));
    smoothBall(b, 0, 0.25, 0, 0.42, 0.34, 0.42, 10, 7);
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
