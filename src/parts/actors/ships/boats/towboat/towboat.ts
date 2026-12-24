// The tug: small, stout and strong, black tyres all round her. Owner: Sea.
//
//   the hull    as broad as she can be for her length, deep green over red, a thick rubbing strake, a fat pudding at her bow
//   on deck     a cream wheelhouse well forward and a tall yellow funnel behind it; aft, bare deck, the towing hook under its
//               arch, and a great drum of rope
//   the rig     none: a light on a short mast
//
// From above: a green thimble ringed with black, yellow in the middle, a coil of white rope aft.

import { rotationZ, translation } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { ball } from '../../../kit';
import { stick } from '../../../boats/hull';
import { drawShipHull, shipShape, smooth, type ShipHullSpec } from '../../hull';
import { drawMast } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { fenders, funnel, lamp, rudder, wheelhouse } from '../bits';
import { boatMast, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 3.4,
  beam: 1.62,
  draft: 0.36,
  widest: 0.46,
  widestY: 0.26,
  transom: 0.72,
  bowPoint: 0.5,
  stemRake: 0.2,
  transomRake: 0.12,
  round: 0.2,
  vee: 0.5,
  tumble: 0.03,
  rail: (t) => 0.4 + 0.34 * smooth((t - 0.5) / 0.4),
  decks: [{ t0: 0, t1: 0.62, y: 0.28 }, { t0: 0.62, t1: 1, y: 0.5 }],
  skin: 0.055,
  stations: [0, 0.05, 0.12, 0.24, 0.38, 0.5, 0.62, 0.72, 0.8, 0.87, 0.92, 0.96, 0.985, 1],
};
const GREEN = '#3f8372', CREAM = RAMPS.wall[5]!, GOLD = '#f4b942';
const STACK = { t: 0.47, top: 2.1 } as const;
/** Where her tow rope is made fast (her frame). */
export const HOOK = { t: 0.22, y: 0.66 } as const;

export const towboat: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.72, 2.0, 0.035, 0, 1.4);
    const rig: ShipRig = {
      kind: 'towboat',
      spec,
      hull,
      stern: hull.z(0, 0.2) - 0.04,
      bow: hull.z(1, 0.5) + 0.12,
      halfBeam: spec.beam / 2 + 0.06,
      masts: [mast],
      sails: [],
      pennant: { at: onMast(mast, mast.head), length: 0.6 },
      ensign: null,
      gangway: [hull.outer(0.3, 0.4), 0.4, hull.z(0.3, 0.28)],
      lanterns: [],
      oars: null,
      crew: [[-0.45, 0.28, hull.z(0.12, 0.28)], [0.5, 0.28, hull.z(0.42, 0.28)]],
      funnel: [0, STACK.top, hull.z(STACK.t, 0.3)],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: PALETTE.redDark, boot: PALETTE.redDark, hull: GREEN, upper: GREEN, wale: PALETTE.metal, rail: CREAM, deck: '#b8705a', bulkhead: CREAM, cloth: CREAM, emblem: GOLD, spar: CREAM, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.09, wale: [0.26, 0.34], waleOut: 0.05 });
    rudder(b, hull, -0.3, 0.2);
    fenders(b, hull, [0.16, 0.34, 0.52, 0.7], 0.24, 0.16);
    // The pudding: a fat roll of rope over her stem.
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'pudding' }, () => {
      const z1 = hull.z(1, 0.62);
      ball(b, 0, 0.56, z1 - 0.02, 0.34, 0.19, 0.17, 12, 7);
    });
    const z = (t: number, y = 0.28): number => hull.z(t, y);
    // The engine casing, the wheelhouse on the raised foredeck, the funnel.
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'casing' }, () => b.box([-0.38, 0.28, z(0.36)], [0.38, 0.72, z(0.62)], { skip: ['bottom'] }));
    b.with({ color: GREEN, pattern: PATTERN.none, ink: 'casing-top' }, () => b.box([-0.42, 0.72, z(0.36) - 0.04], [0.42, 0.77, z(0.62)]));
    wheelhouse(b, { z0: z(0.62), z1: z(0.79), w: 0.4, y0: 0.5, y1: 1.28, wall: CREAM, roof: GREEN, ink: 'house' });
    funnel(b, 0, z(STACK.t), 0.77, STACK.top, 0.2, GOLD, GREEN, 'funnel');
    // Aft: the arch, the hook, the drum of white rope.
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'arch' }, () => {
      const za = z(HOOK.t) - 0.16;
      for (const s of [1, -1]) stick(b, [s * 0.56, 0.28, za], [s * 0.48, 0.72, za], 0.06);
      stick(b, [-0.5, 0.72, za], [0.5, 0.72, za], 0.06);
    });
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'hook' }, () => {
      b.boxAt([0, 0.28, z(HOOK.t)], [0.14, 0.34, 0.14], { skip: ['bottom'] });
      stick(b, [0, 0.58, z(HOOK.t)], [0, 0.6, z(HOOK.t) - 0.18], 0.05);
    });
    b.at(translation(0, 0.5, z(0.31)), () => b.at(rotationZ(Math.PI / 2), () => {
      b.with({ color: PALETTE.white, ink: 'drum' }, () => b.lathe([[0.17, -0.24], [0.17, 0.24]], { segments: 12 }));
      b.with({ color: GOLD, ink: 'drum-ends' }, () => {
        for (const y of [-0.27, 0.24]) b.lathe([[0, y], [0.23, y], [0.23, y + 0.03], [0, y + 0.03]], { segments: 12 });
      });
    }));
    drawMast(b, rig.masts[0]!, liv.spar, liv.spar, 'mast');
    lamp(b, 0, 1.78, onMast(rig.masts[0]!, 1.78)[2] + 0.07, 0.07, 'light');
    b.with({ color: PALETTE.red, pattern: PATTERN.none, ink: 'buoy' }, () => {
      for (const s of [1, -1]) b.at(translation(s * 0.395, 0.52, z(0.42)), () => b.at(rotationZ(Math.PI / 2), () => b.lathe([[0.06, -0.025], [0.12, -0.025], [0.12, 0.025], [0.06, 0.025]], { segments: 12 })));
    });
  },
  past: { stern: 0.2, bow: 0.06, beam: 0.18 },
  lastUp: ['funnel', 'funnel-band', 'funnel-top', 'light'],
};
