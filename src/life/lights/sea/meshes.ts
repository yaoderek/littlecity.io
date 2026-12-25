// The boat of chapter 3 mended, as meshes (design 8). Owner: Voyage. Placed by ./boat.system.ts.
//
//   hull     the wreck's own hull made good (Look 01: src/parts/lights/hope.ts, the drawing the storm's boat, the
//            wreck and this share): cream topsides, a blue sheer strake, a rubbing strake, a stem post, a foredeck,
//            her thwarts and stern bench, the rudder and tiller, a barrel and a coil of rope; a whole mast with
//            its truck, two shrouds and a forestay; a lantern at the masthead (drawn apart, lit: lanternMesh)
//   rig      the yard (yardMesh) and the sail hanging from it, turned together about the mast (braced to the
//            wind): the sail one canvas tone with two pencil seams and the settlers' red band, shaped as a square
//            sail fills and drawn at its fullest; the drawing squeezes it toward the yard to set it part way and
//            flat (its Z) by how much wind is in it, and flaps it when it luffs (./canvas.ts). Furled: a bundle
//            along the yard (furlMesh)
//   pennant  a long thin flag at the masthead, streaming downwind: the wind's face
//   dinghy   the little boat a settler rows ashore in to relight a beacon (her hull's lines, small)
//   stroke   a short white pencil stroke on the water: her wake (a V off the bow, a trail astern) and the
//            wind's streaks
//
// Frames: bow +Z, y = 0 at the waterline; the rig's origin on the mast at the yard; the pennant's at its luff.

import { scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, face, spar, stick, thwart } from '@/parts/actors/boats/hull';
import { drawHope, HOPE, hopePaint, hopeSpec } from '@/parts/lights/hope';
import { cached } from '@/parts/lights/art';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { CANVASES } from '@/parts/actors/ships/empire/canvas';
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
  /** (Home 32) Where two sit in her: at the tiller, a little to one side of it, and on the middle thwart, to the other. */
  sits: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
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
/** Her standing rigging. */
const ROPE = '#6b5a48';
/** Her mast's height over her sole (hull units). */
const MAST_TALL = 0.74;

/** The mended boat: her hull and fittings (src/parts/lights/hope.ts), her mast with its truck, two shrouds and a forestay. */
export function boatMesh(): MeshData {
  return cached('voyage-boat-3', () => {
    const b = new MeshBuilder({ ink: 'voyage-boat' });
    const S = WRECK_SCALE;
    b.at(scaling(S), () => {
      const hull = drawHope(b, hopePaint());
      const mz = HOPE.mastZ, foot = HOPE.sole;
      const top = foot + MAST_TALL;
      b.with({ color: RAMPS.wood[5]!, ink: 'mast' }, () => spar(b, 0, mz, foot, top, 0.019, 0.013, 8));
      // The truck on the masthead.
      b.with({ color: RAMPS.wood[7]!, ink: 'truck' }, () => b.at(translation(0, 0, mz), () => b.lathe([[0.019, top], [0.02, top + 0.012], [0, top + 0.016]], { segments: 8 })));
      // Two shrouds to her rails a little aft of the mast, and the forestay to her stem head.
      b.with({ color: ROPE, ink: 'rigging' }, () => {
        const t = HOPE.mastT - 0.13, y = hull.sheer(t);
        for (const side of [1, -1]) stick(b, [side * 0.012, top - 0.05, mz - 0.004], [side * (hull.outer(t, y) - 0.004), y + 0.004, hull.z(t, y)], 0.0055);
        stick(b, [0, top - 0.04, mz + 0.012], [0, HOPE.stem[1] + 0.02, HOPE.stem[2] - 0.01], 0.0055);
      });
      RIG.mastZ = mz * S;
      RIG.yardY = (top - 0.035) * S;
      RIG.headY = (top + 0.03) * S;
      RIG.seat = { z: HOPE.seatZ * S, y: HOPE.seatY * S };
      RIG.sits = [{ x: 0.07 * S, y: HOPE.seatY * S, z: HOPE.seatZ * S }, { x: -0.05 * S, y: HOPE.thwartY * S, z: HOPE.thwartZ * S }];
      RIG.bow = HOPE.stem[2] * S;
      RIG.stern = HOPE.stern[2] * S;
      RIG.free = hull.sheer(0.5) * S;
    });
    return b.build();
  });
}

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

