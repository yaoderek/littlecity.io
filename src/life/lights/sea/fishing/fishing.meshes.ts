// Fishing as drawn (Life 01): the shoal's leaping fish in its water's colours, her net's floats on the water beside
// her while she fishes, and the net hauled up full. The shoal's wash, its fish shadows and its gulls are the finds'
// own (src/parts/lights/finds.ts: a shoal looks as a shoal looks everywhere).

import { compose, rotationX, rotationY, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, flatRing, seaInk } from '@/parts/actors/kit';
import { mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import type { Catch } from './fishing.rules';

/** Each catch's colour (its back) and belly. */
export const FISH_LOOK: Record<Catch, readonly [string, string]> = {
  cod: ['#8f9a78', '#e8e4cf'],
  mackerel: ['#6f9cc4', '#e3edf2'],
  snapper: ['#e9826a', '#f7d6c4'],
  tuna: ['#53699a', '#d8dfe6'],
};
const TWINE = mixColor(PALETTE.wood, '#e9dcc0', 0.55);
const CORK = '#c8a06a';

/** A fish leaping, about 0.36 long along +Z, its middle at the origin: its water's colours. */
export function leapMesh(fish: Catch): MeshData {
  return cached(`fishing-leap-${fish}`, () => {
    const [back, belly] = FISH_LOOK[fish];
    const b = new MeshBuilder({ ink: 'fishing-leap' });
    b.setPattern(PATTERN.none).setColor(back).setInk('fish');
    ball(b, 0, 0.01, 0.02, 0.045, 0.05, 0.15, 9, 5);
    b.tri([0, 0.01, -0.12], [0, 0.09, -0.23], [0, -0.07, -0.23]);
    b.tri([0, 0.01, -0.12], [0, -0.07, -0.23], [0, 0.09, -0.23]);
    b.tri([0, 0.05, 0.0], [0, 0.1, -0.06], [0, 0.05, -0.09]);
    b.tri([0, 0.05, 0.0], [0, 0.05, -0.09], [0, 0.1, -0.06]);
    b.setColor(belly).setInk('belly');
    ball(b, 0, -0.018, 0.03, 0.036, 0.03, 0.12, 8, 4);
    b.setColor(PALETTE.ink).setInk('eye');
    for (const s of [-1, 1]) ball(b, s * 0.035, 0.02, 0.11, 0.009, 0.009, 0.009, 4, 2);
    return b.build();
  });
}

/** Her net in the water: a ring of cork floats about 1.4 across and the twine between them, lying on the surface. */
export function floatsMesh(): MeshData {
  return cached('fishing-floats', () => {
    const b = new MeshBuilder({ ink: 'fishing-floats' });
    const n = 8;
    const pts: Vec3[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push([Math.cos(a) * 0.7, 0.02, Math.sin(a) * 0.55]);
    }
    b.setPattern(PATTERN.none).setColor(TWINE).setInk('twine');
    tube(b, pts, 0.02, { seg: 4 });
    b.setColor(CORK).setInk('floats');
    for (let i = 0; i < n; i++) ball(b, pts[i]![0], 0.04, pts[i]![2], 0.07, 0.05, 0.07, 7, 3);
    return b.build();
  });
}

/** The net hauled up full: a round bag of twine bulging with fish, tails out between the meshes, the rope up. About 0.9 across; its bottom at y = 0. */
export function haulMesh(fish: Catch): MeshData {
  return cached(`fishing-haul-${fish}`, () => {
    const [back, belly] = FISH_LOOK[fish];
    const b = new MeshBuilder({ ink: 'fishing-haul' });
    b.setPattern(PATTERN.none).setColor(mixColor(back, belly, 0.45)).setInk('fish');
    ball(b, 0, 0.36, 0, 0.42, 0.36, 0.4, 12, 7);
    // Tails and heads out between the meshes.
    b.setColor(back).setInk('tails');
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, y = 0.2 + (i % 3) * 0.16;
      const r = 0.4 * Math.sin(Math.acos(Math.min(0.95, Math.abs(y - 0.36) / 0.36)));
      b.at(compose(translation(Math.cos(a) * r, y, Math.sin(a) * r), rotationY(a + Math.PI / 2), rotationX(0.4 - (i % 2) * 0.8)), () => {
        b.tri([0, 0, 0], [0, 0.09, -0.12], [0, -0.09, -0.12]);
        b.tri([0, 0, 0], [0, -0.09, -0.12], [0, 0.09, -0.12]);
      });
    }
    // The twine: rings round the bag and lines down it, a little proud of it.
    b.setColor(TWINE).setInk('twine');
    for (const y of [0.12, 0.3, 0.48, 0.62]) {
      const r = 0.43 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.36) / 0.37) ** 2));
      const ring: Vec3[] = [];
      for (let i = 0; i <= 14; i++) ring.push([Math.cos((i / 14) * Math.PI * 2) * r, y, Math.sin((i / 14) * Math.PI * 2) * r]);
      tube(b, ring, 0.014, { seg: 3 });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pts: Vec3[] = [];
      for (let k = 0; k <= 6; k++) {
        const y = 0.02 + (k / 6) * 0.7;
        const r = 0.43 * Math.sqrt(Math.max(0.02, 1 - ((y - 0.36) / 0.37) ** 2));
        pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      }
      tube(b, pts, 0.013, { seg: 3 });
    }
    // Gathered at the top, the rope up.
    tube(b, [[0, 0.68, 0], [0, 1.25, 0]], 0.025, { seg: 5 });
    return b.build();
  });
}

/**
 * The water boiling with fish: short white curls of foam scattered over a patch about 3.6 across where the shoal
 * churns the surface, two drawings (0, 1) shown in turn so it seethes. Lying on the water (y = 0).
 */
export function boilMesh(frame: number): MeshData {
  const k = frame ? 1 : 0;
  return cached(`fishing-boil-${k}`, () => {
    // The sea's own ink and facing straight up, as the water's rings are (water-ring.part.ts): marks on the water,
    // never a pen line round them.
    const b = new MeshBuilder({ ink: 'fishing-boil' });
    b.setPattern(PATTERN.none).setColor(PALETTE.foam).setInkId(seaInk());
    const n = 26;
    for (let i = 0; i < n; i++) {
      // A sunflower's spiral, jittered: even but never in rows.
      const f = (i + 0.5) / n;
      const r = 1.75 * Math.sqrt(f) * (0.85 + 0.3 * Math.abs(Math.sin(i * 12.9898 + k * 4.1)));
      const a = i * 2.39996 + k * 1.3 + 0.4 * Math.sin(i * 7.1);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const size = 0.1 + 0.1 * Math.abs(Math.sin(i * 3.3 + k));
      const a0 = (i * 1.7 + k * 2) % (Math.PI * 2);
      b.at(translation(x, 0.002 + (i % 3) * 0.001, z), () => flatRing(b, 0, size, size + 0.05, 5, a0, a0 + 2.6));
    }
    return b.build();
  });
}
