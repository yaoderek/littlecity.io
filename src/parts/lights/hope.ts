// Her first boat, the Hope, as one drawing (Look 01): the hull and its fittings that the boat in the storm
// (src/life/lights/opening/boat.ts), the wreck on the sand (./landfall.ts wreckMesh), the mended boat
// (src/life/lights/sea/meshes.ts boatMesh) and the duel's holes (src/life/lights/fighting/duel) all share.
//
// Drawn in the Free game's own manner (src/parts/actors/boats/: the sailboat, the fishing boat): the same
// lofted hull kit, (Slice 04f) blue painted topsides, a cream sheer strake, red bottom
// paint showing as a boot stripe, plain wood inside, and a few chunky, honest pieces, each its own ink group
// so each gets a clean pen line:
//
//   hull      an open working boat with a real sheer: low amidships, rising to a high bow and a little to
//             the stern; a fine raked stem, a narrow raked transom (src/parts/actors/boats/hull.ts)
//   rubbing   a proud wooden strake under the sheer strake, following the sheer: a pen line along her side
//   stem      a stem post standing proud of the bow and a little above the rail
//   foredeck  a short cambered deck in the bow
//   seats     the mast thwart, a middle thwart and the stern bench the helmsman sits on
//   rudder    a blade hung on the transom (in the strake's colour) and its tiller over the stern bench
//   stores    a small barrel and a coil of rope in her bottom boards
//
// The mast is the caller's (whole, a stump, in two pieces). `HOPE` says where it steps and where she is sat.
// Units: the hull's own (about 1.1 long); the callers draw it scaled by WRECK_SCALE (about 3.2 columns long).
// Frame: +Z the bow, y = 0 the waterline.

import { compose, rotationX, translation, type Vec3 } from '@/core/mat4';
import type { ColorInput, MeshBuilder } from '@/gen/mesh';
import { deck, drawHull, face, flat, stick, thwart, type Hull, type HullSpec } from '@/parts/actors/boats/hull';
import { prism } from '@/parts/actors/ships/kit';
import { PALETTE, RAMPS } from '@/style/palette';

/** Her hull's numbers: about the fishing boat's length and beam (the rules' HULL covers her drawing: hulls.test.ts), her own lines. */
export function hopeSpec(): HullSpec {
  return {
    length: 1.08,
    beam: 0.44,
    freeboard: 0.115,
    bowRise: 0.13,
    sternRise: 0.055,
    draft: 0.1,
    widest: 0.46,
    transom: 0.58,
    bowPoint: 0.92,
    stemRake: 0.32,
    transomRake: 0.16,
    round: 0.3,
    vee: 0.82,
    skin: 0.024,
    strake: 0.04,
    boot: 0.022,
    sole: 0.045,
    stations: 12,
  };
}

/** Her paint: the hull kit's colours and her fittings'. */
export interface HopePaint {
  bottom: ColorInput;
  topsides: ColorInput;
  strake: ColorInput;
  rubbing: ColorInput;
  rail: ColorInput;
  inside: ColorInput;
  sole: ColorInput;
  seat: ColorInput;
  post: ColorInput;
  barrel: ColorInput;
  rope: ColorInput;
}

/**
 * Fresh: (Slice 04f) blue topsides, the game's own blue (the blue roofs'), a cream sheer strake, red bottom paint, plain
 * wood inside. Derek, 2026-12-16: "Your boat should be blue." Read inside builders.
 */
export function hopePaint(): HopePaint {
  return {
    bottom: PALETTE.redDark,
    topsides: RAMPS.roof[1]!,
    strake: RAMPS.wall[5]!,
    rubbing: RAMPS.wood[7]!,
    rail: RAMPS.wood[5]!,
    inside: PALETTE.wood,
    sole: RAMPS.wood[3]!,
    seat: RAMPS.wood[5]!,
    post: RAMPS.wood[7]!,
    barrel: RAMPS.wood[1]!,
    rope: '#d9c08c',
  };
}

