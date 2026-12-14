// The boat of chapter 3 mended, as meshes (design 8). Owner: Voyage. Placed by ./boat.system.ts.
//
//   hull     the wreck's own hull (src/parts/lights/landfall.ts wreckMesh, WRECK_SCALE) made good: the same
//            weathered paint, a whole mast, a tiller at the stern, new planks pale against the old where she
//            was sprung, and a lantern at the masthead (drawn apart, lit: lanternMesh)
//   rig      the yard and the sail on it, turned together about the mast (braced to the wind): the sail one
//            canvas tone with two pencil seams and the settlers' red band, bellied; drawn full and scaled
//            down from the yard to set half or furl it (furled: a bundle along the yard, furlMesh)
//   pennant  a long thin flag at the masthead, streaming downwind: the wind's face
//   dinghy   the little boat a settler rows ashore in to relight a beacon
//   stroke   a short white pencil stroke on the water: her wake (a V off the bow, a trail astern) and the
//            wind's streaks
//
// Frames: bow +Z, y = 0 at the waterline; the rig's origin on the mast at the yard; the pennant's at its luff.

import { scaling, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, spar, stick, thwart } from '@/parts/actors/boats/hull';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { cached } from '@/parts/lights/art';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { LIGHTS_LOOK as E } from '@/parts/lights/look';
import { PALETTE, RAMPS } from '@/style/palette';

/** Where the mast stands, the yard hangs and the masthead is (world units, the boat's frame), the sail's size, the helmsman's seat. */
export const RIG = {
  mastZ: 0,
  yardY: 0,
  headY: 0,
  /** The full sail's drop below the yard and its half width. */
  drop: 1.5,
  half: 0.78,
  seat: { z: 0, y: 0 },
  /** Her stem-head and stern along her middle line (z), for the wake. */
  bow: 1.6,
  stern: -1.5,
  /** Her freeboard amidships (the gunwale over the water) and her half beam there. */
  free: 0.3,
  beam: 0.4,
};

/** One canvas tone for the sail, and the pencil of its seams. */
const CANVAS = '#e9e2d3';
const SEAM = '#b9b0a2';

/** The mended boat's hull, mast and tiller (the yard and sail are the rig). */
export function boatMesh(): MeshData {
  return cached('voyage-boat-2', () => {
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
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => spar(b, 0, mz, deckY, top + 0.06, 0.024, 0.016));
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
      RIG.headY = (top + 0.06) * S;
      RIG.seat = { z: hull.z(0.14, deckY) * S, y: (deckY + 0.02) * S };
      RIG.bow = hull.z(1, hull.sheer(1)) * S;
      RIG.stern = hull.z(0, deckY) * S;
      RIG.free = hull.sheer(0.5) * S;
    });
    return b.build();
  });
}

/** The yard and the full sail on it: top along the yard at the origin, hanging −Y, bellied toward +Z. */
/**
 * Her rents, one more at each hit she has taken (the duel's count, the one her holes use): each a box of cells
 * (columns i0..i1, rows j0..j1 of the 6×6 cloth) with a ragged hole in it, the cloth round it kept, and a torn flap
 * hanging from its head. Fixed places, so the same hits always tear the same cloth.
 */
const RENTS: readonly { i0: number; i1: number; j0: number; j1: number; pull: readonly number[] }[] = [
  { i0: 4, i1: 4, j0: 1, j1: 2, pull: [0.55, 0.3, 0.7, 0.25, 0.6, 0.35, 0.75, 0.3] },
  { i0: 1, i1: 1, j0: 2, j1: 3, pull: [0.3, 0.65, 0.25, 0.7, 0.35, 0.6, 0.2, 0.55] },
  { i0: 2, i1: 3, j0: 3, j1: 3, pull: [0.6, 0.25, 0.55, 0.3, 0.7, 0.2, 0.5, 0.35] },
];
/** As many rents as her sail can show. */
export const SAIL_RENTS = RENTS.length;
const FLAP = '#d3c9b6';

