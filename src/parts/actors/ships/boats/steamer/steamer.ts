// The paddle steamer: a white boat with a great red wheel on either side. Owner: Sea.
//
//   the hull    long and slim, white over a blue foot, her guards standing out round the wheels
//   amidships   a paddle wheel each side in a red box with a gold sun on it, and between them the engine house
//   above       a long saloon with lit windows, a wheelhouse on its roof, one tall red funnel with a white band
//   the rig     none: a short mast at the bow for her flag
//
// From above: a white cross, red at its two arms, smoke lying astern.

import { rotationZ, translation } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { drawShipHull, shipShape, wale, type ShipHullSpec } from '../../hull';
import { drawMast, line } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { coil, funnel, railing, rudder, wheelhouse } from '../bits';
import { boatMast, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 5.4,
  beam: 1.3,
  draft: 0.24,
  widest: 0.48,
  widestY: 0.24,
  transom: 0.6,
  bowPoint: 0.85,
  stemRake: 0.3,
  transomRake: 0.25,
  round: 0.25,
  vee: 0.7,
  tumble: 0,
  rail: (t) => 0.42 + 0.16 * t ** 3 + 0.05 * (1 - t) ** 2,
  decks: [{ t0: 0, t1: 1, y: 0.32 }],
  skin: 0.04,
  stations: [0, 0.05, 0.12, 0.22, 0.34, 0.46, 0.58, 0.7, 0.8, 0.88, 0.93, 0.97, 1],
};
const RED = RAMPS.roof[0]!, BLUE = RAMPS.roof[1]!, WHITE = PALETTE.white;
/** The wheels: their middle's height, their radius, and the box from her side out. */
const WHEEL = { t: 0.47, y: 0.34, r: 0.72, in: 0.66, out: 1.12 } as const;
const STACK = { t: 0.56, top: 2.5 } as const;

