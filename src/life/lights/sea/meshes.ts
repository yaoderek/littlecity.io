// The boat of chapter 3 mended, as meshes (design 8). Owner: Voyage. Placed by ./boat.system.ts.
//
//   hull    the wreck's own hull (src/parts/lights/landfall.ts wreckMesh, WRECK_SCALE) made good: the same
//           weathered paint, a whole mast with its yard, a tiller at the stern, new planks pale against
//           the old where she was sprung
//   sail    a square sail hanging from the yard, white with the settlers' red band: drawn full and scaled
//           down from the yard to set half or furl it (furled it is a bundle along the yard)
//   dinghy  the little boat a settler rows ashore in to relight a beacon (the settlers' skiff, small, no sail)
//
// Frames: bow +Z, y = 0 at the waterline; the sail's top (the yard) at its origin, hanging down −Y.

import { scaling, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, spar, stick, thwart } from '@/parts/actors/boats/hull';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { cached } from '@/parts/lights/art';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { LIGHTS_LOOK as E } from '@/parts/lights/look';
import { PALETTE, RAMPS } from '@/style/palette';

/** Where the mast stands and the yard hangs (world units, the boat's frame), the sail's drop, the helmsman's seat. */
export const RIG = {
  mastZ: 0,
  yardY: 0,
  /** The full sail's drop below the yard and its half width. */
  drop: 1.55,
  half: 0.78,
  seat: { z: 0, y: 0 },
};

/** The mended boat's hull, mast, yard and tiller (no sail). */
export function boatMesh(): MeshData {
  return cached('voyage-boat', () => {
    const b = new MeshBuilder({ ink: 'voyage-boat' });
    const S = WRECK_SCALE;
    b.at(scaling(S), () => {
      const spec = fishingBoatSpec();
      const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: E.hull, strake: RAMPS.roof[1]!, rail: RAMPS.wood[5]!, inside: E.hullDark, sole: RAMPS.wood[3]! });
      b.with({ color: RAMPS.wood[4]!, ink: 'thwarts' }, () => {
        for (const t of [0.3, 0.62]) thwart(b, hull, t, 0.06, hull.sheer(t) - 0.03);
      });
      const deckY = spec.sole;
      const mz = hull.z(0.58, deckY);
      const top = deckY + 0.68;
      // The mast whole again, and the yard across it.
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => spar(b, 0, mz, deckY, top + 0.04, 0.024, 0.016));
      b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-0.29, top - 0.03, mz + 0.022], [0.29, top - 0.03, mz + 0.022], 0.016));
      // New planks where she was sprung: pale against the old paint.
      b.with({ color: RAMPS.wood[2]!, ink: 'mended', pattern: PATTERN.planks }, () => {
        const z0 = hull.z(0.72, 0.06), z1 = hull.z(0.88, 0.08);
        const x0 = hull.outer(0.8, 0.07) + 0.002;
        stick(b, [x0, 0.07, z0], [x0, 0.085, z1], 0.006, 0.03);
      });
      // A tiller over the stern.
      const sz = hull.z(0.04, deckY);
      b.with({ color: RAMPS.wood[5]!, ink: 'tiller' }, () => stick(b, [0, hull.sheer(0.04) + 0.01, sz], [0, hull.sheer(0.04) + 0.05, sz + 0.2], 0.012));
      RIG.mastZ = (mz + 0.022) * S;
      RIG.yardY = (top - 0.03) * S;
      RIG.seat = { z: hull.z(0.14, deckY) * S, y: (deckY + 0.02) * S };
    });
    return b.build();
  });
}

/** The square sail, full, its top along the yard at the origin, hanging −Y, bellied toward +Z. */
export function sailMesh(): MeshData {
  boatMesh();
  return cached('voyage-sail', () => {
    const b = new MeshBuilder({ ink: 'voyage-sail' });
    const rows = 5, cols = 5;
    const W = RIG.half, H = RIG.drop;
    const at = (u: number, v: number, sheet: number): Vec3 => [-W + 2 * W * u, -v * H, 0.05 + Math.sin(u * Math.PI) * (0.08 + v * 0.18) * Math.sin(Math.min(1, v * 1.4 + 0.15) * Math.PI * 0.9) + sheet * 0.006];
    b.with({ ink: 'sail', pattern: PATTERN.cloth }, () => {
      for (let j = 0; j < rows; j++) {
        b.setColor(j === 3 ? PALETTE.red : E.sail);
        for (let i = 0; i < cols; i++) {
          const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows;
          b.quad(at(u0, v0, 1), at(u0, v1, 1), at(u1, v1, 1), at(u1, v0, 1));
          b.quad(at(u1, v0, -1), at(u1, v1, -1), at(u0, v1, -1), at(u0, v0, -1));
        }
      }
    });
    return b.build();
  });
}

/** The furled sail: a bundle lashed along the yard (shown when the sail is set to nothing). */
export function furlMesh(): MeshData {
  boatMesh();
  return cached('voyage-furl', () => {
    const b = new MeshBuilder({ ink: 'voyage-furl' });
    b.with({ color: E.sail, ink: 'furl', pattern: PATTERN.cloth }, () => stick(b, [-RIG.half * 0.95, -0.07, 0.05], [RIG.half * 0.95, -0.07, 0.05], 0.11, 0.1));
    b.with({ color: RAMPS.wood[5]!, ink: 'gaskets' }, () => {
      for (const x of [-0.5, -0.17, 0.17, 0.5]) stick(b, [x * RIG.half * 1.6, -0.02, 0.05], [x * RIG.half * 1.6, -0.13, 0.05], 0.12, 0.012);
    });
    return b.build();
  });
}

/** The dinghy a settler rows ashore in, about 1.1 long, bow +Z. */
export function dinghyMesh(): MeshData {
  return cached('voyage-dinghy', () => {
    const b = new MeshBuilder({ ink: 'voyage-dinghy' });
    b.at(scaling(1), () => {
      const spec = { ...fishingBoatSpec(), sole: 0.05 };
      const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: PALETTE.white, strake: RAMPS.roof[0]!, rail: RAMPS.wood[5]!, inside: RAMPS.wood[2]!, sole: RAMPS.wood[3]! });
      b.with({ color: RAMPS.wood[4]!, ink: 'thwarts' }, () => thwart(b, hull, 0.45, 0.05, hull.sheer(0.45) - 0.03));
      b.with({ color: RAMPS.wood[5]!, ink: 'oars' }, () => {
        for (const s of [1, -1]) stick(b, [0.05 * s, hull.sheer(0.45), hull.z(0.45, 0.1)], [0.42 * s, -0.01, hull.z(0.45, 0.1) - 0.05], 0.012);
      });
    });
    return b.build();
  });
}