/** Her square sail on its yard, whole (`torn` 0) or with that many rents in it (up to `SAIL_RENTS`). */
export function sailMesh(torn = 0): MeshData {
  boatMesh();
  const n = Math.max(0, Math.min(RENTS.length, Math.floor(torn)));
  return cached(n === 0 ? 'voyage-sail-2' : `voyage-sail-2-torn${n}`, () => {
    const b = new MeshBuilder({ ink: 'voyage-sail' });
    const W = RIG.half, H = RIG.drop;
    const rows = 6, cols = 6;
    const rents = RENTS.slice(0, n);
    // Bellied 0.15 of a column at its middle, less at the head (on the yard) and the foot.
    const at = (u: number, v: number, sheet: number): Vec3 => [-W + 2 * W * u, -v * H, 0.03 + Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.15 + 0.1) * Math.PI) * 0.15 + sheet * 0.006];
    b.with({ ink: 'sail', pattern: PATTERN.none }, () => {
      for (let j = 0; j < rows; j++) {
        b.setColor(j === 4 ? PALETTE.red : CANVAS);
        for (let i = 0; i < cols; i++) {
          if (rents.some((r) => i >= r.i0 && i <= r.i1 && j >= r.j0 && j <= r.j1)) continue;
          const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows;
          b.quad(at(u0, v0, 1), at(u0, v1, 1), at(u1, v1, 1), at(u1, v0, 1));
          b.quad(at(u1, v0, -1), at(u1, v1, -1), at(u0, v1, -1), at(u0, v0, -1));
        }
      }
      // Each rent: the cloth between its box and a ragged hole (eight points round the box, each pulled a
      // different way toward the middle), on both sides.
      for (const r of rents) {
        b.setColor(r.j0 <= 4 && r.j1 >= 4 ? PALETTE.red : CANVAS);
        const u0 = r.i0 / cols, u1 = (r.i1 + 1) / cols, v0 = r.j0 / rows, v1 = (r.j1 + 1) / rows;
        const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
        const box: [number, number][] = [[u0, v0], [um, v0], [u1, v0], [u1, vm], [u1, v1], [um, v1], [u0, v1], [u0, vm]];
        const hole = box.map(([u, v], k): [number, number] => [um + (u - um) * r.pull[k]!, vm + (v - vm) * r.pull[k]!]);
        for (let k = 0; k < 8; k++) {
          const a = box[k]!, c = box[(k + 1) % 8]!, d = hole[(k + 1) % 8]!, e = hole[k]!;
          b.quad(at(a[0], a[1], 1), at(e[0], e[1], 1), at(d[0], d[1], 1), at(c[0], c[1], 1));
          b.quad(at(c[0], c[1], -1), at(d[0], d[1], -1), at(e[0], e[1], -1), at(a[0], a[1], -1));
        }
        // The torn cloth hanging from the hole's head, a darker tone, a little off the sail.
        b.setColor(FLAP);
        const h0 = hole[0]!, h2 = hole[2]!, tip: [number, number] = [um + (u1 - u0) * 0.08, vm + (v1 - vm) * 0.35];
        const lift = (p: Vec3, dz: number): Vec3 => [p[0], p[1], p[2] + dz];
        b.tri(lift(at(h0[0], h0[1], 1), 0.03), lift(at(tip[0], tip[1], 1), 0.06), lift(at(h2[0], h2[1], 1), 0.03));
        b.tri(lift(at(h2[0], h2[1], 1), 0.02), lift(at(tip[0], tip[1], 1), 0.05), lift(at(h0[0], h0[1], 1), 0.02));
      }
    });
    // Two seams in pencil, down the cloth.
    b.with({ color: SEAM, ink: 'seams', pattern: PATTERN.none }, () => {
      for (const u of [1 / 3, 2 / 3]) {
        for (let j = 0; j < rows; j++) {
          const v0 = j / rows, v1 = (j + 1) / rows;
          for (const sheet of [1.6, -1.6]) {
            const a = at(u - 0.006, v0, sheet), c = at(u + 0.006, v1, sheet);
            b.quad(a, [a[0], c[1], c[2]], c, [c[0], a[1], a[2]]);
          }
        }
      }
    });
    b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-W - 0.06, 0.02, 0], [W + 0.06, 0.02, 0], 0.045));
    return b.build();
  });
}

