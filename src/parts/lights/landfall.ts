// Landfall (design 4, chapter 1), meshes only: src/life/lights/landfall.system.ts places them.
//
//   wreck   the boat that came through, run aground: a beamy working hull about three columns long in
//           weathered paint, its mast snapped off above the deck, the stump's top splintered, the
//           broken top and a torn sail lying across the deck and over the side, a sprung plank
//   hearth  the fire's place on the clearing: a ring of field stones round three crossed logs
//   skiff   the boat that brings settlers out of the mist: an open working hull about two columns long,
//           thwarts to sit on, a mast with a square sail set, white with a red band
//
// Frames: the wreck as a hull (bow +Z, y = 0 at its waterline; whoever places it tilts it aground);
// the hearth standing at the origin. Built once and cached.

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, spar, stick, thwart } from '@/parts/actors/boats/hull';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { PALETTE, RAMPS } from '@/style/palette';
import { MIST } from '@/gen/airborne';
import { ball } from '@/parts/actors/kit';
import { cached } from './art';
import { LIGHTS_LOOK as E } from './look';

/** How much bigger than a fishing boat the wreck is drawn: about 3.2 columns long. */
export const WRECK_SCALE = 2.9;

/** The wreck, about 3.2 long and 1.3 wide (world units), bow +Z, its waterline at y = 0. */
export function wreckMesh(): MeshData {
  return cached('lights-wreck', () => {
    const b = new MeshBuilder({ ink: 'lights-wreck' });
    b.at(scaling(WRECK_SCALE), () => {
      const spec = fishingBoatSpec();
      const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: E.hull, strake: RAMPS.roof[1]!, rail: RAMPS.wood[5]!, inside: E.hullDark, sole: RAMPS.wood[3]! });
      b.with({ color: RAMPS.wood[4]!, ink: 'thwarts' }, () => {
        for (const t of [0.3, 0.62]) thwart(b, hull, t, 0.06, hull.sheer(t) - 0.03);
      });
      const deckY = spec.sole;
      // The mast, snapped at half its height: a tall stump with a splintered top, the one tall thing on
      // the beach.
      const mz = hull.z(0.58, deckY);
      const top = deckY + 0.5;
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => {
        spar(b, 0, mz, deckY, top, 0.024, 0.019);
        for (const [a, h] of [[0, 0.05], [2.1, 0.028], [4.2, 0.04]] as const) {
          const x = Math.cos(a) * 0.012, z = mz + Math.sin(a) * 0.012;
          stick(b, [x, top - 0.01, z], [x * 1.5, top + h, z + (z - mz) * 0.5], 0.012);
        }
      });
      // The yard still lashed to it, cocked askew, and the torn sail hanging from the yard in rags.
      const ya: Vec3 = [-0.27, top - 0.11, mz + 0.022], yb: Vec3 = [0.24, top - 0.02, mz + 0.022];
      b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, ya, yb, 0.016));
      b.with({ color: E.sail, ink: 'sail', pattern: PATTERN.cloth }, () => {
        // Strips across the yard; each hangs its own length (one torn away to a stub), bellied a little.
        const drops = [0.34, 0.42, 0.36, 0.2, 0.05, 0.3, 0.4, 0.26];
        const n = drops.length;
        const on = (u: number): Vec3 => [ya[0] + (yb[0] - ya[0]) * u, ya[1] + (yb[1] - ya[1]) * u - 0.008, ya[2] + 0.008];
        for (let i = 0; i < n; i++) {
          const u0 = i / n, u1 = (i + 1) / n;
          const a = on(u0), c = on(u1);
          const d0 = drops[i]!, d1 = drops[Math.min(n - 1, i + 1)]! * 0.5 + d0 * 0.5;
          const belly = (d: number): number => 0.03 + d * 0.22;
          const lo0: Vec3 = [a[0] + 0.01, a[1] - d0, a[2] + belly(d0)];
          const lo1: Vec3 = [c[0] - 0.01, c[1] - d1 * 0.85, c[2] + belly(d1)];
          b.quad(a, lo0, lo1, c);
          b.quad(c, lo1, lo0, a);
        }
      });
      // The broken top lying across the deck and out over the side.
      const t0: Vec3 = [0.03, deckY + 0.03, mz - 0.06], t1: Vec3 = [0.38, deckY + 0.1, mz - 0.34];
      b.with({ color: RAMPS.wood[5]!, ink: 'spar', pattern: PATTERN.planks }, () => stick(b, t0, t1, 0.028));
      // A sprung plank standing proud of the starboard side near the bow.
      b.with({ color: E.hull, ink: 'sprung', pattern: PATTERN.planks }, () => {
        const z0 = hull.z(0.74, 0.06), z1 = hull.z(0.9, 0.08);
        const x0 = hull.outer(0.74, 0.06) + 0.006;
        stick(b, [x0, 0.06, z0], [x0 + 0.05, 0.09, z1], 0.024, 0.008);
      });
    });
    return b.build();
  });
}

