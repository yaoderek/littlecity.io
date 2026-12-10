// The first night's things at the landing (discovery-a proposal 5, "Keep the fire in"), meshes only:
// src/life/lights/landfall.system.ts places them.
//
//   spar       a length of the wreck's broken mast or yard, pale driftwood, about two columns long with
//              a splintered end, lying on the sand (it reads in the dark: the palest thing on the beach)
//   chest      a sailor's sea chest: a box with a rounded lid, iron bands and a rope handle at each end
//   cat        the ship's cat, sitting up (`catMesh(false)`) or on its way (`catMesh(true)`: long and low,
//              tail up), a little bigger than the town's cats so it reads from the clearing
//   pencil     a still pencil outline of a footprint on the ground, w × d columns, in broken graphite
//              strokes a little in from the columns' edges (drawn as mist, so the town fades it in and out)
//   far light  a point of fire far out in the mist: a bright four-pointed star round a small flame,
//              self-lit (drawn over the mist by the town, as a coin flying to the count is)
//
// Frames: each lying or standing at the origin on the ground, its length along +Z. Built once, cached.

import { compose, rotationX, rotationZ, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/actors/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { MIST } from '@/gen/airborne';
import { rand } from '@/core/rand';
import { cached } from './art';
import { LIGHTS_LOOK as E } from './look';

/** Driftwood: the wreck's spars bleached pale by the sea. */
const DRIFT = '#d8c7a6';
const DRIFT_DARK = '#b7a27e';
const IRON = '#4a423b';

/** A spar off the wreck, about 1 long, lying along +Z (`look` turns which of three is drawn). */
export function sparMesh(look: number): MeshData {
  const k = Math.abs(Math.round(look)) % 3;
  return cached(`lights-spar-${k}`, () => {
    const b = new MeshBuilder({ ink: 'lights-spar' });
    const len = 0.9 + k * 0.12;
    b.setColor(k === 1 ? DRIFT_DARK : DRIFT).setInk('spar').setPattern(PATTERN.planks);
    stick(b, [0, 0.035, -len / 2], [0.02, 0.03, len / 2], 0.06 - k * 0.006, 0.055 - k * 0.006);
    // The splintered end: two short slivers.
    b.setColor(DRIFT_DARK).setInk('splinter');
    stick(b, [0.01, 0.035, len / 2], [0.035, 0.05, len / 2 + 0.08], 0.022);
    stick(b, [-0.01, 0.03, len / 2], [-0.02, 0.03, len / 2 + 0.06], 0.018);
    // A turn of old rope round it.
    b.setColor(E.cord).setInk('lashing').setPattern(PATTERN.cloth);
    b.at(compose(translation(0.005, 0.035, -len * 0.22), rotationX(Math.PI / 2)), () => b.lathe([[0.04, -0.02], [0.045, 0], [0.04, 0.02]], { segments: 8 }));
    return b.build();
  });
}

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

/** The ship's cat: sitting up facing +Z, or on its way along +Z (long and low, tail up). */
export function catMesh(walking: boolean): MeshData {
  return cached(`lights-cat-${walking}`, () => {
    const b = new MeshBuilder({ ink: 'lights-cat' });
    // Ginger, the colour of a ship's cat in every story.
    b.setColor('#d08a4a').setInk('cat').setPattern(PATTERN.none);
    if (walking) {
      ball(b, 0, 0.075, 0, 0.045, 0.045, 0.085, 10, 6);
      ball(b, 0, 0.11, 0.1, 0.036, 0.034, 0.034, 10, 6);
      for (const side of [-1, 1]) b.at(compose(translation(side * 0.02, 0.135, 0.1), rotationX(-0.1)), () => b.lathe([[0.012, 0], [0, 0.028]], { segments: 4 }));
      // Legs, a stride apart, and the tail held up in a hook.
      for (const [x, z] of [[-0.025, 0.055], [0.025, 0.04], [-0.025, -0.05], [0.025, -0.065]] as const) stick(b, [x, 0.07, z], [x, 0, z + 0.008], 0.014);
      stick(b, [0, 0.09, -0.08], [0, 0.17, -0.12], 0.014);
      stick(b, [0, 0.17, -0.12], [0, 0.2, -0.09], 0.012);
    } else {
      ball(b, 0, 0.065, -0.01, 0.052, 0.065, 0.058, 10, 6);
      ball(b, 0, 0.145, 0.014, 0.039, 0.036, 0.036, 10, 6);
      for (const side of [-1, 1]) b.at(compose(translation(side * 0.021, 0.172, 0.014), rotationX(-0.1)), () => b.lathe([[0.013, 0], [0, 0.03]], { segments: 4 }));
      ball(b, 0.04, 0.014, 0.035, 0.014, 0.012, 0.046, 7, 4);
    }
    b.setColor(PALETTE.yellow).setInk('eyes');
    const ey = walking ? 0.118 : 0.15, ez = walking ? 0.132 : 0.046;
    for (const side of [-1, 1]) ball(b, side * 0.014, ey, ez, 0.007, 0.006, 0.005, 4, 2);
    return b.build();
  });
}

/** A far light in the mist: a small flame inside a four-pointed star of light, about 0.6 across, facing +Z. */
export function farLightMesh(): MeshData {
  return cached('lights-far-light', () => {
    const b = new MeshBuilder({ ink: 'lights-far-light' });
    b.setPattern(PATTERN.glow);
    const star = (r: number, w: number, z: number, colour: string, ink: string): void => {
      b.setColor(colour).setInk(ink);
      const pts: [number, number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
        const rr = i % 2 === 0 ? r : w;
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr, z]);
      }
      b.polygon(pts);
    };
    star(0.3, 0.06, 0, '#ffe7a8', 'far-rays');
    star(0.14, 0.07, 0.004, '#ffc24a', 'far-glow');
    b.setColor('#ff9a3c').setInk('far-flame');
    b.at(rotationZ(0), () => b.polygon([[0, -0.06, 0.008], [0.045, -0.02, 0.008], [0.025, 0.04, 0.008], [0, 0.09, 0.008], [-0.025, 0.04, 0.008], [-0.045, -0.02, 0.008]]));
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
