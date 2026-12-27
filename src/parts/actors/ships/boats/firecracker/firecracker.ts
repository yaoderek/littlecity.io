// The Firecracker: a festival barge that goes to war (Fighting 44). Owner: Fighting.
//
//   the hull    low and broad, red as a lacquered box, a broad gold band and a gold rail, a gold sun on either bow
//   amidships   a round gold turntable; the fan of rocket tubes that turns on it is drawn by her own system, live
//               (src/life/lights/sea/firecracker), for it turns and its tubes empty and fill
//   aft         a red house with a gold roof turned up at its corners, a short mast, one battened sail in red and gold
//   lanterns    round paper ones, lit, on lines from her mast to her bow and down both quarters
//
// From above: a red leaf edged with gold, a fan of pale tubes across it, a striped sail behind.

import { rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { ball } from '../../../kit';
import { drawShipHull, shipShape, smooth, wale, type ShipHullSpec } from '../../hull';
import { drawMast, line } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { cask, coil, rudder } from '../bits';
import { boatMast, mainsail, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 5.3,
  beam: 1.9,
  draft: 0.24,
  widest: 0.46,
  widestY: 0.3,
  transom: 0.72,
  bowPoint: 0.62,
  stemRake: 0.55,
  transomRake: 0.3,
  round: 0.3,
  vee: 0.6,
  tumble: 0,
  rail: (t) => 0.46 + 0.3 * smooth((t - 0.78) / 0.22) + 0.22 * smooth((0.2 - t) / 0.2),
  decks: [{ t0: 0, t1: 1, y: 0.32 }],
  skin: 0.05,
  stations: [0, 0.05, 0.11, 0.18, 0.28, 0.4, 0.52, 0.64, 0.74, 0.82, 0.88, 0.93, 0.97, 1],
};
const RED = '#cf4435', DEEP = '#8f2f2e', GOLD = '#f0bd4e', CREAM = '#fbf0d8', LIT = '#ff9a5c';
const DECK = 0.32;
export const FIRECRACKER_STRIPES = [GOLD, RED, RED, GOLD, RED, RED, GOLD, RED, RED, GOLD] as const;

/** Where her fan of tubes turns: over her deck, ahead of her middle (her own frame). */
export const FAN: { y: number; z: number } = { y: DECK + 0.13, z: 0.42 };

/** A paper lantern hung at a point: round, ribbed, a gold cap and a tassel; lit from within. */
export function paperLantern(b: MeshBuilder, p: Vec3, r: number, ink: string): void {
  b.at(translation(p[0], p[1], p[2]), () => {
    b.with({ color: LIT, pattern: PATTERN.glow, ink }, () => b.lathe([[r * 0.45, -r * 0.8], [r * 0.9, -r * 0.45], [r, 0], [r * 0.9, r * 0.45], [r * 0.45, r * 0.8]], { segments: 9 }));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: `${ink}-gold` }, () => {
      b.lathe([[r * 0.5, r * 0.76], [r * 0.5, r * 1.02], [0, r * 1.02]], { segments: 7 });
      b.lathe([[0, -r * 1.7], [r * 0.2, -r * 1.5], [r * 0.24, -r * 0.8], [r * 0.5, -r * 0.78]], { segments: 6 });
    });
  });
}

/** A line of lanterns from a to c, hanging `sag` in its middle. */
function garland(b: MeshBuilder, a: Vec3, c: Vec3, sag: number, n: number, r: number, ink: string): void {
  const at = (u: number): Vec3 => [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (c[2] - a[2]) * u];
  b.with({ color: DEEP, ink: 'rigging' }, () => {
    for (let i = 0; i < 8; i++) line(b, at(i / 8), at((i + 1) / 8), 0.013);
  });
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.8) / (n + 0.6));
    paperLantern(b, [p[0], p[1] - r * 1.05, p[2]], r, ink);
  }
}