/** The same paint after the storm and the sand: faded and grimed, the same colours (a faded blue, a dulled cream). */
export function hopeWeathered(): HopePaint {
  return {
    ...hopePaint(),
    bottom: '#9a5a4f',
    topsides: '#93a3c4',
    strake: '#ddd3bf',
    inside: '#b08860',
    sole: '#8f6c4b',
    seat: '#bf9a72',
    rope: '#b9a37a',
  };
}

/** Where her mast steps and she is sat (hull units): set by `drawHope`. */
export const HOPE = {
  /** The mast's station, and its foot (on the sole) and its z there. */
  mastT: 0.66,
  mastZ: 0,
  sole: 0,
  /** The stern bench's top and its middle (the helmsman's seat). */
  seatY: 0,
  seatZ: 0,
  /** (Home 32) The middle thwart's top and its middle. */
  thwartY: 0,
  thwartZ: 0,
  /** Her stem head (the forestay's foot) and the transom's top. */
  stem: [0, 0, 0] as Vec3,
  stern: [0, 0, 0] as Vec3,
};

/** What to leave out: the wreck has lost her stores and her rudder. */
export interface HopeParts {
  stores?: boolean;
  rudder?: boolean;
  /** The ink group prefix (each mesh's own). */
  ink?: string;
}

/**
 * Draws her hull and fittings in her own units (the caller scales). Returns the hull's shape functions; the
 * mast is the caller's, at `HOPE.mastZ` from `HOPE.sole`.
 */
