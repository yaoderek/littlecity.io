// The salvage barge: a floating workshop with a crane, that lifts what has sunk. Owner: Sea.
//
//   the hull    broad, square and flat, ochre with a dark foot, hardly pointed at all
//   on deck     a wide bare deck forward for what comes up; a cabin and a winch aft, a small funnel; a diver's helmet and hoses
//   the crane   two great red legs over her bow, stayed from aft, a chain and a hook hanging clear of the stem
//
// From above: an ochre raft with a red A reaching out ahead of it.

import type { Vec3 } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { ball } from '../../../kit';
import { stick } from '../../../boats/hull';
import { drawShipHull, shipShape, type ShipHullSpec } from '../../hull';
import { drawMast, line } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { coil, funnel, lamp, rudder, wheelhouse } from '../bits';
import { boatMast, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 4.5,
  beam: 2.1,
  draft: 0.22,
  widest: 0.5,
  widestY: 0.2,
  transom: 0.9,
  bowPoint: 0.24,
  stemRake: 0.35,
  transomRake: 0.2,
  round: 0.14,
  vee: 0.24,
  tumble: 0,
  rail: () => 0.44,
  decks: [{ t0: 0, t1: 1, y: 0.36 }],
  skin: 0.05,
  stations: [0, 0.06, 0.16, 0.3, 0.45, 0.6, 0.74, 0.84, 0.91, 0.95, 0.975, 0.99, 1],
};
const OCHRE = '#dca04a', RED = PALETTE.red, CREAM = RAMPS.wall[5]!;
const STACK = { x: -0.66, t: 0.1, top: 1.75 } as const;
/** The head of her crane (her frame): the hook hangs from it. */
export const CRANE: Vec3 = [0, 2.5, 2.75];

export const salvager: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.28, 2.35, 0.06, 0);
    const rig: ShipRig = {
      kind: 'salvager',
      spec,
      hull,
      stern: hull.z(0, 0.2) - 0.04,
      bow: hull.z(1, 0.4),
      halfBeam: spec.beam / 2,
      masts: [mast],
      sails: [],
      pennant: { at: onMast(mast, mast.head), length: 0.7 },
      ensign: null,
      gangway: [hull.outer(0.45, 0.44), 0.44, hull.z(0.45, 0.36)],
      lanterns: [],
      oars: null,
      crew: [[0.5, 0.36, hull.z(0.6, 0.36)], [-0.55, 0.36, hull.z(0.45, 0.36)], [0.2, 0.36, hull.z(0.72, 0.36)]],
      funnel: [STACK.x, STACK.top, hull.z(STACK.t, 0.36)],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: PALETTE.metal, boot: PALETTE.metal, hull: OCHRE, upper: OCHRE, wale: PALETTE.metal, rail: RAMPS.wood[7]!, deck: RAMPS.wood[0]!, bulkhead: OCHRE, cloth: CREAM, emblem: RED, spar: RED, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.07, wale: [0.26, 0.32], waleOut: 0.03 });
    rudder(b, hull, -0.18, 0.2);
    const z = (t: number): number => hull.z(t, 0.36);
    wheelhouse(b, { x: 0.3, z0: z(0.03), z1: z(0.2), w: 0.52, y0: 0.36, y1: 1.02, wall: CREAM, roof: RED, ink: 'house' });
    funnel(b, STACK.x, z(STACK.t), 0.36, STACK.top, 0.13, PALETTE.metal, OCHRE, 'funnel');
    // The crane: two legs from her shoulders to their head out over the bow, stays aft to the winch's post.
    const m = rig.masts[0]!, foot = z(0.74);
    b.with({ color: RED, pattern: PATTERN.none, ink: 'crane' }, () => {
      for (const s of [1, -1]) stick(b, [s * 0.86, 0.38, foot], [s * 0.05, CRANE[1], CRANE[2]], 0.11);
      for (const k of [0.36, 0.64]) {
        const x = 0.86 + (0.05 - 0.86) * k, y = 0.38 + (CRANE[1] - 0.38) * k, zz = foot + (CRANE[2] - foot) * k;
        stick(b, [-x, y, zz], [x, y, zz], 0.07);
      }
    });
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'block' }, () => ball(b, CRANE[0], CRANE[1], CRANE[2], 0.13, 0.13, 0.13, 9, 6));
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'chain' }, () => {
      line(b, CRANE, [0, 1.15, CRANE[2]], 0.035);
      // The hook: a bent iron.
      const p: Vec3[] = [[0, 1.15, CRANE[2]], [0, 0.95, CRANE[2]], [0, 0.82, CRANE[2] + 0.1], [0, 0.84, CRANE[2] + 0.22], [0, 0.96, CRANE[2] + 0.25]];
      for (let i = 0; i + 1 < p.length; i++) stick(b, p[i]!, p[i + 1]!, 0.06);
    });
    drawMast(b, m, liv.spar, liv.spar, 'mast');
    b.with({ color: liv.rope, ink: 'rigging' }, () => {
      for (const s of [1, -1]) line(b, [s * 0.03, 2.25, m.z], [s * 0.04, CRANE[1], CRANE[2]], 0.026);
      for (const s of [1, -1]) line(b, onMast(m, 2.2), [s * 0.95, 0.44, z(0.06)], 0.02);
    });
    // The winch, what it has brought up (a chest, a cannon, an anchor stock), hoses and the diver's helmet.
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'winch' }, () => {
      for (const s of [1, -1]) b.boxAt([s * 0.3, 0.36, z(0.36)], [0.08, 0.34, 0.3], { skip: ['bottom'] });
      b.at([0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0.56, z(0.36), 1], () => b.lathe([[0.12, -0.28], [0.12, 0.28]], { segments: 10 }));
    });
    b.with({ color: RAMPS.wood[7]!, pattern: PATTERN.none, ink: 'chest' }, () => b.boxAt([-0.5, 0.36, z(0.66)], [0.34, 0.2, 0.24], { skip: ['bottom'] }));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'gold' }, () => ball(b, -0.5, 0.56, z(0.66), 0.14, 0.07, 0.1, 9, 5));
    b.with({ color: '#c78a4b', pattern: PATTERN.none, ink: 'helmet' }, () => ball(b, 0.62, 0.49, z(0.42), 0.14, 0.15, 0.14, 10, 7));
    b.with({ color: PALETTE.glass, pattern: PATTERN.none, ink: 'helmet-glass' }, () => ball(b, 0.62, 0.5, z(0.42) + 0.1, 0.07, 0.07, 0.06, 8, 5));
    coil(b, 0.62, 0.36, z(0.56), 0.18, RED, 'hose');
    coil(b, -0.66, 0.36, z(0.44), 0.16);
    lamp(b, 0.3, 1.14, z(0.2) + 0.02, 0.07, 'light');
  },
  past: { stern: 0.2, bow: 0.05, beam: 0.06 },
  lastUp: ['crane', 'block', 'chain', 'funnel', 'funnel-band', 'funnel-top'],
};