/** The furled sail: a bundle lashed along the yard, and the yard. */
export function furlMesh(): MeshData {
  boatMesh();
  return cached('voyage-furl-2', () => {
    const b = new MeshBuilder({ ink: 'voyage-furl' });
    b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-RIG.half - 0.06, 0.02, 0], [RIG.half + 0.06, 0.02, 0], 0.045));
    b.with({ color: CANVAS, ink: 'furl', pattern: PATTERN.none }, () => stick(b, [-RIG.half * 0.95, -0.07, 0.04], [RIG.half * 0.95, -0.07, 0.04], 0.11, 0.1));
    b.with({ color: RAMPS.wood[5]!, ink: 'gaskets' }, () => {
      for (const x of [-0.5, -0.17, 0.17, 0.5]) stick(b, [x * RIG.half * 1.6, -0.02, 0.04], [x * RIG.half * 1.6, -0.13, 0.04], 0.12, 0.012);
    });
    return b.build();
  });
}

/** The pennant: a long thin red flag streaming along +Z from its luff at the origin (scaled by the wind). */
export function pennantMesh(): MeshData {
  return cached('voyage-pennant', () => {
    const b = new MeshBuilder({ ink: 'voyage-pennant' });
    b.with({ color: PALETTE.red, ink: 'pennant', pattern: PATTERN.none }, () => {
      const n = 4;
      for (let i = 0; i < n; i++) {
        const z0 = (i / n) * 0.9, z1 = ((i + 1) / n) * 0.9;
        const h0 = 0.14 * (1 - i / n), h1 = 0.14 * (1 - (i + 1) / n);
        const w0 = Math.sin(i * 1.7) * 0.03, w1 = Math.sin((i + 1) * 1.7) * 0.03;
        b.quad([w0, 0, z0], [w0, -h0, z0], [w1, -h1, z1], [w1, 0, z1]);
        b.quad([w1, 0, z1], [w1, -h1, z1], [w0, -h0, z0], [w0, 0, z0]);
      }
    });
    return b.build();
  });
}

/** The lantern at her masthead: an iron frame round warm glass (the glass drawn lit; `lit` false: no oil in it, dark glass). */
export function lanternMesh(lit = true): MeshData {
  return cached(lit ? 'voyage-lantern' : 'voyage-lantern-dark', () => {
    const b = new MeshBuilder({ ink: 'voyage-lantern' });
    // (The glass stands proud of its cap all round, so from above a lit lamp is a warm ring and a dark one a grey.)
    b.with({ color: lit ? '#ffc04d' : '#6f6a63', ink: 'lantern-glass', pattern: PATTERN.glass }, () => b.boxAt([0, -0.22, 0], [0.19, 0.19, 0.19]));
    b.with({ color: '#3b3632', ink: 'lantern-iron' }, () => {
      b.boxAt([0, -0.035, 0], [0.13, 0.03, 0.13]);
      b.boxAt([0, -0.24, 0], [0.15, 0.025, 0.15]);
      b.lathe([[0.09, 0], [0.05, 0.06], [0.015, 0.1], [0, 0.11]], { segments: 6, capBottom: true });
    });
    return b.build();
  });
}

/** The dinghy a settler rows ashore in, about 1.1 long, bow +Z. */
export function dinghyMesh(): MeshData {
  return cached('voyage-dinghy', () => {
    const b = new MeshBuilder({ ink: 'voyage-dinghy' });
    const spec = { ...fishingBoatSpec(), sole: 0.05 };
    const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: PALETTE.white, strake: RAMPS.roof[0]!, rail: RAMPS.wood[5]!, inside: RAMPS.wood[2]!, sole: RAMPS.wood[3]! });
    b.with({ color: RAMPS.wood[4]!, ink: 'thwarts' }, () => thwart(b, hull, 0.45, 0.05, hull.sheer(0.45) - 0.03));
    b.with({ color: RAMPS.wood[5]!, ink: 'oars' }, () => {
      for (const s of [1, -1]) stick(b, [0.05 * s, hull.sheer(0.45), hull.z(0.45, 0.1)], [0.42 * s, -0.01, hull.z(0.45, 0.1) - 0.05], 0.012);
    });
    return b.build();
  });
}