export function drawHope(b: MeshBuilder, paint: HopePaint, parts: HopeParts = {}): Hull {
  const spec = hopeSpec();
  const hull = drawHull(b, spec, { bottom: paint.bottom, topsides: paint.topsides, strake: paint.strake, rail: paint.rail, inside: paint.inside, sole: paint.sole });
  const sole = spec.sole;
  HOPE.sole = sole;
  HOPE.mastZ = hull.z(HOPE.mastT, sole);
  HOPE.stem = [0, hull.sheer(1), hull.z(1, hull.sheer(1))];
  HOPE.stern = [0, hull.sheer(0), hull.z(0, hull.sheer(0))];

  // The rubbing strake: a proud wooden band just under the sheer strake, following the sheer, both sides.
  b.with({ color: paint.rubbing, ink: 'rubbing' }, () => {
    const n = 14, out = 0.011, h = 0.016;
    const at = (t: number, y: number, o: number): Vec3 => [hull.outer(t, y) + o, y, hull.z(t, y)];
    const yOf = (t: number): number => hull.sheer(t) - spec.strake - 0.002;
    const ts = Array.from({ length: n + 1 }, (_, i) => 0.015 + (0.955 * i) / n);
    for (const side of [1, -1]) {
      const s = (p: Vec3): Vec3 => [p[0] * side, p[1], p[2]];
      for (let i = 0; i < n; i++) {
        const a = ts[i]!, c = ts[i + 1]!;
        const ya = yOf(a), yc = yOf(c);
        const nOut: Vec3 = [side, 0, 0], up: Vec3 = [0, 1, 0], dn: Vec3 = [0, -1, 0];
        face(b, [s(at(a, ya - h, out)), s(at(c, yc - h, out)), s(at(c, yc, out)), s(at(a, ya, out))], [nOut, nOut, nOut, nOut]);
        face(b, [s(at(a, ya, 0)), s(at(a, ya, out)), s(at(c, yc, out)), s(at(c, yc, 0))], [up, up, up, up]);
        face(b, [s(at(a, ya - h, 0)), s(at(a, ya - h, out)), s(at(c, yc - h, out)), s(at(c, yc - h, 0))], [dn, dn, dn, dn]);
      }
      for (const [t, dir] of [[ts[0]!, -1], [ts[n]!, 1]] as const) {
        const y = yOf(t);
        flat(b, [s(at(t, y - h, 0)), s(at(t, y - h, out)), s(at(t, y, out)), s(at(t, y, 0))], [0, 0, dir]);
      }
    }
  });

  // The stem post: proud of the bow from below the water to a little over the rail.
  b.with({ color: paint.post, ink: 'stem' }, () => {
    const top = hull.sheer(1) + 0.03;
    const zs = (y: number): number => hull.z(1, Math.min(y, hull.sheer(1)));
    prism(b, [[zs(-0.06) - 0.03, -0.06], [zs(-0.06) + 0.012, -0.06], [zs(top - 0.03) + 0.012, top], [zs(top - 0.03) - 0.016, top], [zs(0.04) - 0.03, 0.04]], () => 0.011);
  });

  // The foredeck, cambered, in the bow.
  b.with({ color: paint.seat, ink: 'foredeck' }, () => deck(b, hull, 0.86, 1, 0.012, 0.01, 4));

  // The thwarts: the mast thwart, a middle one, and the stern bench (wider: she is steered from it).
  b.with({ color: paint.seat, ink: 'thwarts' }, () => {
    thwart(b, hull, HOPE.mastT, 0.055, hull.sheer(HOPE.mastT) - 0.028, 0.018);
    HOPE.thwartY = hull.sheer(0.4) - 0.03;
    HOPE.thwartZ = hull.z(0.4, HOPE.thwartY);
    thwart(b, hull, 0.4, 0.05, HOPE.thwartY, 0.018);
  });
  const benchT = 0.1, benchY = hull.sheer(benchT) - 0.034;
  b.with({ color: paint.seat, ink: 'bench' }, () => thwart(b, hull, benchT, 0.11, benchY, 0.02));
  HOPE.seatY = benchY;
  HOPE.seatZ = hull.z(benchT + 0.03, benchY);

  if (parts.rudder !== false) {
    // The rudder: a blade on the transom in her strake's colour, its head over the rail, and the tiller.
    const s0 = hull.sheer(0);
    const zt = (y: number): number => hull.z(0, y);
    b.with({ color: paint.strake, ink: 'rudder' }, () => {
      prism(b, [[zt(-0.08) - 0.07, -0.08], [zt(-0.08) - 0.005, -0.08], [zt(s0) - 0.004, s0 + 0.03], [zt(s0) - 0.034, s0 + 0.03], [zt(0.02) - 0.075, 0.02]], () => 0.008);
    });
    b.with({ color: paint.post, ink: 'tiller' }, () => stick(b, [0, s0 + 0.02, zt(s0) - 0.02], [0, s0 + 0.045, HOPE.seatZ + 0.07], 0.016, 0.014));
  }

  if (parts.stores !== false) {
    // A small barrel on the bottom boards abreast the middle thwart, and a coil of rope forward of it.
    const bz = hull.z(0.5, sole);
    b.with({ color: paint.barrel, ink: 'barrel' }, () => {
      b.at(translation(0.075, 0, bz), () => b.lathe([[0.034, sole], [0.042, sole + 0.03], [0.042, sole + 0.055], [0.034, sole + 0.08], [0, sole + 0.08]], { segments: 8 }));
    });
    b.with({ color: RAMPS.wood[7]!, ink: 'barrel-hoops' }, () => {
      b.at(translation(0.075, 0, bz), () => {
        for (const y of [sole + 0.014, sole + 0.066]) b.lathe([[0.04, y - 0.006], [0.043, y + 0.006]], { segments: 8 });
      });
    });
    b.with({ color: paint.rope, ink: 'coil' }, () => {
      b.at(compose(translation(-0.07, sole + 0.004, hull.z(0.78, sole)), rotationX(0)), () =>
        b.lathe([[0.045, 0], [0.05, 0.012], [0.045, 0.022], [0.022, 0.022], [0.018, 0.012], [0.022, 0]], { segments: 10 }),
      );
    });
  }
  return hull;
}