export const steamer: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.84, 2.1, 0.04, 0.05);
    const rig: ShipRig = {
      kind: 'steamer',
      spec,
      hull,
      stern: hull.z(0, 0.2) - 0.05,
      bow: hull.z(1, 0.4) + 0.02,
      halfBeam: WHEEL.out,
      masts: [mast],
      sails: [],
      pennant: { at: onMast(mast, mast.head), length: 0.9 },
      ensign: { at: [0, spec.rail(0) + 0.5, hull.z(0, 0.4) - 0.02], length: 0.5 },
      gangway: [hull.outer(0.28, 0.42), 0.42, hull.z(0.28, 0.32)],
      lanterns: [],
      oars: null,
      crew: [[0.35, 0.32, hull.z(0.74, 0.32)], [-0.4, 0.32, hull.z(0.12, 0.32)]],
      funnel: [0, STACK.top, hull.z(STACK.t, 0.3)],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: BLUE, boot: BLUE, hull: WHITE, upper: WHITE, wale: RED, rail: RAMPS.wood[2]!, deck: RAMPS.wood[5]!, bulkhead: WHITE, cloth: WHITE, emblem: RED, spar: RAMPS.wood[7]!, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.08, wale: [0.27, 0.31], waleOut: 0.02 });
    wale(b, hull, 0.36, 0.39, 0.01, 0.03, 0.95, BLUE, 'band');
    rudder(b, hull, -0.2, 0.22);
    const z = (t: number): number => hull.z(t, 0.32), zw = z(WHEEL.t);
    for (const s of [1, -1]) {
      const across = (r0: number, y0: number, r1: number, y1: number): (readonly [number, number])[] => [[r0, y0], [r1, y1]];
      // The box over the wheel: a drum cut off at the guards, a gold sun on its face; the wheel's floats below it.
      b.at(translation(s * WHEEL.in, WHEEL.y, zw), () => b.at(rotationZ(s > 0 ? -Math.PI / 2 : Math.PI / 2), () => {
        const w = WHEEL.out - WHEEL.in, half = { start: s > 0 ? Math.PI / 2 : -Math.PI / 2, sweep: Math.PI };
        b.with({ color: RED, pattern: PATTERN.none, ink: `box${s}` }, () => b.lathe([...across(WHEEL.r, 0, WHEEL.r, w), [0, w]], { segments: 14, ...half }));
        b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: `sun${s}` }, () => b.lathe([[0.3, w + 0.012], [0, w + 0.02]], { segments: 12, ...half }));
        b.with({ color: RAMPS.wood[7]!, pattern: PATTERN.none, ink: `wheel${s}` }, () => b.lathe([[WHEEL.r * 0.55, 0.06], [WHEEL.r * 0.55, w - 0.06]], { segments: 10 }));
      }));
      b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.none, ink: `floats${s}` }, () => {
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * (1.04 + (0.92 * i) / 6), c = Math.cos(a) * 0.62, y = Math.sin(a) * 0.62;
          b.at([1, 0, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0, s * ((WHEEL.in + WHEEL.out) / 2), WHEEL.y + y, zw + c, 1], () => b.box([-0.19, -0.018, -0.1], [0.19, 0.018, 0.1]));
        }
      });
      // The guards: a shelf standing out from her side fore and aft of the box.
      b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.none, ink: `guards${s}` }, () => {
        const x0 = 0.52, x1 = WHEEL.out - 0.06;
        for (const [a, c] of [[zw - WHEEL.r - 0.36, zw - WHEEL.r], [zw + WHEEL.r, zw + WHEEL.r + 0.36]] as const) b.box([s > 0 ? x0 : -x1, 0.34, a], [s > 0 ? x1 : -x0, 0.4, c]);
      });
    }
    // The saloon, its lit windows, its roof, the wheelhouse on it.
    const s0 = z(0.14), s1 = z(0.7);
    b.with({ color: WHITE, pattern: PATTERN.none, ink: 'saloon' }, () => b.box([-0.42, 0.32, s0], [0.42, 0.78, s1], { skip: ['bottom'] }));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'saloon-lights' }, () => {
      for (const s of [1, -1]) for (let i = 0; i < 7; i++) b.boxAt([s * 0.424, 0.5, s0 + 0.24 + ((s1 - s0 - 0.48) * i) / 6], [0.012, 0.15, 0.16]);
    });
    b.with({ color: RAMPS.wall[5]!, pattern: PATTERN.none, ink: 'saloon-roof' }, () => b.box([-0.5, 0.78, s0 - 0.08], [0.5, 0.83, s1 + 0.08]));
    railing(b, [[0.46, 0.83, s0], [0.46, 0.83, (s0 + zw) / 2], [0.46, 0.83, zw - 0.2]], 0.14, WHITE, 'rails1');
    railing(b, [[-0.46, 0.83, s0], [-0.46, 0.83, (s0 + zw) / 2], [-0.46, 0.83, zw - 0.2]], 0.14, WHITE, 'rails-1');
    wheelhouse(b, { z0: z(0.63), z1: z(0.71), w: 0.24, y0: 0.83, y1: 1.22, wall: WHITE, roof: RED, ink: 'house' });
    funnel(b, 0, z(STACK.t), 0.83, STACK.top, 0.17, RED, WHITE, 'funnel');
    // Seats on the roof aft, a coil forward.
    b.with({ color: BLUE, ink: 'seats' }, () => {
      for (const t of [0.2, 0.28, 0.36]) b.boxAt([0, 0.83, z(t)], [0.5, 0.09, 0.14], { skip: ['bottom'] });
    });
    coil(b, 0.12, 0.32, z(0.9), 0.1);
    const m = rig.masts[0]!;
    drawMast(b, m, liv.spar, liv.spar, 'mast');
    b.with({ color: liv.spar, ink: 'staff' }, () => line(b, [0, 0.4, hull.z(0, 0.4) + 0.04], [0, spec.rail(0) + 0.72, hull.z(0, 0.4) - 0.04], 0.025));
    b.with({ color: liv.rope, ink: 'rigging' }, () => {
      line(b, onMast(m, 1.95), [0, hull.rail(1), hull.z(1, 0.55)], 0.014);
      line(b, onMast(m, 1.95), [0, STACK.top - 0.2, z(STACK.t) + 0.17], 0.014);
    });
  },
  past: { stern: 0.2, bow: 0.05, beam: 0.03 },
  lastUp: ['funnel', 'funnel-band', 'funnel-top', 'staff'],
};
