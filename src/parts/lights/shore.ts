// Shore things, meshes only (Platform 29: the first night's spar, cat and far light are cut with its spars):
//
//   chest      a sailor's sea chest: a box with a rounded lid, iron bands and a rope handle at each end
//   pencil     a still pencil outline of a footprint on the ground, w × d columns, in broken graphite
//              strokes a little in from the columns' edges (drawn as mist, so the town fades it in and out)
//
// Frames: each lying or standing at the origin on the ground, its length along +Z. Built once, cached.

import { compose, rotationX, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { RAMPS } from '@/style/palette';
import { MIST } from '@/gen/airborne';
import { rand } from '@/core/rand';
import { cached } from './art';
import { LIGHTS_LOOK as E } from './look';

/** The chest's iron bands. */
const IRON = '#4a423b';

/** A sailor's sea chest, about 0.32 long, standing on the ground. */
export function chestMesh(): MeshData {
  return cached('lights-chest', () => {
    const b = new MeshBuilder({ ink: 'lights-chest' });
    b.setColor(RAMPS.wood[4]!).setInk('chest').setPattern(PATTERN.planks);
    b.boxAt([0, 0, 0], [0.2, 0.13, 0.32]);
    // The rounded lid: a half drum along its length.
    b.at(compose(translation(0, 0.13, -0.16), rotationX(Math.PI / 2)), () => b.lathe([[0.1, 0], [0.1, 0.32]], { segments: 10, capTop: true }));
    b.setColor(IRON).setInk('bands').setPattern(PATTERN.none);
    for (const z of [-0.11, 0.11]) {
      b.boxAt([0, 0, z], [0.212, 0.135, 0.025]);
      b.at(compose(translation(0, 0.13, z - 0.0125), rotationX(Math.PI / 2)), () => b.lathe([[0.106, 0], [0.106, 0.025]], { segments: 10 }));
    }
    b.setColor(E.cord).setInk('handles').setPattern(PATTERN.cloth);
    for (const x of [-0.11, 0.11]) stick(b, [x, 0.09, -0.04], [x, 0.09, 0.04], 0.015);
    return b.build();
  });
}

/** Graphite, a little warm: the pencil the almanac is drawn in. */
const GRAPHITE = '#5b5550';

/**
 * A pencil outline of a w × d footprint on the ground, its corner at the origin and spanning +X and +Z:
 * strokes along each side a little in from the edge, broken now and then, overrunning at the corners as a
 * hand-drawn rectangle does. Its strength is its opacity (setParams), as smoke's is.
 */
export function pencilMesh(w: number, d: number): MeshData {
  return cached(`lights-pencil-${w}x${d}`, () => {
    const b = new MeshBuilder({ ink: 'lights-pencil' });
    b.setColor(GRAPHITE).setPattern(MIST).setInk('pencil');
    const inset = 0.12, y = 0.025, t = 0.045;
    const side = (ax: number, az: number, bx: number, bz: number, k: number): void => {
      const len = Math.hypot(bx - ax, bz - az);
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      // Strokes of about a column, with a small gap between some.
      let s0 = -0.1;
      let i = 0;
      while (s0 < len + 0.1) {
        const s1 = Math.min(len + 0.12, s0 + 0.7 + rand(w * 31 + d, 'stroke', k, i) * 0.6);
        const wob = (rand(w, d, 'wob', k, i) - 0.5) * 0.03;
        const x0 = ax + ux * s0, z0 = az + uz * s0, x1 = ax + ux * s1, z1 = az + uz * s1;
        const mx = (x0 + x1) / 2 - uz * wob, mz = (z0 + z1) / 2 + ux * wob;
        b.at([ux, 0, uz, 0, 0, 1, 0, 0, -uz, 0, ux, 0, mx, y, mz, 1], () => b.boxAt([0, 0, 0], [s1 - s0, 0.006, t]));
        s0 = s1 + (rand(w, d, 'gap', k, i) < 0.35 ? 0.12 : 0.02);
        i++;
      }
    };
    side(inset, inset, w - inset, inset, 0);
    side(w - inset, inset, w - inset, d - inset, 1);
    side(w - inset, d - inset, inset, d - inset, 2);
    side(inset, d - inset, inset, inset, 3);
    return b.build();
  });
}