/** The wreck's odds and ends on the sand (world units, lying at the origin, along +Z). */
export function debrisMesh(kind: 'oar' | 'barrel' | 'planks' | 'rope'): MeshData {
  return cached(`lights-debris-${kind}`, () => {
    const b = new MeshBuilder({ ink: `lights-debris-${kind}` });
    if (kind === 'oar') {
      b.with({ color: RAMPS.wood[4]!, ink: 'loom' }, () => stick(b, [0, 0.03, -0.5], [0, 0.03, 0.3], 0.04));
      b.with({ color: RAMPS.wood[3]!, ink: 'blade', pattern: PATTERN.planks }, () => b.boxAt([0, 0.012, 0.42], [0.13, 0.024, 0.26]));
    } else if (kind === 'barrel') {
      // On its side, rolled a little way off.
      b.at(compose(translation(0, 0.14, 0), rotationX(Math.PI / 2), translation(0, -0.17, 0)), () => {
        b.setColor(E.crate).setInk('staves').setPattern(PATTERN.planks);
        b.lathe([[0.12, 0], [0.145, 0.09], [0.145, 0.25], [0.12, 0.34], [0, 0.34]], { segments: 10 });
        b.setColor(E.crateBand).setInk('hoops').setPattern(PATTERN.none);
        for (const y of [0.05, 0.29]) b.lathe([[0.128, y - 0.015], [0.14, y + 0.015]], { segments: 10 });
      });
    } else if (kind === 'planks') {
      // Two broken planks, one across the other, a split end on each.
      b.setColor(RAMPS.wood[3]!).setInk('plank-a').setPattern(PATTERN.planks);
      b.at(rotationY(0.25), () => {
        b.boxAt([0, 0, -0.05], [0.13, 0.03, 0.72]);
        b.tri([-0.065, 0.03, 0.31], [0.065, 0.03, 0.31], [0.02, 0.03, 0.42]);
      });
      b.setColor(RAMPS.wood[4]!).setInk('plank-b');
      b.at(compose(translation(0.05, 0.03, 0.05), rotationY(-0.9), rotationZ(0.05)), () => b.boxAt([0, 0, 0], [0.12, 0.03, 0.55]));
    } else {
      // A coil of rope.
      b.setColor(E.cord).setInk('rope').setPattern(PATTERN.cloth);
      b.lathe([[0.15, 0], [0.16, 0.025], [0.15, 0.05], [0.07, 0.05], [0.06, 0.025], [0.07, 0]], { segments: 12 });
    }
    return b.build();
  });
}

/** A drag mark up the sand: a shallow darker groove one long (+Z), drawn into the ground's own surface (no ink seam). */
export function dragMesh(): MeshData {
  return cached('lights-drag', () => {
    const b = new MeshBuilder({ ink: 'lights-drag' });
    const ground = new MeshBuilder({ ink: 'terrain' }).inkOf('ground1');
    b.setColor(E.drag).setPattern(PATTERN.sand).setInkId(ground);
    const up: Vec3 = [0, 1, 0];
    const n = [up, up, up, up] as const;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const z0 = i / steps, z1 = (i + 1) / steps;
      // Widest at the hull, thinning up the beach.
      const w0 = 0.09 * (1 - z0 * 0.6), w1 = 0.09 * (1 - z1 * 0.6);
      b.quad([-w0, 0, z0], [-w1, 0, z1], [w1, 0, z1], [w0, 0, z0], { normals: n });
    }
    return b.build();
  });
}

/**
 * A puff of the fire's smoke, about 1 across (radius 0.5) at the origin: the chimneys' soft mist puff
 * (src/parts/actors/kit.ts mistPuff: no outline, thinning at its rim), a little darker, as wood smoke is.
 */