export const firecracker: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.27, 3.5, 0.075, 0.04);
    const rig: ShipRig = {
      kind: 'firecracker',
      spec,
      hull,
      stern: hull.z(0, 0.3) - 0.04,
      bow: hull.z(1, 0.5) + 0.02,
      halfBeam: spec.beam / 2,
      masts: [mast],
      sails: [mainsail(mast, 1.12, { up: 1.95, aft: 1.5, top: 0.62, belly: 0.14, roach: 0.2, order: 0, lift: 0.1 })],
      pennant: { at: onMast(mast, mast.head), length: 0.9 },
      ensign: null,
      gangway: [hull.outer(0.4, 0.46), 0.46, hull.z(0.4, DECK)],
      lanterns: [],
      oars: null,
      crew: [[0.55, DECK, hull.z(0.36, DECK)], [-0.5, DECK, hull.z(0.8, DECK)]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: DEEP, boot: CREAM, hull: RED, upper: RED, wale: GOLD, rail: GOLD, deck: RAMPS.wood[5]!, bulkhead: RED, cloth: RED, seam: DEEP, emblem: GOLD, spar: DEEP, rope: DEEP, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.07, wale: [0.24, 0.33], waleOut: 0.04 });
    wale(b, hull, 0.4, 0.425, 0.012, 0.03, 0.96, CREAM, 'band');
    rudder(b, hull, -0.2, 0.24, DEEP);
    const z = (t: number): number => hull.z(t, DECK);
    // A gold sun on either bow, its rays standing out from it.
    for (const s of [1, -1]) {
      const t = 0.8, y = 0.44, x = s * (hull.outer(t, y) + 0.012);
      const turn = Math.atan2(hull.outer(t - 0.05, y) - hull.outer(t + 0.05, y), hull.z(t + 0.05, y) - hull.z(t - 0.05, y));
      b.at(translation(x, y, hull.z(t, y)), () => b.at(rotationY(-s * turn), () => b.at(rotationZ(s > 0 ? -Math.PI / 2 : Math.PI / 2), () => {
        b.with({ color: GOLD, pattern: PATTERN.none, ink: `sun${s}` }, () => b.lathe([[0.15, 0], [0.13, 0.03], [0, 0.04]], { segments: 14 }));
      })));
    }
    // The turntable her fan stands on, a ring of gold studs round it.
    b.at(translation(0, DECK, FAN.z), () => {
      b.with({ color: DEEP, pattern: PATTERN.none, ink: 'table' }, () => b.lathe([[0.66, 0], [0.66, 0.06], [0.58, 0.09], [0, 0.09]], { segments: 22 }));
      b.with({ color: GOLD, pattern: PATTERN.none, ink: 'table-gold' }, () => b.lathe([[0.5, 0.09], [0.5, 0.125], [0.4, 0.125], [0.4, 0.09]], { segments: 22 }));
    });
    // Crates of powder and spare rockets by it, her crew's tubs.
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'crates' }, () => {
      b.boxAt([0.6, DECK, z(0.32)], [0.26, 0.2, 0.34], { skip: ['bottom'] });
      b.boxAt([-0.6, DECK, z(0.36)], [0.26, 0.16, 0.42], { skip: ['bottom'] });
    });
    b.with({ color: RED, ink: 'casks' }, () => {
      for (const s of [1, -1]) cask(b, s * 0.34, DECK, z(0.85), 0.11, 0.24);
    });
    coil(b, 0, DECK, z(0.92), 0.12);
    // The house aft: red walls, lit windows, a gold roof turned up at its four corners.
    const h0 = z(0.045), h1 = z(0.2), w = 0.46, top = DECK + 0.62;
    b.with({ color: RED, pattern: PATTERN.none, ink: 'house' }, () => b.box([-w, DECK, h0], [w, top, h1], { skip: ['bottom'] }));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'house-lights' }, () => {
      for (const s of [1, -1]) b.boxAt([s * (w + 0.004), DECK + 0.24, (h0 + h1) / 2], [0.012, 0.2, 0.34]);
      b.boxAt([0, DECK + 0.24, h1 + 0.004], [0.42, 0.2, 0.012]);
    });
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'roof' }, () => {
      const o = 0.16, ridge = top + 0.3, mz = (h0 + h1) / 2;
      const c = (x: number, zz: number): Vec3 => [x, top + 0.07, zz];
      const corners: Vec3[] = [c(-w - o, h1 + o), c(w + o, h1 + o), c(w + o, h0 - o), c(-w - o, h0 - o)];
      const low: Vec3[] = [[-w, top - 0.02, h1 + 0.02], [w, top - 0.02, h1 + 0.02], [w, top - 0.02, h0 - 0.02], [-w, top - 0.02, h0 - 0.02]];
      const r0: Vec3 = [-w * 0.55, ridge, mz], r1: Vec3 = [w * 0.55, ridge, mz];
      b.polygon([low[0]!, low[1]!, r1, r0]);
      b.polygon([low[2]!, low[3]!, r0, r1]);
      b.polygon([low[1]!, low[2]!, r1]);
      b.polygon([low[3]!, low[0]!, r0]);
      // (Its eaves: from the wall's head out and up to the corners, both sides of the sheet.)
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4, quad: Vec3[] = [corners[i]!, corners[k]!, low[k]!, low[i]!];
        b.polygon(quad);
        b.polygon([...quad].reverse().map(([x, y, zz]): Vec3 => [x, y - 0.02, zz]));
      }
    });
    // Her mast, its battens' lines, and the lanterns.
    const m = rig.masts[0]!;
    drawMast(b, m, liv.spar, GOLD, 'mast');
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'mast' }, () => {
      const t = onMast(m, m.head);
      ball(b, t[0], t[1] + 0.05, t[2], 0.09, 0.09, 0.09, 8, 5);
    });
    const head = onMast(m, 3.3), stem: Vec3 = [0, hull.rail(1) + 0.34, hull.z(1, 0.6) - 0.1];
    b.with({ color: GOLD, ink: 'staff' }, () => line(b, [0, hull.rail(1) - 0.1, stem[2]], [0, stem[1] + 0.04, stem[2]], 0.05));
    garland(b, head, stem, 0.42, 6, 0.145, 'lanterns');
    for (const s of [1, -1]) garland(b, head, [s * hull.outer(0.02, 0.6), hull.rail(0.02) + 0.02, hull.z(0.02, 0.6)], 0.16, 3, 0.115, `lanterns${s}`);
    // (And one hung over either rail amidships, on a bent gold pole.)
    for (const s of [1, -1]) {
      const t = 0.62, y = hull.rail(t), x = s * hull.outer(t, y), zz = hull.z(t, y);
      b.with({ color: GOLD, ink: 'staff' }, () => {
        line(b, [x * 0.97, y - 0.04, zz], [x * 1.04, y + 0.44, zz], 0.035);
        line(b, [x * 1.04, y + 0.44, zz], [x * 1.04 + s * 0.14, y + 0.48, zz], 0.03);
      });
      paperLantern(b, [x * 1.04 + s * 0.14, y + 0.33, zz], 0.115, `lamp${s}`);
    }
  },
  past: { stern: 0.24, bow: 0.05, beam: 0.16 },
  lastUp: ['table', 'table-gold', 'staff', 'lanterns', 'lanterns-gold', 'lanterns1', 'lanterns-1', 'lanterns1-gold', 'lanterns-1-gold', 'lamp1', 'lamp-1', 'lamp1-gold', 'lamp-1-gold'],
};

