// Landfall (design 4, chapter 1), meshes only: src/life/lights/landfall.system.ts places them.
//
//   wreck   the boat that came through, run aground: a beamy working hull about three columns long in
//           weathered paint, its mast snapped off above the deck, the stump's top splintered, the
//           broken top and a torn sail lying across the deck and over the side, a sprung plank
//   hearth  the fire's place on the clearing: a ring of field stones round three crossed logs
//
// Frames: the wreck as a hull (bow +Z, y = 0 at its waterline; whoever places it tilts it aground);
// the hearth standing at the origin. Built once and cached.

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, spar, stick, thwart } from '@/parts/actors/boats/hull';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';
import { LIGHTS_LOOK as E } from './look';

/** How much bigger than a fishing boat the wreck is drawn. */
export const WRECK_SCALE = 2.6;

/** The wreck, about 2.9 long and 1.15 wide (world units), bow +Z, its waterline at y = 0. */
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
      // The mast, snapped a little above the deck: a stump with a splintered top.
      const mz = hull.z(0.58, deckY);
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => {
        spar(b, 0, mz, deckY, deckY + 0.16, 0.022, 0.02);
        for (const [a, h] of [[0, 0.04], [2.1, 0.025], [4.2, 0.035]] as const) {
          const x = Math.cos(a) * 0.012, z = mz + Math.sin(a) * 0.012;
          stick(b, [x, deckY + 0.15, z], [x * 1.4, deckY + 0.16 + h, z + (z - mz) * 0.4], 0.012);
        }
      });
      // The broken top lying across the deck and out over the side, the torn sail still on it.
      const top: Vec3 = [0.02, deckY + 0.03, mz - 0.05], end: Vec3 = [0.36, deckY + 0.11, mz - 0.32];
      b.with({ color: RAMPS.wood[5]!, ink: 'spar', pattern: PATTERN.planks }, () => stick(b, top, end, 0.03));
      b.with({ color: E.sail, ink: 'sail', pattern: PATTERN.cloth }, () => {
        // A draped sheet: tied along the spar, hanging over the gunwale in two ragged tongues.
        const along = (u: number): Vec3 => [top[0] + (end[0] - top[0]) * u, top[1] + (end[1] - top[1]) * u, top[2] + (end[2] - top[2]) * u];
        const a = along(0.1), c = along(0.85);
        const drop = (p: Vec3, dx: number, dy: number, dz: number): Vec3 => [p[0] + dx, p[1] + dy, p[2] + dz];
        b.quad(a, c, drop(c, -0.02, -0.12, 0.16), drop(a, -0.05, -0.02, 0.2));
        b.quad(drop(a, -0.05, -0.02, 0.2), drop(c, -0.02, -0.12, 0.16), c, a);
        const t1 = drop(c, 0.06, -0.2, 0.08), t2 = drop(c, -0.04, -0.17, 0.2);
        b.quad(c, t1, t2, drop(c, -0.02, -0.12, 0.16));
        b.quad(drop(c, -0.02, -0.12, 0.16), t2, t1, c);
      });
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