/** How deep her sail bellies at its fullest (world units, at its middle): the instance's Z scale says how full it is. */
export const SAIL_BELLY = 0.46;

/**
 * Her square sail, hanging −Y from its yard at the origin and bellying +Z: whole (`torn` 0) or with that many rents
 * (up to `SAIL_RENTS`); with its yard (`yard`, the storm's) or without (the mended boat's yard is its own instance,
 * so squeezing the cloth flat never squeezes the yard).
 *
 * Shaped as a square sail fills: a little wider at the foot than at the head, the foot lifted in the middle, the
 * cloth deepest a little below the middle and held flat along the yard; soft normals, so the belly reads as a
 * gradient of light across the cloth, and no crease is inked. The foot and the leeches carry a little wind sway:
 * set, the cloth always flutters a touch.
 */
export function sailMesh(torn = 0, yard = true, canvas = 0): MeshData {
  boatMesh();
  const n = Math.max(0, Math.min(RENTS.length, Math.floor(torn)));
  return cached(`voyage-sail-3${yard ? '' : '-bare'}${n === 0 ? '' : `-torn${n}`}${canvas ? `-c${canvas}` : ''}`, () => {
    // (Sea 42) `canvas`: a treasure's cloth instead of her own (its cloths in turn, up and down).
    const look = CANVASES[canvas] ?? null;
    const tone = (i: number, j: number): string => (look ? (i % 2 ? look.emblem : look.cloth) : j === 4 ? PALETTE.red : CANVAS);
    const b = new MeshBuilder({ ink: 'voyage-sail' });
    const W = RIG.half, H = RIG.drop;
    const rows = 6, cols = 6;
    const rents = RENTS.slice(0, n);
    const depth = (u: number, v: number): number => {
      const across = Math.sin(Math.PI * u) ** 0.85 * (1 - 0.25 * v) + 0.25 * v;
      const down = 0.1 + 0.9 * Math.sin(Math.PI * 0.78 * v);
      return SAIL_BELLY * across * down;
    };
    const flatAt = (u: number, v: number): [number, number] => [(-W + 2 * W * u) * (0.95 + 0.09 * v + 0.05 * Math.sin(Math.PI * v)), -v * H * (1 - 0.12 * Math.sin(Math.PI * u) * v ** 3)];
    const at = (u: number, v: number, sheet: number): Vec3 => {
      const [x, y] = flatAt(u, v);
      return [x, y, 0.03 + depth(u, v) + sheet * 0.006];
    };
    // Soft normals: the surface's own, its slope a little steepened so the belly reads as light across the cloth
    // even from astern; turned to the sheet's side.
    const normal = (u: number, v: number, sheet: number): Vec3 => {
      const e = 0.01;
      const [x0] = flatAt(u - e, v), [x1] = flatAt(u + e, v), [, ya] = flatAt(u, v - e), [, yb] = flatAt(u, v + e);
      const dx = (depth(u + e, v) - depth(u - e, v)) / (x1 - x0 || 1e-6);
      const dy = (depth(u, v + e) - depth(u, v - e)) / (yb - ya || 1e-6);
      const k = 2 * Math.sign(sheet);
      const nx = -dx * k, ny = -dy * k, nz = Math.sign(sheet);
      const l = Math.hypot(nx, ny, nz);
      return [nx / l, ny / l, nz / l];
    };
    const sway = (_u: number, v: number): number => 0.12 + 0.3 * v * v;
    const quad = (pts: [number, number][], sheet: number, dz = 0): void => {
      const p = pts.map(([u, v]): Vec3 => {
        const q = at(u, v, sheet);
        return [q[0], q[1], q[2] + dz];
      });
      face(b, p, pts.map(([u, v]) => normal(u, v, sheet)));
    };
    b.with({ ink: 'sail', pattern: PATTERN.none, sway: (_x, y) => sway(0, Math.min(1, Math.max(0, -y / H))) }, () => {
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          b.setColor(tone(i, j));
          if (rents.some((r) => i >= r.i0 && i <= r.i1 && j >= r.j0 && j <= r.j1)) continue;
          const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows;
          for (const sheet of [1, -1]) quad([[u0, v0], [u0, v1], [u1, v1], [u1, v0]], sheet);
        }
      }
      // Each rent: the cloth between its box and a ragged hole (eight points round the box, each pulled a
      // different way toward the middle), on both sides.
      for (const r of rents) {
        b.setColor(look ? look.cloth : r.j0 <= 4 && r.j1 >= 4 ? PALETTE.red : CANVAS);
        const u0 = r.i0 / cols, u1 = (r.i1 + 1) / cols, v0 = r.j0 / rows, v1 = (r.j1 + 1) / rows;
        const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
        const box: [number, number][] = [[u0, v0], [um, v0], [u1, v0], [u1, vm], [u1, v1], [um, v1], [u0, v1], [u0, vm]];
        const hole = box.map(([u, v], k): [number, number] => [um + (u - um) * r.pull[k]!, vm + (v - vm) * r.pull[k]!]);
        for (let k = 0; k < 8; k++) {
          const a = box[k]!, c = box[(k + 1) % 8]!, d = hole[(k + 1) % 8]!, e = hole[k]!;
          for (const sheet of [1, -1]) quad([a, e, d, c], sheet);
        }
        // The torn cloth hanging from the hole's head, a darker tone, a little off the sail.
        b.setColor(look ? look.emblem : FLAP);
        const h0 = hole[0]!, h2 = hole[2]!, tip: [number, number] = [um + (u1 - u0) * 0.08, vm + (v1 - vm) * 0.35];
        const lift = (p: Vec3, dz: number): Vec3 => [p[0], p[1], p[2] + dz];
        b.tri(lift(at(h0[0], h0[1], 1), 0.03), lift(at(tip[0], tip[1], 1), 0.06), lift(at(h2[0], h2[1], 1), 0.03));
        b.tri(lift(at(h2[0], h2[1], 1), 0.02), lift(at(tip[0], tip[1], 1), 0.05), lift(at(h0[0], h0[1], 1), 0.02));
      }
    });
    // Five seams in pencil down the cloth, one between each two cloths (on the mesh's own columns, so no seam
    // ever sinks into the cloth's facets): their curve draws the belly.
    b.with({ color: look?.seam ?? SEAM, ink: 'seams', pattern: PATTERN.none, sway: (_x, y) => sway(0, Math.min(1, Math.max(0, -y / H))) }, () => {
      for (let c = 1; c < cols; c++) {
        const u = c / cols;
        for (let j = 0; j < rows; j++) {
          const v0 = j / rows, v1 = (j + 1) / rows;
          if (rents.some((r) => u * cols > r.i0 - 0.01 && u * cols < r.i1 + 1.01 && j >= r.j0 && j <= r.j1)) continue;
          for (const sheet of [2.5, -2.5]) quad([[u - 0.006, v0], [u - 0.006, v1], [u + 0.006, v1], [u + 0.006, v0]], sheet);
        }
      }
    });
    if (yard) b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-W - 0.06, 0.02, 0], [W + 0.06, 0.02, 0], 0.045));
    return b.build();
  });
}