/** How many tubes a fan of `n` spreads over (radians), how high they stand, and how long one is. */
const SPREAD = 1.02, RISE = 0.72, LONG = 0.98, BORE = 0.115;
/** Where tube `i` of `n` stands in the fan's own frame (+Z ahead): its foot, and the way it points (yaw, up). */
export function tubeAt(i: number, n: number): { foot: Vec3; yaw: number; up: number; dir: Vec3; mouth: Vec3 } {
  const u = n > 1 ? i / (n - 1) - 0.5 : 0, yaw = -u * SPREAD, up = RISE;
  const dir: Vec3 = [Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)];
  // (Their feet stand side by side across the table, so no tube runs into its neighbour.)
  const foot: Vec3 = [-u * (n - 1) * 0.245, 0.1, -0.3 + 0.2 * Math.cos(yaw * 1.6)];
  return { foot, yaw, up, dir, mouth: [foot[0] + dir[0] * LONG, foot[1] + dir[1] * LONG, foot[2] + dir[2] * LONG] };
}

/** The fan of `n` tubes, turning about the origin, pointing ahead to +Z. */
export function drawFan(b: MeshBuilder, n: number): void {
  // The cradle: a gold bar across under them, and a red shoulder at either end.
  const wide = ((n - 1) / 2) * 0.245 + 0.2;
  b.with({ color: DEEP, pattern: PATTERN.none, ink: 'cradle' }, () => b.boxAt([0, 0, -0.1], [wide * 2 - 0.1, 0.14, 0.34], { skip: ['bottom'] }));
  b.with({ color: GOLD, pattern: PATTERN.none, ink: 'cradle-gold' }, () => {
    for (const s of [1, -1]) b.boxAt([s * wide, 0, -0.06], [0.08, 0.42, 0.44], { skip: ['bottom'] });
    b.box([-wide, 0.34, 0.1], [wide, 0.41, 0.17]);
  });
  for (let i = 0; i < n; i++) {
    const t = tubeAt(i, n);
    b.at(translation(t.foot[0], t.foot[1], t.foot[2]), () => b.at(rotationY(t.yaw), () => b.at(rotationX(Math.PI / 2 - t.up), () => {
      b.with({ color: CREAM, pattern: PATTERN.none, ink: `tube${i}` }, () => b.lathe([[0, 0], [BORE, 0], [BORE, LONG], [BORE * 0.78, LONG], [BORE * 0.78, LONG - 0.24]], { segments: 12 }));
      b.with({ color: '#4b2a2c', pattern: PATTERN.none, ink: `bore${i}` }, () => b.lathe([[BORE * 0.78, LONG - 0.24], [0, LONG - 0.24]], { segments: 12 }));
      b.with({ color: RED, pattern: PATTERN.none, ink: `ring${i}` }, () => {
        for (const y of [0.12, 0.44]) b.lathe([[BORE + 0.002, y], [BORE + 0.02, y + 0.01], [BORE + 0.02, y + 0.13], [BORE + 0.002, y + 0.14]], { segments: 12 });
      });
      b.with({ color: GOLD, pattern: PATTERN.none, ink: `lip${i}` }, () => b.lathe([[BORE + 0.002, LONG - 0.09], [BORE + 0.03, LONG - 0.08], [BORE + 0.03, LONG - 0.005], [BORE + 0.002, LONG]], { segments: 12 }));
    })));
  }
}