/** A short white stroke flat on the water along +Z, 1 long, tapering at both ends (the wake, the wind's streaks). */
export function strokeMesh(): MeshData {
  return cached('voyage-stroke', () => {
    const b = new MeshBuilder({ ink: 'voyage-stroke' });
    b.with({ color: PALETTE.white, ink: 'stroke', pattern: PATTERN.none }, () => {
      const pts: [number, number][] = [[0, 0], [0.2, 0.5], [0.5, 1], [0.8, 0.6], [1, 0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [z0, w0] = pts[i]!, [z1, w1] = pts[i + 1]!;
        b.quad([-0.5 * w0, 0, z0], [-0.5 * w1, 0, z1], [0.5 * w1, 0, z1], [0.5 * w0, 0, z0]);
      }
    });
    return b.build();
  });
}

/** The pencil of a whitecap's underline. */
const CAP_PENCIL = '#4a3338';

/**
 * A whitecap (Sea, order 03b): a short pale crest lying on the water, 1 long along +Z, breaking toward +X (1 wide at
 * its middle, its line bowed forward like a crest's), a pencil line under it along the side it came from. The caller scales it.
 * White alone on a stroke read as a dark sliver (its outline was most of it): the crest is a body, the line a part.
 */
export function capMesh(): MeshData {
  return cached('voyage-cap', () => {
    const b = new MeshBuilder({ ink: 'voyage-cap' });
    const at: [number, number][] = [[0, 0.25], [0.06, 0.6], [0.2, 0.88], [0.5, 1], [0.8, 0.88], [0.94, 0.6], [1, 0.25]];
    const bow = (z: number): number => 1.1 * (1 - (2 * z - 1) ** 2);
    b.with({ color: PALETTE.white, ink: 'stroke', pattern: PATTERN.none }, () => {
      for (let i = 0; i < at.length - 1; i++) {
        const [z0, w0] = at[i]!, [z1, w1] = at[i + 1]!;
        b.quad([bow(z0), 0, z0], [bow(z1), 0, z1], [bow(z1) + w1, 0, z1], [bow(z0) + w0, 0, z0]);
      }
    });
    b.with({ color: CAP_PENCIL, ink: 'stroke', pattern: PATTERN.none }, () => {
      for (let i = 0; i < at.length - 1; i++) {
        const [z0, w0] = at[i]!, [z1, w1] = at[i + 1]!;
        b.quad([bow(z0) - 0.5 * w0, 0, z0], [bow(z1) - 0.5 * w1, 0, z1], [bow(z1), 0, z1], [bow(z0), 0, z0]);
      }
    });
    return b.build();
  });
}

/** A glint on lit water (Sea, order 03b): a four-pointed spark lying flat, 1 long along Z, 0.7 across. */
export function glintMesh(): MeshData {
  return cached('voyage-glint', () => {
    // (The ink id is the terrain's sea's own, terrain.gen.ts `setInk('sea')`: the pen draws no line between the
    // two, so a spark is light on the water, as the water's own white wavelets are, never an outlined thing.)
    const b = new MeshBuilder({ ink: 'terrain' });
    b.with({ color: PALETTE.white, ink: 'sea', pattern: PATTERN.none }, () => {
      const p = (deg: number, r: number): Vec3 => [r * Math.sin((deg * Math.PI) / 180), 0, r * Math.cos((deg * Math.PI) / 180)];
      for (const [deg, r] of [[0, 0.5], [90, 0.35], [180, 0.5], [270, 0.35]] as const) b.quad([0, 0, 0], p(deg - 45, 0.13), p(deg, r), p(deg + 45, 0.13));
    });
    return b.build();
  });
}

/** A drop of spray (Sea, order 03b): a small white ball, 1 across, its middle at the origin. */
export function sprayMesh(): MeshData {
  return cached('voyage-spray', () => {
    const b = new MeshBuilder({ ink: 'voyage-spray' });
    b.with({ color: PALETTE.white, ink: 'stroke', pattern: PATTERN.none }, () => {
      b.lathe([[0.3, -0.4], [0.47, -0.2], [0.5, 0], [0.47, 0.2], [0.3, 0.4], [0, 0.5]], { segments: 6, capBottom: true });
    });
    return b.build();
  });
}