/** Her yard alone (the mended boat's: its own instance, braced with the sail and never squeezed with it). */
export function yardMesh(): MeshData {
  boatMesh();
  return cached('voyage-yard', () => {
    const b = new MeshBuilder({ ink: 'voyage-yard' });
    b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-RIG.half - 0.06, 0.02, 0], [RIG.half + 0.06, 0.02, 0], 0.045));
    return b.build();
  });
}

/** The furled sail: a bundle lashed along the yard, and the yard (`yard` false: the bundle alone). */
export function furlMesh(yard = true, canvas = 0): MeshData {
  boatMesh();
  return cached(`${yard ? 'voyage-furl-2' : 'voyage-furl-bare'}${canvas ? `-c${canvas}` : ''}`, () => {
    const b = new MeshBuilder({ ink: 'voyage-furl' });
    if (yard) b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-RIG.half - 0.06, 0.02, 0], [RIG.half + 0.06, 0.02, 0], 0.045));
    b.with({ color: CANVASES[canvas]?.cloth ?? CANVAS, ink: 'furl', pattern: PATTERN.none }, () => stick(b, [-RIG.half * 0.95, -0.07, 0.04], [RIG.half * 0.95, -0.07, 0.04], 0.11, 0.1));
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
    const spec = { ...hopeSpec(), sole: 0.05 };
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
  return cached('voyage-stroke-2', () => {
    // (Look 03: the ink id is the terrain's sea's own, as a glint's is below. With a pen line round it a thin stroke
    // was mostly its outline: in wind and rain the water was covered in dark commas.)
    const b = new MeshBuilder({ ink: 'terrain' });
    b.with({ color: PALETTE.white, ink: 'sea', pattern: PATTERN.none }, () => {
      const pts: [number, number][] = [[0, 0], [0.2, 0.5], [0.5, 1], [0.8, 0.6], [1, 0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [z0, w0] = pts[i]!, [z1, w1] = pts[i + 1]!;
        b.quad([-0.5 * w0, 0, z0], [-0.5 * w1, 0, z1], [0.5 * w1, 0, z1], [0.5 * w0, 0, z0]);
      }
    });
    return b.build();
  });
}