export function smokePuffMesh(look: number): MeshData {
  const k = Math.abs(Math.round(look)) % 3;
  return cached(`lights-smoke-${k}`, () => {
    const b = new MeshBuilder({ ink: 'lights-smoke' });
    const a = k * 2.1 + 0.4;
    b.setColor(E.smoke).setPattern(MIST).setInk('mist');
    ball(b, 0, 0, 0, 0.42, 0.36, 0.42, 9, 5);
    ball(b, Math.cos(a) * 0.24, 0.09, Math.sin(a) * 0.24, 0.27, 0.24, 0.27, 7, 4);
    return b.build();
  });
}

/** The fire's place: seven field stones in a ring 0.5 across, three logs crossed in the middle, charred. */
export function hearthMesh(): MeshData {
  return cached('lights-hearth', () => {
    const b = new MeshBuilder({ ink: 'lights-hearth' });
    b.setColor(PALETTE.dirt).setInk('ash').setPattern(PATTERN.none);
    b.lathe([[0.2, 0], [0.17, 0.012], [0, 0.016]], { segments: 10 });
    b.setColor(E.stone).setInk('stones').setPattern(PATTERN.rock);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2;
      const r = 0.06 + (i % 3) * 0.008;
      b.at(compose(translation(Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25), rotationY(a), scaling(1.2, 0.75, 1)), () => b.lathe([[r, 0], [r * 1.05, r * 0.6], [r * 0.6, r * 1.1], [0, r * 1.2]], { segments: 6 }));
    }
    b.setColor(PALETTE.trunk).setInk('logs').setPattern(PATTERN.planks);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      b.at(compose(translation(0, 0.05, 0), rotationY(a), rotationZ(0.42), rotationX(0)), () => b.boxAt([0, -0.16, 0], [0.05, 0.32, 0.05]));
    }
    return b.build();
  });
}

/** How much bigger than a fishing boat the settlers' skiff is drawn. */
export const SKIFF_SCALE = 1.7;
/** Where people sit in the skiff (its own frame, world units): along the middle, bow to stern. */
export const SKIFF_SEATS: readonly (readonly [number, number])[] = [[-0.16, 0.42], [0.16, 0.3], [-0.16, 0.05], [0.16, -0.08], [-0.14, -0.32], [0.14, -0.45]];

/** The settlers' skiff, about 1.9 long, bow +Z, waterline at y = 0. */
export function skiffMesh(): MeshData {
  return cached('lights-skiff', () => {
    const b = new MeshBuilder({ ink: 'lights-skiff' });
    b.at(scaling(SKIFF_SCALE), () => {
      const spec = { ...fishingBoatSpec(), sole: 0.05 };
      const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: PALETTE.white, strake: RAMPS.roof[0]!, rail: RAMPS.wood[5]!, inside: RAMPS.wood[2]!, sole: RAMPS.wood[3]! });
      b.with({ color: RAMPS.wood[4]!, ink: 'thwarts' }, () => {
        for (const t of [0.22, 0.45, 0.68]) thwart(b, hull, t, 0.05, hull.sheer(t) - 0.03);
      });
      const mz = hull.z(0.62, spec.sole);
      const top = 0.62;
      b.with({ color: RAMPS.wood[5]!, ink: 'mast' }, () => spar(b, 0, mz, spec.sole, top, 0.016, 0.011));
      b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-0.2, top - 0.03, mz + 0.012], [0.2, top - 0.03, mz + 0.012], 0.014));
      // The square sail, bellied forward a little, hanging from the yard.
      b.with({ ink: 'sail', pattern: PATTERN.cloth }, () => {
        const rows = 4, cols = 4;
        const at = (u: number, v: number, sheet: number): Vec3 => [-0.19 + 0.38 * u, top - 0.04 - v * 0.34, mz + 0.02 + Math.sin(u * Math.PI) * (0.03 + v * 0.03) + sheet * 0.003];
        for (let j = 0; j < rows; j++) {
          b.setColor(j === 2 ? PALETTE.red : E.sail);
          for (let i = 0; i < cols; i++) {
            const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows;
            b.quad(at(u0, v0, 1), at(u0, v1, 1), at(u1, v1, 1), at(u1, v0, 1));
            b.quad(at(u1, v0, -1), at(u1, v1, -1), at(u0, v1, -1), at(u0, v0, -1));
          }
        }
      });
    });
    return b.build();
  });
}
