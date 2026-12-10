// A survivor town's things (design 10; CONTRACTS Stage 3), meshes only: src/life/lights/towns places them.
// Owner: Towns. The banner's colours are the first Empire build's (branch empire/voyage, src/gen/flag/towns.ts:
// red hostile, grey wary, white neutral, green friendly, gold ally), its shape the home Flag's (./flag.ts).
//
//   pole     a tall plain pole on a small stone foot, a gold ball on top (the home Flag's, in weathered wood)
//   banner   a long swallow-tailed banner flying to +X, the field in the stance's colour, the town's own
//            colour at the hoist; its hoist from y = 0 (whoever draws it runs it up the pole)
//   smoke    a puff of a town's smoke seen from far off: a soft wash (MIST: drawn over the light's mist), a
//            woodsmoke grey a little darker than the mist so the column reads against it; param a its opacity
//   crate    a crate of goods (planks, two battens), standing on y = 0, about 0.3 across
//
// Every mesh is built once and cached.

import type { Vec3 } from '@/core/mat4';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { FLAG } from '@/style/flag';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';

/** Where the player stands with a town, as its banner shows it (design 10). */
export type BannerBand = 'hostile' | 'wary' | 'neutral' | 'friendly' | 'ally';

/** The field's cloth for each band. */
export const BAND_CLOTH: Readonly<Record<BannerBand, string>> = {
  hostile: '#c2412f',
  wary: '#8e8a84',
  neutral: '#fdfaf3',
  friendly: '#4f9f5a',
  ally: '#f0bd3c',
};

/** A town's own colours at the hoist (a town picks one by its seed). */
export const TOWN_COLOURS: readonly string[] = ['#2f5d8a', '#8a3b2f', '#6b4a8a', '#2f7a6e', '#9a6b2a', '#3d4f6b'];

/** The pole's height over its foot, and the foot's. */
export const POLE = FLAG.pole * 0.9;
export const POLE_FOOT = 0.1;
/** The banner's hoist at the top of the pole (its hoist's top under the ball). */
export const BANNER_TOP = POLE - 0.06;

/** The pole and its foot (no banner). */
export function townPoleMesh(): MeshData {
  return cached('towns-pole', () => {
    const b = new MeshBuilder({ ink: 'towns-pole' });
    b.with({ color: PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'foot' }, () => b.boxAt([0, 0, 0], [0.26, POLE_FOOT, 0.26], { skip: ['bottom'] }));
    b.with({ color: RAMPS.wood[4]!, pattern: PATTERN.planks, ink: 'pole' }, () => {
      b.lathe([[0.04, POLE_FOOT], [0.03, POLE_FOOT + POLE * 0.5], [0.022, POLE_FOOT + POLE]], { segments: 8, capTop: true });
    });
    b.with({ color: PALETTE.yellow, ink: 'ball' }, () => {
      const H = POLE_FOOT + POLE;
      b.lathe([[0, H - 0.005], [0.036, H + 0.02], [0.044, H + 0.05], [0.036, H + 0.08], [0, H + 0.1]], { segments: 8 });
    });
    return b.build();
  });
}

/** The banner of a band with the town's own colour at its hoist; its hoist from y = 0 down to −hoist, flying to +X. */
export function townBannerMesh(band: BannerBand, own: string): MeshData {
  return cached(`towns-banner-${band}-${own}`, () => {
    const b = new MeshBuilder({ ink: 'towns-banner' });
    const hoist = FLAG.hoist * 0.9, fly = FLAG.fly * 0.95, tail = FLAG.tail;
    const strips = 9, rows = 4;
    const field = BAND_CLOTH[band];
    const pt = (t: number, v: number, side: number): Vec3 => [t * fly, -v * hoist - t * t * hoist * 0.16, Math.sin(t * Math.PI * 2.6) * 0.06 * (0.25 + t) + side * 0.005];
    b.setPattern(PATTERN.cloth).setInk('cloth');
    b.setSway((x) => Math.min(1, Math.max(0, x / fly)) * FLAG.sway);
    for (let i = 0; i < strips; i++) {
      const t0 = i / strips, t1 = (i + 1) / strips;
      for (let r = 0; r < rows; r++) {
        const v0 = r / rows, v1 = (r + 1) / rows;
        if ((r === 1 || r === 2) && i >= Math.round(strips * (1 - tail))) continue;
        const color = (t0 + t1) / 2 < 0.16 ? own : field;
        b.with({ color }, () => {
          b.quad(pt(t0, v1, 1), pt(t1, v1, 1), pt(t1, v0, 1), pt(t0, v0, 1));
          b.quad(pt(t0, v0, -1), pt(t1, v0, -1), pt(t1, v1, -1), pt(t0, v1, -1));
        });
      }
    }
    b.setSway(0);
    return b.build();
  });
}

/** A crate of goods standing on y = 0. */
export function crateMesh(): MeshData {
  return cached('towns-crate', () => {
    const b = new MeshBuilder({ ink: 'towns-crate' });
    const s = 0.3;
    b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'crate' }, () => b.boxAt([0, 0, 0], [s, s * 0.85, s], { skip: ['bottom'] }));
    b.with({ color: RAMPS.wood[5]!, ink: 'battens' }, () => {
      b.boxAt([0, s * 0.18, 0], [s + 0.012, 0.035, s + 0.012], { skip: ['bottom'] });
      b.boxAt([0, s * 0.62, 0], [s + 0.012, 0.035, s + 0.012], { skip: ['bottom'] });
    });
    return b.build();
  });
}

/** Woodsmoke over the mist: darker than the mist's grey, a little warm. */
export const TOWN_SMOKE = '#867f78';

/**
 * A puff of a town's smoke (four looks, a little different in shape), about 1 across, its middle at the origin.
 * Three shells, one inside another: the wash fades only at each shell's own rim, so a big puff drawn from one
 * shell has a crisp edge; three thin washes thicken toward the middle and leave its edge faint.
 */
export function townSmokeMesh(look: number): MeshData {
  const k = ((look % 4) + 4) % 4;
  return cached(`towns-smoke-${k}`, () => {
    const b = new MeshBuilder({ ink: 'towns-smoke' });
    b.setColor(TOWN_SMOKE).setPattern(MIST).setInk('mist');
    for (const r of [0.5, 0.36, 0.22]) ball(b, 0, 0, 0, r, r * (0.92 + k * 0.03), r * (1 - k * 0.02), 16, 10);
    return b.build();
  });
}

/** The trader's gangplank: a plank 0.3 wide with two cleats, 1 long along +Z centred on the origin (scaled to reach). */
export function plankMesh(): MeshData {
  return cached('towns-plank', () => {
    const b = new MeshBuilder({ ink: 'towns-plank' });
    b.with({ color: RAMPS.wood[4]!, pattern: PATTERN.planks, ink: 'plank' }, () => b.boxAt([0, -0.02, 0], [0.3, 0.04, 1]));
    b.with({ color: RAMPS.wood[5]!, ink: 'cleats' }, () => {
      for (const z of [-0.25, 0, 0.25]) b.boxAt([0, 0.02, z], [0.26, 0.015, 0.03], { skip: ['bottom'] });
    });
    return b.build();
  });
}