/**
 * A whitecap (Sea, order 03b; redrawn by Look 03): a short pale crest lying on the water, 1 long along +Z, breaking
 * toward +X (1 wide at its middle, its line bowed forward like a crest's, ragged along its breaking edge). The caller
 * scales it. It is the water's own white, as the sea's wavelets and glints are: the sea's ink id, no pen line and no
 * pencil under it (outlined and underlined, each was a white leaf stuck on the water).
 */
export function capMesh(): MeshData {
  return cached('voyage-cap-2', () => {
    const b = new MeshBuilder({ ink: 'terrain' });
    const at: [number, number][] = [[0, 0.05], [0.08, 0.5], [0.2, 0.62], [0.3, 0.95], [0.42, 0.7], [0.55, 1], [0.68, 0.72], [0.8, 0.8], [0.92, 0.4], [1, 0.05]];
    const bow = (z: number): number => 1.1 * (1 - (2 * z - 1) ** 2);
    b.with({ color: PALETTE.white, ink: 'sea', pattern: PATTERN.none }, () => {
      for (let i = 0; i < at.length - 1; i++) {
        const [z0, w0] = at[i]!, [z1, w1] = at[i + 1]!;
        b.quad([bow(z0), 0, z0], [bow(z1), 0, z1], [bow(z1) + w1, 0, z1], [bow(z0) + w0, 0, z0]);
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
  return cached('voyage-spray-2', () => {
    // (Look 03: the sea's own ink id, as the glints: white water thrown up, never a ring of outlined balls.)
    const b = new MeshBuilder({ ink: 'terrain' });
    b.with({ color: PALETTE.white, ink: 'sea', pattern: PATTERN.none }, () => {
      b.lathe([[0.3, -0.4], [0.47, -0.2], [0.5, 0], [0.47, 0.2], [0.3, 0.4], [0, 0.5]], { segments: 6, capBottom: true });
    });
    return b.build();
  });
}
